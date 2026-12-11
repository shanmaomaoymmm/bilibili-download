#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use rusqlite::{params, params_from_iter, Connection};
use serde::{Deserialize, Serialize};
use std::{
    io::{BufRead, BufReader},
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    sync::{Arc, Mutex},
    thread,
    time::Duration,
};
use sysinfo::System;
use tauri::{Emitter, Manager, State};

// Win7 兼容版的气球提示使用 Win32 Shell_NotifyIconW；其余平台用 notification 插件。
#[cfg(all(windows, feature = "win7-compat"))]
use windows_sys::Win32::{
    Foundation::{HINSTANCE, HWND, LPARAM, LRESULT, WPARAM},
    System::LibraryLoader::GetModuleHandleW,
    UI::{
        Shell::{
            Shell_NotifyIconW, NIF_ICON, NIF_INFO, NIF_MESSAGE, NIF_TIP, NIIF_INFO, NIM_ADD,
            NIM_DELETE, NOTIFYICONDATAW,
        },
        WindowsAndMessaging::{
            CreateWindowExW, DefWindowProcW, DestroyWindow, DispatchMessageW, GetMessageW,
            HWND_MESSAGE, IDI_APPLICATION, LoadIconW, PostQuitMessage, RegisterClassW, SetTimer,
            TranslateMessage, UnregisterClassW, MSG, WM_TIMER, WM_USER, WNDCLASSW,
        },
    },
};

type SharedChild = Arc<Mutex<Option<Child>>>;
/// 解析子进程带 request_id，避免旧解析线程误等/误取消新一轮解析。
type SharedInspectChild = Arc<Mutex<Option<(String, Child)>>>;

#[derive(Default)]
struct AppState {
    /// 当前下载 CLI 子进程。
    child: SharedChild,
    /// Web 远程 CLI 子进程（与下载进程分开，避免互相取消）。
    web_child: SharedChild,
    /// 当前解析 CLI 子进程（与下载/Web 服务分开，避免互相取消）。
    inspect_child: SharedInspectChild,
}

#[derive(Clone, Serialize)]
struct CliLine {
    run_id: String,
    line: String,
}

#[derive(Clone, Serialize)]
struct CliDone {
    run_id: String,
    code: i32,
}

/// 解析 CLI 的 NDJSON 行：带 request_id，前端只处理当前这一轮解析。
#[derive(Clone, Serialize)]
struct InspectLine {
    request_id: String,
    line: String,
}

/// 解析链接的历史记录（与下载队列分表存储）。
#[derive(Clone, Serialize, Deserialize)]
struct HistoryRecord {
    input: String,
    title: String,
    /// 唯一标识：视频为 BV 号，UP 主为 "uid:xxx"，合集为 "season:xxx"。
    bvid: String,
    owner: String,
    /// Unix 毫秒时间戳
    at: i64,
    /// 类型：video / user / season
    #[serde(default = "default_history_kind")]
    kind: String,
    /// 完整解析结果 JSON（InspectResult），用于点击历史项时先恢复显示、再后台刷新。
    #[serde(default)]
    result: String,
}

fn default_history_kind() -> String {
    "video".to_string()
}

/// 下载队列记录。
#[derive(Clone, Serialize, Deserialize)]
struct TaskRecord {
    id: String,
    title: String,
    bvid: String,
    quality: String,
    codec: String,
    status: String,
    progress: i64,
    detail: String,
    /// 启动参数（JSON 数组字符串），供 GUI「继续 / 重新下载」复用
    #[serde(default)]
    args: String,
    /// 下载根目录（绝对路径）
    #[serde(default)]
    dir: String,
    /// 产出的 mp4 相对路径（JSON 数组字符串）
    #[serde(default)]
    files: String,
    /// 下载计划：每个视频文件一行（JSON 数组字符串），供队列逐行展示封面
    #[serde(default)]
    items: String,
    #[serde(default)]
    demo: bool,
}

/// macOS .app 从 /Applications 启动时，可执行文件位于 Contents/MacOS，
/// 上一级就是带签名的 bundle。配置、Cookie、SQLite 与临时下载必须写到
/// ~/Library/Application Support，否则会破坏签名密封且普通用户无写权限。
#[cfg(target_os = "macos")]
fn macos_data_root() -> PathBuf {
    let home = std::env::var_os("HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("/tmp"));
    let root = home
        .join("Library")
        .join("Application Support")
        .join("com.bilidler.qisato");
    let _ = std::fs::create_dir_all(&root);
    root
}

#[cfg(target_os = "macos")]
fn in_app_bundle() -> bool {
    std::env::current_exe()
        .ok()
        .and_then(|exe| exe.parent().map(Path::to_path_buf))
        .map(|dir| {
            dir.file_name().and_then(|s| s.to_str()) == Some("MacOS")
                && dir
                    .parent()
                    .and_then(|p| p.file_name())
                    .and_then(|s| s.to_str())
                    == Some("Contents")
        })
        .unwrap_or(false)
}

/// 向上查找项目根：发布包以 bili-dl.json 为标记，开发环境以 Cargo workspace 为标记。
fn project_root() -> Option<PathBuf> {
    #[cfg(target_os = "macos")]
    if in_app_bundle() {
        return Some(macos_data_root());
    }

    let mut starts = Vec::new();
    // 优先按 exe 所在目录定位：tauri dev 由 cargo run 启动，cwd 可能落在
    // releases/.verify 等带 bili-dl.json 的临时目录，导致读到空配置、Cookie 和历史库。
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            starts.push(dir.to_path_buf());
        }
    }
    // exe 目录无法定位时再退回 cwd，兼容直接从源码目录运行。
    if let Ok(cwd) = std::env::current_dir() {
        starts.push(cwd);
    }
    // Linux deb/rpm 安装版：GUI 在 /usr/bin，CLI 与 bili-dl.json 位于
    // /usr/lib/bilidler/。打包脚本会把 Tauri 默认生成的带空格目录改名为 bilidler；
    // 同时保留旧目录兜底，避免覆盖升级前安装的版本失联。
    #[cfg(target_os = "linux")]
    if let Ok(exe) = std::env::current_exe() {
        if let Some(bin_dir) = exe.parent() {
            if let Some(prefix) = bin_dir.parent() {
                let lib = prefix.join("lib");
                starts.push(lib.join("bilidler"));
                // 旧版 tauri.conf.json productName 推导出的目录，供升级前兼容。
                starts.push(lib.join("Bilibili Downloader"));
            }
        }
    }
    for start in starts {
        let mut dir = start;
        for _ in 0..10 {
            if dir.join("bili-dl.json").is_file()
                || dir.join("pnpm-workspace.yaml").is_file()
                || std::fs::read_to_string(dir.join("Cargo.toml"))
                    .map(|s| s.contains("[workspace]"))
                    .unwrap_or(false)
            {
                return Some(dir);
            }
            if !dir.pop() {
                break;
            }
        }
    }
    None
}

/// 定位 Rust CLI：发布包在 exe 同级，开发模式在 target/debug 或 target/release。
fn cli_binary(root: &Path) -> PathBuf {
    #[cfg(windows)]
    let name = "bili-dl.exe";
    #[cfg(not(windows))]
    let name = "bili-dl";

    // 发布包（macOS .app / Windows 便携版）与开发模式下 CLI 都在 exe 同级，
    // 优先从 exe 定位可避免数据根目录变化时找不到 sidecar。
    if let Ok(exe) = std::env::current_exe() {
        if let Some(sibling) = exe.parent().map(|dir| dir.join(name)) {
            if sibling.is_file() {
                return sibling;
            }
        }
    }

    let candidates = [
        root.join(name),
        root.join("target").join("debug").join(name),
        root.join("target").join("release").join(name),
    ];
    for p in candidates {
        if p.is_file() {
            return p;
        }
    }
    PathBuf::from(name)
}

/// 启动 CLI（NDJSON 模式），每行输出通过 `cli-line` 事件推给前端。
#[tauri::command]
fn run_cli(
    args: Vec<String>,
    run_id: String,
    state: State<'_, AppState>,
    app: tauri::AppHandle,
) -> Result<(), String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录，请先构建 CLI".to_string())?;

    let mut cmd = Command::new(cli_binary(&root));
    cmd.args(&args)
        .arg("--json")
        .current_dir(&root)
        .stdout(Stdio::piped())
        .stderr(Stdio::null());

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        // CREATE_NO_WINDOW：不让 CLI 额外弹一个控制台窗口
        cmd.creation_flags(0x0800_0000);
    }

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("启动 CLI 失败：{e}（请确认 Rust CLI 可执行文件完整）"))?;
    let stdout = child
        .stdout
        .take()
        .ok_or_else(|| "无法读取 CLI 输出".to_string())?;

    let shared = state.child.clone();
    {
        let mut guard = shared.lock().map_err(|e| e.to_string())?;
        if let Some(old) = guard.as_mut() {
            let _ = old.kill();
        }
        *guard = Some(child);
    }

    let emit_app = app.clone();
    let emit_id = run_id.clone();
    thread::spawn(move || {
        for line in BufReader::new(stdout).lines().flatten() {
            if line.trim().is_empty() {
                continue;
            }
            let _ = emit_app.emit(
                "cli-line",
                CliLine {
                    run_id: emit_id.clone(),
                    line,
                },
            );
        }

        // 轮询等待，避免持锁阻塞“取消下载”命令。
        let mut code = -1;
        loop {
            {
                let mut guard = match shared.lock() {
                    Ok(g) => g,
                    Err(_) => break,
                };
                let mut remove = false;
                if let Some(child) = guard.as_mut() {
                    match child.try_wait() {
                        Ok(Some(status)) => {
                            code = status.code().unwrap_or(-1);
                            remove = true;
                        }
                        Ok(None) => {}
                        Err(_) => remove = true,
                    }
                }
                if remove {
                    *guard = None;
                    break;
                }
            }
            thread::sleep(Duration::from_millis(80));
        }
        let _ = app.emit("cli-done", CliDone { run_id, code });
    });

    Ok(())
}

#[tauri::command]
fn cancel_cli(state: State<'_, AppState>) -> Result<bool, String> {
    let mut guard = state.child.lock().map_err(|e| e.to_string())?;
    if let Some(child) = guard.as_mut() {
        let killed = child.kill().is_ok();
        *guard = None;
        return Ok(killed);
    }
    Ok(false)
}

#[tauri::command]
fn cli_status(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    let has_child = state.child.lock()
        .map(|g| g.is_some())
        .unwrap_or(false);
    // 桌面端窗口不会因刷新丢失内存状态，run_id 前端已有；这里只回进程状态。
    Ok(serde_json::json!({ "runId": "", "running": has_child }))
}

#[tauri::command]
fn read_config() -> Result<serde_json::Value, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let path = root.join("data").join("config.json");
    // 首次运行时 config.json 可能不存在。委托 CLI 的 `config` 命令生成默认配置，
    // 默认值统一来自 core 的 DEFAULT_CONFIG，避免在 Rust 侧硬编码造成漂移。
    if !path.is_file() {
        let mut cmd = Command::new(cli_binary(&root));
        cmd.arg("config").current_dir(&root)
            .stdout(Stdio::null()).stderr(Stdio::null());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
        }
        let _ = cmd.status(); // 失败时由下面的 read_to_string 给出准确错误
    }
    let text = std::fs::read_to_string(&path)
        .map_err(|e| format!("读取配置失败：{e}"))?;
    serde_json::from_str(&text).map_err(|e| format!("解析配置失败：{e}"))
}

#[tauri::command]
fn save_config(value: serde_json::Value) -> Result<(), String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let dir = root.join("data");
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建 data 目录失败：{e}"))?;
    let path = dir.join("config.json");
    let text = serde_json::to_string_pretty(&value).map_err(|e| e.to_string())?;
    std::fs::write(path, format!("{text}\n")).map_err(|e| format!("保存配置失败：{e}"))
}

/// 当前系统平台（含 Linux 发行版识别），供「关于」卡片展示。
#[tauri::command]
fn app_platform() -> serde_json::Value {
    serde_json::to_value(bili_cli::platform::detect()).unwrap_or_default()
}

/// 读取实际可用的 FFmpeg 版本（优先 config.ffmpegPath，其次随包/系统 PATH）。
#[tauri::command]
fn ffmpeg_version() -> Result<String, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let cfg = read_config()?;
    let configured = cfg.get("ffmpegPath").and_then(|v| v.as_str()).unwrap_or("").trim();
    let candidate = if configured.is_empty() {
        "ffmpeg".to_string()
    } else {
        let p = Path::new(configured);
        if p.is_absolute() {
            configured.to_string()
        } else {
            let bundled = root.join(configured);
            if bundled.is_file() {
                bundled.to_string_lossy().into_owned()
            } else {
                configured.to_string()
            }
        }
    };
    let mut cmd = Command::new(&candidate);
    cmd.arg("-version");
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    let output = cmd.output().map_err(|e| format!("读取 FFmpeg 版本失败：{e}"))?;
    let text = String::from_utf8_lossy(&output.stdout);
    Ok(text.lines().next().unwrap_or("").trim().to_string())
}

/// GUI 专属配置（界面语言与外观偏好）单独存到 data/config.gui.json。
#[tauri::command]
fn read_gui_config() -> Result<serde_json::Value, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let path = root.join("data").join("config.gui.json");
    if !path.is_file() {
        return Ok(serde_json::json!({
            "language": "auto",
            "themeMode": "system",
            "accentMode": "system",
            "accentColor": "#0f6cbd",
            "recentAccents": []
        }));
    }
    let text = std::fs::read_to_string(&path)
        .map_err(|e| format!("读取 GUI 配置失败：{e}"))?;
    serde_json::from_str(&text).map_err(|e| format!("解析 GUI 配置失败：{e}"))
}

#[tauri::command]
fn save_gui_config(value: serde_json::Value) -> Result<(), String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let dir = root.join("data");
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建 data 目录失败：{e}"))?;
    let text = serde_json::to_string_pretty(&value).map_err(|e| e.to_string())?;
    std::fs::write(dir.join("config.gui.json"), format!("{text}\n"))
        .map_err(|e| format!("保存 GUI 配置失败：{e}"))
}

/// 打开系统原生「选择文件夹」对话框，返回用户选中的目录；取消返回 None。
#[tauri::command]
fn choose_download_dir() -> Result<Option<String>, String> {
    Ok(rfd::FileDialog::new()
        .pick_folder()
        .map(|p| p.to_string_lossy().into_owned()))
}

/// 选择收藏集分享二维码图片；路径交给 CLI 解码，桌面端不引入图像库。
#[tauri::command]
fn choose_image_file() -> Result<Option<String>, String> {
    Ok(rfd::FileDialog::new()
        .add_filter("二维码图片", &["png", "jpg", "jpeg", "webp", "bmp"])
        .pick_file()
        .map(|p| p.to_string_lossy().into_owned()))
}

/// 下载缓存的可填上限（MB）：与 core 的 MemoryDownloadCache 一致，取系统物理内存的 20%。
/// 前端用它给数字输入框设 max，超限即提示「数值无效」，不再静默钳制。
#[tauri::command]
fn max_download_cache_mb() -> u64 {
    let mut sys = System::new();
    sys.refresh_memory();
    ((sys.total_memory() as f64 * 0.2) / (1024.0 * 1024.0)).floor() as u64
}

/// 封面图本地缓存：队列每个视频一行都要显示封面，B站 CDN 有防盗链且离线不可用，
/// 因此下载后落到项目 data/cache/covers，返回 data URL 给前端直接渲染。
/// 缓存命中时纯 Rust 读文件（零子进程）；未命中才调用 Rust CLI 的 cover 命令带 Referer 下载。
#[tauri::command]
fn cache_cover(url: String) -> Result<String, String> {
    if url.trim().is_empty() {
        return Ok(String::new());
    }
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let dir = root.join("data").join("cache").join("covers");
    let file = dir.join(format!("{:016x}.img", hash_url(&url)));

    if !file.is_file() {
        // Rust CLI 只负责下载并落盘；命中判断与 base64 编码都在 Rust 侧，避免频繁起进程。
        let mut cmd = Command::new(cli_binary(&root));
        cmd.arg("cover").arg(&url).arg(&file)
            .stdout(Stdio::null()).stderr(Stdio::piped());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
        }
        match cmd.output() {
            Ok(out) if out.status.success() => {}
            Ok(_) => return Ok(String::new()), // 下载失败时回退：前端直接用原 URL
            Err(_) => return Ok(String::new()),
        }
    }

    let bytes = std::fs::read(&file).map_err(|e| format!("读取封面缓存失败：{e}"))?;
    Ok(format!("data:image/jpeg;base64,{}", base64_encode(&bytes)))
}

/// FNV-1a 64 位：给封面 URL 生成稳定缓存文件名，标准库即可实现。
fn hash_url(s: &str) -> u64 {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for b in s.bytes() {
        h ^= b as u64;
        h = h.wrapping_mul(0x100_0000_01b3);
    }
    h
}

/// 轻量 base64 编码，避免为一个封面缓存引入额外 crate。
fn base64_encode(data: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity((data.len() + 2) / 3 * 4);
    for chunk in data.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = *chunk.get(1).unwrap_or(&0) as u32;
        let b2 = *chunk.get(2).unwrap_or(&0) as u32;
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(T[((n >> 18) & 63) as usize] as char);
        out.push(T[((n >> 12) & 63) as usize] as char);
        out.push(if chunk.len() > 1 { T[((n >> 6) & 63) as usize] as char } else { '=' });
        out.push(if chunk.len() > 2 { T[(n & 63) as usize] as char } else { '=' });
    }
    out
}

/// 读取系统当前强调色，供 GUI「主题色：自动」使用。
/// - Windows：注册表 Explorer\Accent 的 AccentColorMenu（DWM 兜底），DWORD ABGR。
/// - macOS：`defaults read -g AppleAccentColor` 的索引映射；键不存在即系统默认蓝。
/// - Linux：仅 GNOME 系桌面（gsettings accent-color，GNOME 47+）支持，其余返回 None。
#[tauri::command]
fn system_accent_color() -> Result<Option<String>, String> {
    #[cfg(windows)]
    {
        use winreg::enums::HKEY_CURRENT_USER;
        use winreg::RegKey;

        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let read_abgr = |path: &str, name: &str| -> Option<u32> {
            hkcu.open_subkey(path).ok()?.get_value::<u32, _>(name).ok()
        };
        let raw = read_abgr(
            r"Software\Microsoft\Windows\CurrentVersion\Explorer\Accent",
            "AccentColorMenu",
        )
        .or_else(|| read_abgr(r"Software\Microsoft\Windows\DWM", "AccentColor"));
        Ok(raw.map(|v| {
            let r = v & 0xff;
            let g = (v >> 8) & 0xff;
            let b = (v >> 16) & 0xff;
            format!("#{r:02x}{g:02x}{b:02x}")
        }))
    }
    #[cfg(target_os = "macos")]
    {
        const MAC_DEFAULT: &str = "#0a84ff";
        let index = std::process::Command::new("defaults")
            .args(["read", "-g", "AppleAccentColor"])
            .output()
            .ok()
            .filter(|o| o.status.success())
            .and_then(|o| String::from_utf8_lossy(&o.stdout).trim().parse::<i32>().ok());
        let hex = match index {
            // macOS 系统设置强调色索引：0=红 1=橙 2=黄 3=绿 4=蓝 5=紫 6=粉 -1=石墨
            Some(0) => "#ff3b30",
            Some(1) => "#ff9500",
            Some(2) => "#ffcc00",
            Some(3) => "#34c759",
            Some(4) => "#007aff",
            Some(5) => "#af52de",
            Some(6) => "#ff2d55",
            Some(-1) => "#8e8e93",
            _ => MAC_DEFAULT,
        };
        Ok(Some(hex.to_string()))
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        // GNOME 47+ 才有 org.gnome.desktop.interface accent-color；gsettings 输出形如 'blue'。
        let out = std::process::Command::new("gsettings")
            .args(["get", "org.gnome.desktop.interface", "accent-color"])
            .output();
        let name = out
            .ok()
            .filter(|o| o.status.success())
            .map(|o| String::from_utf8_lossy(&o.stdout).trim().trim_matches('\'').to_string());
        let hex = match name.as_deref() {
            Some("teal") => "#2190a4",
            Some("green") => "#3a944a",
            Some("yellow") => "#c88800",
            Some("orange") => "#ed5b00",
            Some("red") => "#e62d42",
            Some("pink") => "#d56199",
            Some("purple") => "#9141ac",
            Some("slate") => "#6f8396",
            Some("blue") => "#3584e4",
            _ => return Ok(None), // 键不存在 / 非 GNOME：前端保持兜底蓝
        };
        Ok(Some(hex.to_string()))
    }
    #[cfg(not(any(windows, unix)))]
    {
        Ok(None)
    }
}

/// 当前桌面环境是否支持「自动」系统主题色。
/// Windows / macOS 原生支持；Linux 仅 GNOME 系桌面支持；鸿蒙无系统强调色 API，参照其余 Linux。
#[tauri::command]
fn supports_system_accent() -> bool {
    #[cfg(windows)]
    {
        true
    }
    #[cfg(target_os = "macos")]
    {
        true
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        std::env::var("XDG_CURRENT_DESKTOP")
            .map(|v| {
                let v = v.to_lowercase();
                v.contains("gnome")
                    || v.contains("unity")
                    || v.contains("pantheon")
                    || v.contains("cinnamon")
            })
            .unwrap_or(false)
    }
    #[cfg(not(any(windows, target_os = "macos", all(unix, not(target_os = "macos")))))]
    {
        false
    }
}

/// Win11 判定：mica 从 build 22000 开始；Win10 及更早用亚克力。
#[cfg(windows)]
fn is_windows_11() -> bool {
    use winreg::enums::HKEY_LOCAL_MACHINE;
    let hklm = winreg::RegKey::predef(HKEY_LOCAL_MACHINE);
    let build: String = hklm
        .open_subkey(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion")
        .and_then(|k| k.get_value("CurrentBuildNumber"))
        .unwrap_or_default();
    build.trim().parse::<u32>().unwrap_or(19045) >= 22000
}

/// 修复 Win10 上无边框窗口「边框外又多一条边框」的问题。
///
/// tao 为了让 `decorations: false` 的窗口保留 DWM 阴影，会偷偷留下一圈非客户区：
/// Win11 的圆角和浅色边框让它看起来正常，Win10 则把这条边框画成方形灰边，
/// 叠在应用自己绘制的圆角表面上，就成了截图里的双层边框。
/// 这里先关掉 tao 模拟出来的边框（Tauri 的 undecorated resize ring 仍可拖拽缩放），
/// 再用 DWM extended frame 单独把原生阴影加回来：延伸量藏在 WebView2 下方，不可见。
/// Win11 与其余平台完全不变；必须在 setup 中、窗口首次绘制前调用。
#[cfg(all(windows, not(feature = "win7-compat")))]
fn fix_win10_window_frame(win: &tauri::WebviewWindow) {
    if is_windows_11() {
        return;
    }
    if let Err(err) = win.set_shadow(false) {
        eprintln!("关闭 Win10 窗口模拟边框失败：{err}");
        return;
    }

    #[repr(C)]
    struct Margins {
        left: i32,
        right: i32,
        top: i32,
        bottom: i32,
    }

    #[link(name = "dwmapi")]
    unsafe extern "system" {
        fn DwmSetWindowAttribute(
            hwnd: *mut std::ffi::c_void,
            attr: u32,
            value: *const std::ffi::c_void,
            size: u32,
        ) -> i32;
        fn DwmExtendFrameIntoClientArea(hwnd: *mut std::ffi::c_void, margins: *const Margins) -> i32;
    }

    // Tauri 的 HWND 包装只在这里取裸指针，不引入第二份 windows crate 版本。
    let Ok(handle) = win.hwnd() else {
        eprintln!("获取 Win10 窗口句柄失败，跳过阴影恢复");
        return;
    };
    let hwnd = handle.0 as *mut std::ffi::c_void;
    // DWMWA_NCRENDERING_POLICY = 2，DWMNCRP_ENABLED = 2：让 DWM 为 extended frame 绘制投影。
    let policy: i32 = 2;
    let margins = Margins { left: 1, right: 1, top: 0, bottom: 1 };
    // SAFETY: 窗口在 setup 期间仍存活，policy / margins 是对应 API 要求的布局，
    // 指针只在同步调用期间使用；顶部留 0 可避免 Win10 又画出原生标题栏。
    let result = unsafe {
        let hr = DwmSetWindowAttribute(
            hwnd,
            2,
            &policy as *const i32 as *const std::ffi::c_void,
            std::mem::size_of_val(&policy) as u32,
        );
        if hr < 0 {
            Err(hr)
        } else {
            let hr = DwmExtendFrameIntoClientArea(hwnd, &margins);
            if hr < 0 { Err(hr) } else { Ok(()) }
        }
    };
    if let Err(hr) = result {
        eprintln!("恢复 Win10 原生窗口阴影失败（HRESULT {hr:#x}）：边框已移除，仅缺少投影");
    }
}

/// Win10 亚克力的起始色调：读系统「应用深浅色」，None 时由这里兜底。
#[cfg(windows)]
fn system_prefers_dark() -> bool {
    use winreg::enums::HKEY_CURRENT_USER;
    let hkcu = winreg::RegKey::predef(HKEY_CURRENT_USER);
    hkcu.open_subkey(r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize")
        .and_then(|k| k.get_value::<u32, _>("AppsUseLightTheme"))
        .map(|v| v == 0)
        .unwrap_or(false)
}

/// 供前端「外观主题：跟随系统」读取 Windows「默认应用模式」。
///
/// WebView2/Chromium 的 `prefers-color-scheme` 跟随的是「系统模式」，和 Windows 设置里的
/// 「选择默认应用模式」是两个独立开关；应用主题应以应用模式为准。非 Windows 返回 None，
/// 由前端继续用 matchMedia 判断。
#[tauri::command]
fn system_theme_dark() -> Option<bool> {
    #[cfg(windows)]
    {
        Some(system_prefers_dark())
    }
    #[cfg(not(windows))]
    {
        None
    }
}

/// 是否由窗口管理器绘制原生装饰（标题栏/边框/阴影/缩放热区）。
/// Linux、Win7 兼容版交给系统；通用 Windows 与 macOS 继续自绘窗口。
#[tauri::command]
fn use_native_decorations() -> bool {
    cfg!(target_os = "linux") || cfg!(all(windows, feature = "win7-compat"))
}

/// 按平台应用窗口背景材质（幂等，主题切换时前端会重调）：
/// - Win11：mica；Win10：亚克力（acrylic）。
/// - macOS：setup 里一次性 under-window 振动，自动跟随系统外观，无需重调。
/// - Linux / 鸿蒙：不透明背景，无材质。
fn apply_material(app: &tauri::AppHandle, dark: Option<bool>) -> Result<(), String> {
    let Some(win) = app.get_webview_window("main") else {
        return Ok(());
    };
    #[cfg(windows)]
    {
        let dark_now = dark.unwrap_or_else(system_prefers_dark);
        if is_windows_11() {
            window_vibrancy::apply_mica(&win, Some(dark_now)).map_err(|e| e.to_string())
        } else {
            let tint = if dark_now { (32, 32, 32, 140) } else { (243, 243, 243, 170) };
            window_vibrancy::apply_acrylic(&win, Some(tint)).map_err(|e| e.to_string())
        }
    }
    #[cfg(not(windows))]
    {
        let _ = (win, dark);
        Ok(())
    }
}

/// 前端在明暗主题变化时调用，保持窗口材质与应用主题一致（仅 Windows 需要重调）。
#[tauri::command]
fn apply_window_material(app: tauri::AppHandle, dark: Option<bool>) -> Result<(), String> {
    apply_material(&app, dark)
}

#[tauri::command]
fn cli_path() -> Result<String, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    Ok(cli_binary(&root).to_string_lossy().into_owned())
}

// ---------------------------------------------------------------------------
// Web 远程：配置、启停（实际 HTTP 服务由 Rust CLI 的 `-s` 提供）
// ---------------------------------------------------------------------------

fn read_config_value(root: &Path) -> serde_json::Value {
    let path = root.join("data").join("config.json");
    std::fs::read_to_string(path)
        .ok()
        .and_then(|s| serde_json::from_str::<serde_json::Value>(&s).ok())
        .unwrap_or_else(|| serde_json::json!({}))
}

#[tauri::command]
fn web_remote_status() -> Result<serde_json::Value, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let cfg = read_config_value(&root);
    Ok(serde_json::json!({
        "enabled": cfg.get("webRemote").and_then(|v| v.as_bool()).unwrap_or(false),
        "port": cfg.get("webPort").and_then(|v| v.as_u64()).unwrap_or(2636),
        "username": cfg.get("webUsername").and_then(|v| v.as_str()).unwrap_or(""),
        "hasPassword": cfg.get("webPasswordHash").and_then(|v| v.as_str()).map(|v| !v.is_empty()).unwrap_or(false),
    }))
}

#[tauri::command]
fn web_remote_save_config(
    enabled: Option<bool>,
    port: Option<u64>,
    username: Option<String>,
    password: Option<String>,
) -> Result<serde_json::Value, String> {
    // Tauri 按参数名绑定前端 invoke 的字段；Web 端 HTTP 接口也使用同一组平铺字段。
    // 若此处收成单个 `value`，桌面端传入的 port/username/password 会绑定失败。
    let value = serde_json::json!({
        "enabled": enabled,
        "port": port,
        "username": username,
        "password": password,
    });
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let mut cfg = read_config_value(&root);
    let obj = cfg
        .as_object_mut()
        .ok_or_else(|| "配置格式错误".to_string())?;

    if let Some(v) = value.get("enabled").and_then(|v| v.as_bool()) {
        obj.insert("webRemote".into(), serde_json::json!(v));
    }
    if let Some(v) = value.get("port").and_then(|v| v.as_u64()) {
        if v > 0 && v <= 65535 {
            obj.insert("webPort".into(), serde_json::json!(v));
        } else {
            return Err("端口必须是 1-65535".to_string());
        }
    }
    if let Some(v) = value.get("username").and_then(|v| v.as_str()) {
        if v.trim().is_empty() {
            return Err("远程用户名不能为空".to_string());
        }
        obj.insert("webUsername".into(), serde_json::json!(v.trim()));
    }
    let password = value
        .get("password")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    let dir = root.join("data");
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建 data 目录失败：{e}"))?;
    std::fs::write(
        dir.join("config.json"),
        format!("{}\n", serde_json::to_string_pretty(&cfg).map_err(|e| e.to_string())?),
    )
    .map_err(|e| format!("保存配置失败：{e}"))?;

    if !password.is_empty() {
        // 密码哈希统一由 CLI 计算，避免桌面端与 Web 端实现漂移。
        let mut cmd = Command::new(cli_binary(&root));
        cmd.arg("config")
            .arg("webPassword")
            .arg(&password)
            .current_dir(&root)
            .stdout(Stdio::null())
            .stderr(Stdio::piped());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000);
        }
        let out = cmd.output().map_err(|e| format!("设置远程密码失败：{e}"))?;
        if !out.status.success() {
            return Err(format!(
                "设置远程密码失败：{}",
                String::from_utf8_lossy(&out.stderr).trim()
            ));
        }
    }
    web_remote_status()
}

/// 重置 Web 远程账户：清空用户名、密码哈希与全部通行密钥，并停止已启动的远程服务。
#[tauri::command]
fn web_remote_reset(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    let events = run_cli_json(&["web-remote", "reset"])?;
    let event = require_event(&events, "web-remote-reset")?;
    if let Ok(mut guard) = state.web_child.lock() {
        if let Some(child) = guard.as_mut() {
            let _ = child.kill();
            let _ = child.wait();
            *guard = None;
        }
    }
    let mut status = web_remote_status()?;
    if let Some(obj) = status.as_object_mut() {
        obj.insert(
            "credentialsRemoved".into(),
            event.get("credentialsRemoved").cloned().unwrap_or_else(|| serde_json::json!(0)),
        );
    }
    Ok(status)
}

/// 实际启动远程服务；接受裸引用，便于命令与开关命令共用。
fn spawn_web_service(state: &AppState) -> Result<bool, String> {
    let status = web_remote_status()?;
    let username = status.get("username").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
    if username.is_empty() || !status.get("hasPassword").and_then(|v| v.as_bool()).unwrap_or(false) {
        return Err("请先设置 Web 远程用户名和密码，再开启 Web 远程".to_string());
    }
    let port = status.get("port").and_then(|v| v.as_u64()).unwrap_or(2636);
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;

    let mut guard = state.web_child.lock().map_err(|e| e.to_string())?;
    if let Some(child) = guard.as_mut() {
        match child.try_wait() {
            Ok(None) => return Ok(true), // 已在运行
            _ => {
                let _ = child.kill();
                let _ = child.wait();
            }
        }
    }

    let mut cmd = Command::new(cli_binary(&root));
    cmd.arg("-s")
        .arg("--port")
        .arg(port.to_string())
        .current_dir(&root)
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }
    match cmd.spawn() {
        Ok(child) => {
            *guard = Some(child);
            Ok(true)
        }
        Err(e) => Err(format!("启动 Web 远程失败：{e}")),
    }
}

/// 实际停止远程服务；接受裸引用，便于命令与开关命令共用。
fn kill_web_service(state: &AppState) -> Result<bool, String> {
    let mut guard = state.web_child.lock().map_err(|e| e.to_string())?;
    if let Some(child) = guard.as_mut() {
        let killed = child.kill().is_ok();
        let _ = child.wait();
        *guard = None;
        Ok(killed)
    } else {
        Ok(false)
    }
}

#[tauri::command]
fn web_remote_start(state: State<'_, AppState>) -> Result<bool, String> {
    spawn_web_service(&state)
}

#[tauri::command]
fn web_remote_stop(state: State<'_, AppState>) -> Result<bool, String> {
    kill_web_service(&state)
}

/// 仅切换 Web 远程开关：立即启动或停止服务，并把开关状态写回配置。
/// 与「保存远程设置」（账户/端口）解耦，勾选后立刻生效。
#[tauri::command]
fn web_remote_set_enabled(state: State<'_, AppState>, enabled: bool) -> Result<serde_json::Value, String> {
    if enabled {
        spawn_web_service(&state)?;
    } else {
        kill_web_service(&state)?;
    }
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let mut cfg = read_config_value(&root);
    let obj = cfg
        .as_object_mut()
        .ok_or_else(|| "配置格式错误".to_string())?;
    obj.insert("webRemote".into(), serde_json::json!(enabled));
    let dir = root.join("data");
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建 data 目录失败：{e}"))?;
    std::fs::write(
        dir.join("config.json"),
        format!("{}\n", serde_json::to_string_pretty(&cfg).map_err(|e| e.to_string())?),
    )
    .map_err(|e| format!("保存配置失败：{e}"))?;
    web_remote_status()
}

/// 调用 CLI 的 webauthn 管理命令并解析 NDJSON 事件。
fn run_webauthn_cli(args: &[&str], root: &std::path::Path) -> Result<serde_json::Value, String> {
    let mut cmd = Command::new(cli_binary(root));
    cmd.args(args).arg("--json")
        .current_dir(root)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }
    let output = cmd.output().map_err(|e| format!("启动 CLI 失败：{e}"))?;
    let stdout = String::from_utf8_lossy(&output.stdout);
    for line in stdout.lines() {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(line.trim()) {
            match v.get("type").and_then(|t| t.as_str()) {
                Some("webauthn-list") => return Ok(v),
                Some("webauthn-revoked") => return Ok(v),
                _ => {}
            }
        }
    }
    let err = String::from_utf8_lossy(&output.stderr);
    Err(format!("CLI 无有效输出：{}", err.trim()))
}

/// 列出已注册的 WebAuthn 通行密钥（可在设置页撤销）。
#[tauri::command]
fn webauthn_list() -> Result<serde_json::Value, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    run_webauthn_cli(&["webauthn", "list"], &root)
}

/// 撤销指定的 WebAuthn 通行密钥（按 id 前缀匹配）。
#[tauri::command]
fn webauthn_revoke(id: String) -> Result<serde_json::Value, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    run_webauthn_cli(&["webauthn", "revoke", &id], &root)
}

/// 解析视频信息：异步启动 CLI 的 info --json，逐行转发 NDJSON 事件给前端。
/// 解析子进程不占 Tauri 主线程；前端用 inspect-line 里的 progress/log 作为活动信号，
/// 大合集即使解析很久，只要 CLI 持续有活动就不会被误判为超时。
#[tauri::command]
async fn inspect_video(
    target: String,
    kind: Option<String>,
    request_id: Option<String>,
    app: tauri::AppHandle,
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    let request_id = request_id.unwrap_or_else(|| format!("inspect-{}", target.len()));
    let root = project_root().ok_or_else(|| "找不到项目根目录，请先构建 CLI".to_string())?;

    let mut cmd = Command::new(cli_binary(&root));
    cmd.arg("info").arg(&target);
    if let Some(kind) = kind {
        cmd.arg("--kind").arg(kind);
    }
    cmd.arg("--json")
        .current_dir(&root)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("启动解析失败：{e}（请确认 Rust CLI 可执行文件完整）"))?;
    let stdout = child
        .stdout
        .take()
        .ok_or_else(|| "无法读取解析输出".to_string())?;
    let stderr = child
        .stderr
        .take()
        .ok_or_else(|| "无法读取解析错误输出".to_string())?;

    // 新解析开始时取消上一轮，避免旧结果覆盖新界面。
    let shared = state.inspect_child.clone();
    {
        let mut guard = shared.lock().map_err(|e| e.to_string())?;
        if let Some((_, old)) = guard.as_mut() {
            let _ = old.kill();
        }
        *guard = Some((request_id.clone(), child));
    }

    let emit_app = app.clone();
    let emit_id = request_id.clone();
    let wait_id = request_id.clone();
    let (tx, rx) = std::sync::mpsc::channel::<Result<serde_json::Value, String>>();
    std::thread::spawn(move || {
        let mut info: Option<serde_json::Value> = None;
        let mut error: Option<String> = None;
        for line in BufReader::new(stdout).lines().flatten() {
            if line.trim().is_empty() {
                continue;
            }
            let _ = emit_app.emit("inspect-line", InspectLine {
                request_id: emit_id.clone(),
                line: line.clone(),
            });
            if let Ok(v) = serde_json::from_str::<serde_json::Value>(line.trim()) {
                match v.get("type").and_then(|t| t.as_str()) {
                    Some("info") => info = v.get("result").cloned(),
                    Some("error") => error = v.get("message").and_then(|m| m.as_str()).map(String::from),
                    _ => {}
                }
            }
        }

        // 与下载 CLI 一致：轮询等待，避免长时间持锁挡住 cancel_inspect。
        loop {
            let mut guard = match shared.lock() {
                Ok(g) => g,
                Err(_) => break,
            };
            let mut remove = false;
            let mut superseded = false;
            if let Some((id, child)) = guard.as_mut() {
                if id != &wait_id {
                    // 已被新一轮解析接管：本线程不再等待，更不能清掉新子进程。
                    superseded = true;
                } else {
                    match child.try_wait() {
                        Ok(Some(_)) => remove = true,
                        Ok(None) => {}
                        Err(_) => remove = true,
                    }
                }
            }
            if remove || superseded {
                if remove { *guard = None; }
                break;
            }
            drop(guard);
            thread::sleep(Duration::from_millis(50));
        }

        let result = if let Some(msg) = error {
            Err(msg)
        } else {
            info.ok_or_else(|| {
                let mut err = String::new();
                for line in BufReader::new(stderr).lines().flatten() {
                    err.push_str(&line);
                    err.push('\n');
                }
                format!("解析无结果：{}", err.trim())
            })
        };
        let _ = tx.send(result);
    });

    tauri::async_runtime::spawn_blocking(move || rx.recv())
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())?
}

/// 取消指定（或当前）解析子进程；返回是否真的杀掉了一个进程。
#[tauri::command]
fn cancel_inspect(request_id: Option<String>, state: State<'_, AppState>) -> Result<bool, String> {
    let mut guard = state.inspect_child.lock().map_err(|e| e.to_string())?;
    let should_cancel = guard.as_ref().map_or(false, |(id, _)| {
        request_id.as_deref().map_or(true, |want| id == want)
    });
    if !should_cancel {
        return Ok(false);
    }
    let killed = match guard.as_mut() {
        Some((_, child)) => child.kill().is_ok(),
        None => false,
    };
    *guard = None;
    Ok(killed)
}

/// 解码收藏集分享二维码：调用 CLI 的 qr-decode，返回图片里的链接文本。
/// GUI 选图后先把二维码解成链接，填回输入框再发起解析，用户能看到真实链接。
#[tauri::command]
fn decode_collection_qr(path: String) -> Result<String, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录，请先构建 CLI".to_string())?;
    let mut cmd = Command::new(cli_binary(&root));
    cmd.arg("qr-decode").arg(&path).arg("--json")
        .current_dir(&root)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }

    let output = cmd
        .output()
        .map_err(|e| format!("启动解码失败：{e}（请确认 Rust CLI 可执行文件完整）"))?;
    let stdout = String::from_utf8_lossy(&output.stdout);
    for line in stdout.lines() {
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(line) {
            match v.get("type").and_then(|t| t.as_str()) {
                Some("qr-decode") => {
                    if let Some(text) = v.get("text").and_then(|t| t.as_str()) {
                        return Ok(text.to_string());
                    }
                }
                Some("error") => {
                    return Err(v.get("message").and_then(|m| m.as_str())
                        .unwrap_or("解码失败").to_string());
                }
                _ => {}
            }
        }
    }
    let err = String::from_utf8_lossy(&output.stderr);
    Err(format!("二维码解码失败：{}", err.trim()))
}

/// 列表项详情懒加载：批量调用 CLI 的 items --json，返回每项的分 P/时长/封面。
/// GUI 在列表项滚动到视口时按 bvid 调用，避免一次性探测几万个视频。
#[tauri::command]
fn inspect_items(bvids: Vec<String>) -> Result<serde_json::Value, String> {
    if bvids.is_empty() {
        return Ok(serde_json::json!([]));
    }
    let root = project_root().ok_or_else(|| "找不到项目根目录，请先构建 CLI".to_string())?;

    let mut cmd = Command::new(cli_binary(&root));
    cmd.arg("items");
    for bvid in &bvids {
        cmd.arg(bvid);
    }
    cmd.arg("--json")
        .current_dir(&root)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }

    let output = cmd
        .output()
        .map_err(|e| format!("启动详情加载失败：{e}（请确认 Rust CLI 可执行文件完整）"))?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut items: Option<serde_json::Value> = None;
    let mut error: Option<String> = None;
    for line in stdout.lines() {
        if line.trim().is_empty() {
            continue;
        }
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(line) {
            match v.get("type").and_then(|t| t.as_str()) {
                Some("items") => items = v.get("items").cloned(),
                Some("error") => error = v.get("message").and_then(|m| m.as_str()).map(String::from),
                _ => {}
            }
        }
    }
    if let Some(msg) = error {
        return Err(msg);
    }
    items.ok_or_else(|| {
        let err = String::from_utf8_lossy(&output.stderr);
        format!("详情加载无结果：{}", err.trim())
    })
}

// ---------------------------------------------------------------------------
// SQLite：解析历史与下载队列分表保存
// ---------------------------------------------------------------------------
const HISTORY_LIMIT: i64 = 50;

fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as i64
}

fn open_db() -> Result<Connection, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let dir = root.join("data");
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建 data 目录失败：{e}"))?;
    let conn = Connection::open(dir.join("app.sqlite"))
        .map_err(|e| format!("打开 SQLite 失败：{e}"))?;
    conn.busy_timeout(std::time::Duration::from_secs(3))
        .map_err(|e| e.to_string())?;
    conn.execute_batch(
        "PRAGMA journal_mode=WAL;
         CREATE TABLE IF NOT EXISTS inspect_history (
             id INTEGER PRIMARY KEY AUTOINCREMENT,
             input TEXT NOT NULL,
             bvid TEXT NOT NULL UNIQUE,
             title TEXT NOT NULL DEFAULT '',
             owner TEXT NOT NULL DEFAULT '',
             at INTEGER NOT NULL,
             kind TEXT NOT NULL DEFAULT 'video',
             result TEXT NOT NULL DEFAULT ''
         );
         CREATE INDEX IF NOT EXISTS idx_inspect_history_at ON inspect_history(at DESC);
         CREATE TABLE IF NOT EXISTS download_queue (
             id TEXT PRIMARY KEY,
             title TEXT NOT NULL,
             bvid TEXT NOT NULL,
             quality TEXT NOT NULL,
             codec TEXT NOT NULL,
             status TEXT NOT NULL,
             progress INTEGER NOT NULL,
             detail TEXT NOT NULL,
             args TEXT NOT NULL DEFAULT '[]',
             dir TEXT NOT NULL DEFAULT '',
             files TEXT NOT NULL DEFAULT '[]',
             items TEXT NOT NULL DEFAULT '[]',
             created_at INTEGER NOT NULL,
             updated_at INTEGER NOT NULL
         );
         CREATE INDEX IF NOT EXISTS idx_download_queue_created ON download_queue(created_at DESC);",
    )
    .map_err(|e| format!("初始化 SQLite 表失败：{e}"))?;
    // 历史记录加入了完整解析结果缓存列。旧结构没有 result 列时直接删表重建：
    // 旧数据没有缓存结果，点击时仍会走网络解析，留着没有意义，故不做字段级迁移。
    let has_result = conn
        .prepare("PRAGMA table_info(inspect_history)")
        .and_then(|mut s| {
            let mut found = false;
            let rows = s.query_map([], |row| {
                let name: String = row.get(1)?;
                Ok(name)
            })?;
            for row in rows.flatten() {
                if row == "result" {
                    found = true;
                }
            }
            Ok(found)
        })
        .unwrap_or(false);
    if !has_result {
        conn.execute_batch(
            "DROP TABLE IF EXISTS inspect_history;
             CREATE TABLE inspect_history (
                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                 input TEXT NOT NULL,
                 bvid TEXT NOT NULL UNIQUE,
                 title TEXT NOT NULL DEFAULT '',
                 owner TEXT NOT NULL DEFAULT '',
                 at INTEGER NOT NULL,
                 kind TEXT NOT NULL DEFAULT 'video',
                 result TEXT NOT NULL DEFAULT ''
             );
             CREATE INDEX idx_inspect_history_at ON inspect_history(at DESC);",
        )
        .map_err(|e| format!("重建 inspect_history 失败：{e}"))?;
    }
    // download_queue 旧表没有 args/dir/files 三列，逐列补齐（任务控制与删除文件需要）。
    for (col, decl) in [
        ("args", "TEXT NOT NULL DEFAULT '[]'"),
        ("dir", "TEXT NOT NULL DEFAULT ''"),
        ("files", "TEXT NOT NULL DEFAULT '[]'"),
        ("items", "TEXT NOT NULL DEFAULT '[]'"),
    ] {
        let exists = conn
            .prepare("PRAGMA table_info(download_queue)")
            .and_then(|mut s| {
                let rows = s.query_map([], |row| Ok(row.get::<_, String>(1)?))?;
                Ok(rows.flatten().any(|name| name == col))
            })
            .unwrap_or(false);
        if !exists {
            conn.execute(
                &format!("ALTER TABLE download_queue ADD COLUMN {col} {decl}"),
                [],
            )
            .map_err(|e| format!("迁移 download_queue.{} 失败：{e}", col))?;
        }
    }
    Ok(conn)
}

#[tauri::command]
fn list_inspect_history(limit: Option<i64>) -> Result<Vec<HistoryRecord>, String> {
    let conn = open_db()?;
    let n = limit.unwrap_or(12).clamp(1, HISTORY_LIMIT);
    let mut stmt = conn
        .prepare("SELECT input, title, bvid, owner, at, kind, result FROM inspect_history ORDER BY at DESC LIMIT ?1")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![n], |row| {
            Ok(HistoryRecord {
                input: row.get(0)?,
                title: row.get(1)?,
                bvid: row.get(2)?,
                owner: row.get(3)?,
                at: row.get(4)?,
                kind: row.get(5)?,
                result: row.get(6)?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
fn push_inspect_history(entry: HistoryRecord) -> Result<(), String> {
    let conn = open_db()?;
    conn.execute(
        "INSERT INTO inspect_history(input, title, bvid, owner, at, kind, result) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
         ON CONFLICT(bvid) DO UPDATE SET
             input = excluded.input, title = excluded.title,
             owner = excluded.owner, at = excluded.at, kind = excluded.kind,
             result = excluded.result",
        params![entry.input, entry.title, entry.bvid, entry.owner, entry.at, entry.kind, entry.result],
    )
    .map_err(|e| format!("保存历史记录失败：{e}"))?;
    // 只保留最近若干条，避免无限增长
    conn.execute(
        "DELETE FROM inspect_history WHERE id NOT IN
         (SELECT id FROM inspect_history ORDER BY at DESC LIMIT ?1)",
        params![HISTORY_LIMIT],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn delete_inspect_history(bvid: String) -> Result<(), String> {
    let conn = open_db()?;
    conn.execute("DELETE FROM inspect_history WHERE bvid = ?1", params![bvid])
        .map_err(|e| format!("删除历史记录失败：{e}"))?;
    Ok(())
}

#[tauri::command]
fn clear_inspect_history() -> Result<(), String> {
    let conn = open_db()?;
    conn.execute("DELETE FROM inspect_history", [])
        .map_err(|e| format!("清空历史记录失败：{e}"))?;
    Ok(())
}

#[tauri::command]
fn list_download_queue() -> Result<Vec<TaskRecord>, String> {
    let conn = open_db()?;
    let mut stmt = conn
        .prepare(
            "SELECT id, title, bvid, quality, codec, status, progress, detail, args, dir, files, items
             FROM download_queue ORDER BY created_at DESC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(TaskRecord {
                id: row.get(0)?,
                title: row.get(1)?,
                bvid: row.get(2)?,
                quality: row.get(3)?,
                codec: row.get(4)?,
                status: row.get(5)?,
                progress: row.get(6)?,
                detail: row.get(7)?,
                args: row.get(8)?,
                dir: row.get(9)?,
                files: row.get(10)?,
                items: row.get(11)?,
                demo: false,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
fn upsert_download_queue(task: TaskRecord) -> Result<(), String> {
    if task.demo {
        return Ok(());
    }
    let conn = open_db()?;
    let now = now_ms();
    conn.execute(
        "INSERT INTO download_queue
             (id, title, bvid, quality, codec, status, progress, detail, args, dir, files, items, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?13)
         ON CONFLICT(id) DO UPDATE SET
             title = excluded.title, bvid = excluded.bvid, quality = excluded.quality,
             codec = excluded.codec, status = excluded.status, progress = excluded.progress,
             detail = excluded.detail, args = excluded.args, dir = excluded.dir, files = excluded.files,
             items = excluded.items, updated_at = excluded.updated_at",
        params![
            task.id, task.title, task.bvid, task.quality, task.codec, task.status,
            task.progress, task.detail, task.args, task.dir, task.files, task.items, now,
        ],
    )
    .map_err(|e| format!("保存队列记录失败：{e}"))?;
    Ok(())
}

#[tauri::command]
fn clear_download_queue(keep_ids: Vec<String>) -> Result<(), String> {
    let conn = open_db()?;
    if keep_ids.is_empty() {
        conn.execute("DELETE FROM download_queue", [])
            .map_err(|e| e.to_string())?;
    } else {
        let marks = vec!["?"; keep_ids.len()].join(", ");
        let sql = format!("DELETE FROM download_queue WHERE id NOT IN ({marks})");
        conn.execute(&sql, params_from_iter(keep_ids.iter().map(String::as_str)))
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// 按 id 批量删除队列记录（任务队列单项/批量删除用）。
#[tauri::command]
fn delete_download_tasks(ids: Vec<String>) -> Result<usize, String> {
    if ids.is_empty() { return Ok(0); }
    let conn = open_db()?;
    let marks = vec!["?"; ids.len()].join(", ");
    let sql = format!("DELETE FROM download_queue WHERE id IN ({marks})");
    let n = conn.execute(&sql, params_from_iter(ids.iter().map(String::as_str)))
        .map_err(|e| e.to_string())?;
    Ok(n)
}

/// 删除指定路径的文件（删除任务时可选删除已下载成品）。
/// 前端负责拼接绝对路径并过滤：这里只删真实存在的普通文件，忽略目录与不存在项。
#[tauri::command]
fn remove_task_files(paths: Vec<String>) -> Result<usize, String> {
    let mut removed = 0usize;
    for p in paths {
        let path = std::path::Path::new(&p);
        if path.is_file() {
            if std::fs::remove_file(path).is_ok() { removed += 1; }
        }
    }
    Ok(removed)
}

/// 清理所有未完成的分片工作目录（删除任务时调用：半截子文件一律不保留）。
/// 仅在无任务运行时由前端调用，避免误删正在下载的分片。
#[tauri::command]
fn clean_partial_files() -> Result<usize, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let tmp = root.join("data").join("tmp");
    if !tmp.exists() { return Ok(0); }
    let mut removed = 0usize;
    for entry in std::fs::read_dir(&tmp).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let p = entry.path();
        if p.is_dir() {
            if std::fs::remove_dir_all(&p).is_ok() { removed += 1; }
        } else if p.is_file() {
            let _ = std::fs::remove_file(&p);
            removed += 1;
        }
    }
    Ok(removed)
}

/// 递归删除「合成到一半的成品」：{target}.part.mp4 与 ffmpeg 的 .merging。
/// 注意：data/tmp 下的 video.m4s.partN / audio.m4s.partN 是续传状态，必须保留。
fn remove_unfinished_outputs(dir: &std::path::Path, removed: &mut usize) {
    let entries = match std::fs::read_dir(dir) { Ok(e) => e, Err(_) => return };
    for entry in entries.flatten() {
        let p = entry.path();
        if p.is_dir() {
            remove_unfinished_outputs(&p, removed);
            continue;
        }
        let is_unfinished = p
            .file_name()
            .and_then(|n| n.to_str())
            .map(|n| n.ends_with(".part.mp4") || n.ends_with(".merging"))
            .unwrap_or(false);
        if is_unfinished && std::fs::remove_file(&p).is_ok() {
            *removed += 1;
        }
    }
}

/// 退出前清理半截成品（下载目录 + data/tmp），不动分片断点。
fn cleanup_unfinished_outputs() -> usize {
    let root = match project_root() { Some(r) => r, None => return 0 };
    let mut removed = 0usize;
    let mut dirs = vec![root.join("data").join("tmp")];
    // 下载目录可能被子代理改到 config.json 指定位置，递归扫描它才能清干净。
    if let Ok(text) = std::fs::read_to_string(root.join("data").join("config.json")) {
        if let Ok(cfg) = serde_json::from_str::<serde_json::Value>(&text) {
            if let Some(dir) = cfg.get("downloadDir").and_then(|v| v.as_str()) {
                let p = std::path::PathBuf::from(dir);
                dirs.push(if p.is_absolute() { p } else { root.join(p) });
            }
        }
    }
    for dir in dirs {
        remove_unfinished_outputs(&dir, &mut removed);
    }
    removed
}

/// 退出时把「下载中/排队中」落库为「已暂停」，下次打开可直接点「继续」从断点接上。
fn normalize_queue_on_exit() {
    if let Ok(conn) = open_db() {
        let _ = conn.execute(
            "UPDATE download_queue SET status = 'paused', detail = '已暂停（可续传）' \
             WHERE status IN ('running', 'queued')",
            [],
        );
    }
}

/// 关闭窗口的唯一入口：停 CLI（等进程真正退出）→ 清理半截成品 → 归一化队列 → 退出。
/// 由前端在「关闭确认」后调用；CloseRequested 事件本身在 on_window_event 里被拦截。
#[tauri::command]
fn shutdown_app(app: tauri::AppHandle, state: State<'_, AppState>) -> Result<usize, String> {
    if let Ok(mut guard) = state.child.lock() {
        if let Some(child) = guard.as_mut() {
            let _ = child.kill();
            // kill 在 Windows 上是 TerminateProcess，需 wait 回收，否则文件仍被占用、清理会失败。
            let _ = child.wait();
        }
        *guard = None;
    }
    if let Ok(mut guard) = state.web_child.lock() {
        if let Some(child) = guard.as_mut() {
            let _ = child.kill();
            let _ = child.wait();
        }
        *guard = None;
    }
    let removed = cleanup_unfinished_outputs();
    normalize_queue_on_exit();
    app.exit(0);
    Ok(removed)
}

// ---------------------------------------------------------------------------
// 登录：复用 CLI 的同一套 core 逻辑，避免 GUI 侧重复实现扫码流程
// ---------------------------------------------------------------------------
fn run_cli_json(args: &[&str]) -> Result<Vec<serde_json::Value>, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录，请先构建 CLI".to_string())?;
    let mut cmd = Command::new(cli_binary(&root));
    cmd.arg("--json");
    for arg in args {
        cmd.arg(arg);
    }
    cmd.current_dir(&root)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }

    let output = cmd
        .output()
        .map_err(|e| format!("启动 CLI 失败：{e}（请确认 Rust CLI 可执行文件完整）"))?;
    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut events = Vec::new();
    for line in stdout.lines() {
        if line.trim().is_empty() {
            continue;
        }
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(line) {
            if v.get("type").and_then(|t| t.as_str()) == Some("error") {
                return Err(v
                    .get("message")
                    .and_then(|m| m.as_str())
                    .unwrap_or("未知错误")
                    .to_string());
            }
            events.push(v);
        }
    }
    if !output.status.success() && events.is_empty() {
        return Err(format!(
            "CLI 执行失败：{}",
            String::from_utf8_lossy(&output.stderr).trim()
        ));
    }
    Ok(events)
}

fn require_event(events: &[serde_json::Value], kind: &str) -> Result<serde_json::Value, String> {
    events
        .iter()
        .find(|v| v.get("type").and_then(|t| t.as_str()) == Some(kind))
        .cloned()
        .ok_or_else(|| format!("CLI 未返回 {kind} 数据"))
}

#[tauri::command]
fn auth_status() -> Result<serde_json::Value, String> {
    let events = run_cli_json(&["auth", "status"])?;
    require_event(&events, "auth-status")?
        .get("state")
        .cloned()
        .ok_or_else(|| "登录态数据为空".to_string())
}

#[tauri::command]
fn auth_qr_start() -> Result<serde_json::Value, String> {
    let events = run_cli_json(&["auth", "qr-start"])?;
    let event = require_event(&events, "auth-qr")?;
    Ok(serde_json::json!({
        "key": event.get("key").cloned().unwrap_or_default(),
        "url": event.get("url").cloned().unwrap_or_default(),
        "qrDataUrl": event.get("qrDataUrl").cloned().unwrap_or_default(),
    }))
}

#[tauri::command]
fn auth_qr_poll(key: String) -> Result<serde_json::Value, String> {
    let events = run_cli_json(&["auth", "qr-poll", &key])?;
    Ok(require_event(&events, "auth-poll")?)
}

#[tauri::command]
fn auth_logout() -> Result<(), String> {
    let _ = run_cli_json(&["auth", "logout"])?;
    Ok(())
}

// ---- Win7 兼容版：在 Win10+ 上首次运行时提示改用通用版 ----
// 仅 win7-compat feature 下生效；通用版不启用此逻辑。
const UPGRADE_DOWNLOAD_URL: &str = "https://github.com/shanmaomaoymmm/bilibili-download/releases/";
const UPGRADE_MARK_FILE: &str = ".win7-upgrade-notice-shown";

/// 当前 Windows 构建号；非 Windows 或读取失败时返回 0（不触发提示）。
#[cfg(all(windows, feature = "win7-compat"))]
fn windows_build_number() -> u32 {
    use winreg::enums::HKEY_LOCAL_MACHINE;
    winreg::RegKey::predef(HKEY_LOCAL_MACHINE)
        .open_subkey(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion")
        .and_then(|k| k.get_value::<String, _>("CurrentBuildNumber"))
        .ok()
        .and_then(|s| s.trim().parse::<u32>().ok())
        .unwrap_or(0)
}

/// 是否该弹升级提示：Win10+（build >= 10240）且标记文件不存在。
/// 无 win7-compat feature 时恒定返回 false，前端无需条件编译。
#[tauri::command]
fn upgrade_notice_status() -> serde_json::Value {
    #[cfg(not(feature = "win7-compat"))]
    {
        return serde_json::json!({ "show": false, "url": UPGRADE_DOWNLOAD_URL });
    }
    #[cfg(feature = "win7-compat")]
    {
        #[cfg(windows)]
        let is_new_windows = windows_build_number() >= 10240;
        #[cfg(not(windows))]
        let is_new_windows = false;

        let shown = project_root()
            .map(|r| r.join("data").join(UPGRADE_MARK_FILE).exists())
            .unwrap_or(false);
        serde_json::json!({
            "show": is_new_windows && !shown,
            "url": UPGRADE_DOWNLOAD_URL,
        })
    }
}

/// 用户关闭/选择不再提示后写标记文件，避免下次启动再弹。
#[tauri::command]
fn dismiss_upgrade_notice() -> Result<(), String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let dir = root.join("data");
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建 data 目录失败：{e}"))?;
    std::fs::write(dir.join(UPGRADE_MARK_FILE), b"1\n")
        .map_err(|e| format!("写入升级提示标记失败：{e}"))
}

/// 用系统默认浏览器打开一个 URL（升级提示的「前往下载」复用此命令）。
#[tauri::command]
fn open_download_page(url: String) -> Result<(), String> {
    if url.is_empty() {
        return Err("下载地址为空".to_string());
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        let mut cmd = Command::new("explorer");
        cmd.arg(&url).creation_flags(0x0800_0000);
        cmd.spawn().map_err(|e| format!("打开浏览器失败：{e}"))?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open").arg(&url).spawn().map_err(|e| format!("打开浏览器失败：{e}"))?;
    }
    #[cfg(all(not(windows), not(target_os = "macos")))]
    {
        Command::new("xdg-open").arg(&url).spawn().map_err(|e| format!("打开浏览器失败：{e}"))?;
    }
    Ok(())
}

/// 用系统默认浏览器打开B站个人主页。
#[tauri::command]
fn open_user_space(mid: u64) -> Result<(), String> {
    if mid == 0 {
        return Err("无效的用户 mid".to_string());
    }
    let url = format!("https://space.bilibili.com/{mid}");
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        let mut cmd = Command::new("explorer");
        cmd.arg(&url).creation_flags(0x0800_0000);
        cmd.spawn().map_err(|e| format!("打开浏览器失败：{e}"))?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&url)
            .spawn()
            .map_err(|e| format!("打开浏览器失败：{e}"))?;
    }
    #[cfg(all(not(windows), not(target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(&url)
            .spawn()
            .map_err(|e| format!("打开浏览器失败：{e}"))?;
    }
    Ok(())
}

/// 把相对路径里的 `/` 统一为平台原生分隔符。
/// 早期收藏集任务的 relPath 用正斜杠（如 `酣甜入梦/img/xxx.png`），
/// Windows 的 explorer /select 对混合斜杠路径处理不可靠，这里兜底规范化。
fn normalize_rel_path(rel: &str) -> PathBuf {
    let sep = std::path::MAIN_SEPARATOR;
    PathBuf::from(if sep == '/' { rel.to_string() } else { rel.replace('/', "\\") })
}

/// 用系统默认程序打开已下载的视频文件。
/// dir 为下载根目录（绝对路径），rel 为相对根目录的文件路径。
#[tauri::command]
fn open_video_file(dir: String, rel: String) -> Result<(), String> {
    let base = PathBuf::from(&dir);
    let rel = normalize_rel_path(&rel);
    let full = if rel.is_absolute() {
        rel
    } else {
        base.join(&rel)
    };
    if !full.is_file() {
        return Err(format!("视频文件不存在：{}", full.to_string_lossy()));
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        Command::new("explorer")
            .arg(&full)
            .creation_flags(0x0800_0000)
            .spawn()
            .map_err(|e| format!("打开视频失败：{e}"))?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&full)
            .spawn()
            .map_err(|e| format!("打开视频失败：{e}"))?;
    }
    #[cfg(all(not(windows), not(target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(&full)
            .spawn()
            .map_err(|e| format!("打开视频失败：{e}"))?;
    }
    Ok(())
}

/// 在系统文件管理器中打开视频所在目录，并尽量选中该文件。
#[tauri::command]
fn show_in_folder(dir: String, rel: String) -> Result<(), String> {
    let base = PathBuf::from(&dir);
    let rel = normalize_rel_path(&rel);
    let full = if rel.is_absolute() {
        rel
    } else {
        base.join(&rel)
    };
    if !full.exists() {
        return Err(format!("文件不存在：{}", full.to_string_lossy()));
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        // explorer /select, 会在资源管理器中定位并选中该文件。
        let select = format!("/select,{}", full.to_string_lossy());
        Command::new("explorer")
            .arg(&select)
            .creation_flags(0x0800_0000)
            .spawn()
            .map_err(|e| format!("打开目录失败：{e}"))?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg("-R")
            .arg(&full)
            .spawn()
            .map_err(|e| format!("打开目录失败：{e}"))?;
    }
    #[cfg(all(not(windows), not(target_os = "macos")))]
    {
        let parent = full.parent().unwrap_or(std::path::Path::new("."));
        Command::new("xdg-open")
            .arg(parent)
            .spawn()
            .map_err(|e| format!("打开目录失败：{e}"))?;
    }
    Ok(())
}

/// Windows 绿色版附带 WebView2 固定版本运行时（与 exe 同级的 webview2/ 目录）。
/// Linux tar.gz 绿色版：exe 同级的 lib/ 存在时，把包内依赖前置到环境变量。
/// deb/rpm 与开发构建没有 lib/，此函数直接返回，行为完全不变。
/// 必须在任何 Tauri/WebKit 初始化之前调用，否则动态加载器已缓存系统库路径。
#[cfg(target_os = "linux")]
fn setup_portable_env() {
    fn prepend_path_env(key: &str, dir: &Path) {
        let mut values = vec![dir.to_path_buf()];
        if let Some(old) = std::env::var_os(key) {
            values.extend(std::env::split_paths(&old));
        }
        if let Ok(joined) = std::env::join_paths(values) {
            std::env::set_var(key, joined);
        }
    }

    if std::env::var_os("BILI_PORTABLE_ENV").is_some() {
        return;
    }
    let exe = match std::env::current_exe() {
        Ok(p) => p,
        Err(_) => return,
    };
    let root = match exe.parent() {
        Some(p) => p.to_path_buf(),
        None => return,
    };
    if !root.join("lib").is_dir() {
        return;
    }
    // WebKit helper 路径在打包时改写为包内相对目录 webkit/，直接从任意目录
    // 启动 bili-desktop 时也需要先切到包根目录才能解析到这些辅助进程。
    let _ = std::env::set_current_dir(&root);

    prepend_path_env("LD_LIBRARY_PATH", &root.join("lib"));
    prepend_path_env("GST_PLUGIN_PATH", &root.join("lib/gstreamer-1.0"));
    // 未设置时补回 GLib 默认数据目录，再前置包内 share，避免丢掉系统数据。
    if std::env::var_os("XDG_DATA_DIRS").is_none() {
        std::env::set_var("XDG_DATA_DIRS", "/usr/local/share:/usr/share");
    }
    prepend_path_env("XDG_DATA_DIRS", &root.join("share"));
    std::env::set_var("GSETTINGS_SCHEMA_DIR", root.join("share/glib-2.0/schemas"));
    std::env::set_var("SSL_CERT_FILE", root.join("etc/ssl/certs/ca-certificates.crt"));

    let cache_home = std::env::var_os("HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|| root.clone());
    let registry = cache_home.join(".cache/bili-dl/gstreamer-registry");
    if let Some(parent) = registry.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    std::env::set_var("GST_REGISTRY", &registry);
    std::env::set_var("BILI_PORTABLE_ENV", "1");
}

/// 绿色版内置 WebView2 必须在首个 WebView 创建前读取此环境变量；必须在 main() 最开头调用，
/// 早于 tauri::Builder 初始化任何窗口。系统已装常青版且无内置运行时时保持原行为不变。
#[cfg(windows)]
fn use_bundled_webview2() {
    let exe = match std::env::current_exe() { Ok(p) => p, Err(_) => return };
    let dir = match exe.parent() { Some(d) => d.join("webview2"), None => return };
    if !dir.join("msedgewebview2.exe").is_file() { return; }
    // 已被外部显式指定时尊重外部设置。
    if std::env::var_os("WEBVIEW2_BROWSER_EXECUTABLE_FOLDER").is_some() { return; }
    std::env::set_var("WEBVIEW2_BROWSER_EXECUTABLE_FOLDER", &dir);
}

/// Win7 兼容版：用 Shell_NotifyIconW 弹出系统托盘气球，全程静默失败。
#[cfg(all(windows, feature = "win7-compat"))]
#[tauri::command]
fn notify_download_complete(
    _app: tauri::AppHandle,
    title: String,
    body: String,
) -> Result<(), String> {
    // 托盘气球需要独立的消息循环，放到后台线程以免阻塞 Tauri 命令调度。
    let _ = std::thread::Builder::new()
        .name("bili-win7-balloon".into())
        .spawn(move || unsafe {
            show_win7_balloon(&title, &body);
        });
    Ok(())
}

/// Windows 通用版 / macOS / Linux：用 tauri-plugin-notification 的 toast 通知。
#[cfg(not(all(windows, feature = "win7-compat")))]
#[tauri::command]
fn notify_download_complete(
    app: tauri::AppHandle,
    title: String,
    body: String,
) -> Result<(), String> {
    use tauri_plugin_notification::NotificationExt;
    // show() 内部已异步派发；任何失败都不影响下载流程。
    let _ = app.notification().builder().title(title).body(body).show();
    Ok(())
}

#[cfg(all(windows, feature = "win7-compat"))]
unsafe extern "system" fn balloon_wnd_proc(
    hwnd: HWND,
    msg: u32,
    wparam: WPARAM,
    lparam: LPARAM,
) -> LRESULT {
    if msg == WM_TIMER && wparam == 1 {
        PostQuitMessage(0);
        return 0;
    }
    DefWindowProcW(hwnd, msg, wparam, lparam)
}

/// 写入 NOTIFYICONDATAW 的宽字符串字段。
/// 该结构体在 windows-sys 中是 packed（1 字节对齐），x86 下直接对字段取 `&mut`
/// 会触发 E0793（未对齐引用）。这里用 `addr_of_mut!` + `write_unaligned` 逐元素写。
#[cfg(all(windows, feature = "win7-compat"))]
unsafe fn write_wide(dst: *mut u16, cap: usize, text: &str) {
    if cap == 0 {
        return;
    }
    let units: Vec<u16> = text.encode_utf16().collect();
    let len = units.len().min(cap - 1);
    for (i, unit) in units[..len].iter().enumerate() {
        std::ptr::write_unaligned(dst.add(i), *unit);
    }
    std::ptr::write_unaligned(dst.add(len), 0);
}

/// 创建一次性隐藏消息窗口，挂托盘图标并发气球，几秒后自动清理。
#[cfg(all(windows, feature = "win7-compat"))]
unsafe fn show_win7_balloon(title: &str, body: &str) {
    static NEXT_ID: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
    let seq = NEXT_ID.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    let class_name = format!("BiliDlBalloon{}_{}", std::process::id(), seq);
    let class_wide: Vec<u16> = class_name.encode_utf16().chain(std::iter::once(0)).collect();

    let hinstance: HINSTANCE = GetModuleHandleW(std::ptr::null_mut());
    let wc = WNDCLASSW {
        lpfnWndProc: Some(balloon_wnd_proc),
        hInstance: hinstance,
        lpszClassName: class_wide.as_ptr(),
        ..Default::default()
    };
    if RegisterClassW(&wc) == 0 {
        return;
    }

    let hwnd: HWND = CreateWindowExW(
        0,
        class_wide.as_ptr(),
        std::ptr::null(),
        0,
        0,
        0,
        0,
        0,
        HWND_MESSAGE,
        std::ptr::null_mut(),
        hinstance,
        std::ptr::null(),
    );
    if hwnd == std::ptr::null_mut() {
        UnregisterClassW(class_wide.as_ptr(), hinstance);
        return;
    }
    // 兜底定时器：即使气球未被点击，几秒后也退出消息循环并移除图标。
    if SetTimer(hwnd, 1, 6_000, None) == 0 {
        DestroyWindow(hwnd);
        UnregisterClassW(class_wide.as_ptr(), hinstance);
        return;
    }

    let mut nid = NOTIFYICONDATAW::default();
    nid.cbSize = std::mem::size_of::<NOTIFYICONDATAW>() as u32;
    nid.hWnd = hwnd;
    nid.uID = 1;
    nid.uFlags = NIF_MESSAGE | NIF_ICON | NIF_TIP | NIF_INFO;
    nid.uCallbackMessage = WM_USER + 1;
    nid.hIcon = LoadIconW(std::ptr::null_mut(), IDI_APPLICATION);
    write_wide(std::ptr::addr_of_mut!(nid.szTip).cast(), 128, "bilibili-download");
    write_wide(std::ptr::addr_of_mut!(nid.szInfo).cast(), 256, body);
    write_wide(std::ptr::addr_of_mut!(nid.szInfoTitle).cast(), 64, title);
    nid.dwInfoFlags = NIIF_INFO;
    nid.Anonymous.uTimeout = 5_000;

    if Shell_NotifyIconW(NIM_ADD, &nid) != 0 {
        let mut msg = MSG::default();
        // GetMessageW 只在收到 WM_QUIT 时返回 0；错误值 (-1) 同样退出。
        while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
        Shell_NotifyIconW(NIM_DELETE, &nid);
    }

    DestroyWindow(hwnd);
    UnregisterClassW(class_wide.as_ptr(), hinstance);
}

fn main() {
    #[cfg(target_os = "linux")]
    setup_portable_env();

    #[cfg(windows)]
    use_bundled_webview2();

    // Win7 兼容版只走 Win32 气球，不加载 toast 插件；其余平台注册通知插件。
    let builder = tauri::Builder::default();
    #[cfg(not(all(windows, feature = "win7-compat")))]
    let builder = builder.plugin(tauri_plugin_notification::init());

    builder
        .manage(AppState::default())
        // 按平台应用窗口背景材质：Win11 mica / Win10 亚克力 / macOS under-window 振动；
        // Linux 与鸿蒙不透明无材质。conf 里不再静态配 windowEffects，这里按平台动态决定。
        .setup(|app| {
            // Linux / Win7 兼容版：去掉应用自绘窗口装饰，标题栏、边框、阴影和缩放
            // 热区全部交给窗口管理器；前端同步隐藏自绘标题栏。
            #[cfg(any(target_os = "linux", all(windows, feature = "win7-compat")))]
            {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.set_decorations(true);
                }
            }
            #[cfg(target_os = "macos")]
            {
                // UnderWindowBackground：桌面壁纸透出的模糊底，等效 Win11 mica；
                // 一次性应用，AppKit 会随系统外观自动切换明暗。setup 在主线程，满足 vibrancy 要求。
                if let Some(win) = app.get_webview_window("main") {
                    unsafe {
                        // window-vibrancy 0.8 起直接接受实现 HasWindowHandle 的窗口句柄；
                        // tauri::WebviewWindow 已实现该 trait，无需再传 ns_view 裸指针。
                        let _ = window_vibrancy::apply_vibrancy(
                            &win,
                            window_vibrancy::NSVisualEffectMaterial::UnderWindowBackground,
                            None,
                            None,
                        );
                    }
                }
            }
            // Win7 兼容版不做任何窗口自绘：不碰 DWM extended frame、不铺亚克力，
            // 窗口边框/阴影完全交给 Windows 桌面环境，避免兼容版上输入焦点异常。
            #[cfg(all(windows, not(feature = "win7-compat")))]
            {
                if let Some(win) = app.get_webview_window("main") {
                    // 先去掉 Win10 的模拟边框，再铺亚克力背景；顺序反了会重新画出灰边。
                    fix_win10_window_frame(&win);
                }
                let _ = apply_material(app.handle(), None);
            }
            Ok(())
        })
        // 标题栏关闭按钮、Alt+F4、任务栏关闭都会走这里：先拦下来交给前端弹确认，
        // 用户确认后由 shutdown_app 做清理并 app.exit()，绕过本事件避免死循环。
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.emit("close-requested", ());
            }
        })
        .invoke_handler(tauri::generate_handler![
            run_cli,
            cancel_cli,
            cli_status,
            shutdown_app,
            read_config,
            save_config,
            app_platform,
            ffmpeg_version,
            read_gui_config,
            save_gui_config,
            choose_download_dir,
            choose_image_file,
            max_download_cache_mb,
            cache_cover,
            system_accent_color,
            system_theme_dark,
            use_native_decorations,
            supports_system_accent,
            apply_window_material,
            cli_path,
            web_remote_status,
            web_remote_save_config,
            web_remote_reset,
            web_remote_set_enabled,
            web_remote_start,
            web_remote_stop,
            webauthn_list,
            webauthn_revoke,
            inspect_video,
            cancel_inspect,
            decode_collection_qr,
            inspect_items,
            list_inspect_history,
            push_inspect_history,
            delete_inspect_history,
            clear_inspect_history,
            list_download_queue,
            upsert_download_queue,
            clear_download_queue,
            delete_download_tasks,
            remove_task_files,
            clean_partial_files,
            auth_status,
            auth_qr_start,
            auth_qr_poll,
            auth_logout,
            upgrade_notice_status,
            dismiss_upgrade_notice,
            open_download_page,
            open_user_space,
            open_video_file,
            show_in_folder,
            notify_download_complete
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
