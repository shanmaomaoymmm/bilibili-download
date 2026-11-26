#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::{
    io::{BufRead, BufReader},
    path::PathBuf,
    process::{Child, Command, Stdio},
    sync::{Arc, Mutex},
    thread,
    time::Duration,
};
use tauri::{Emitter, State};

type SharedChild = Arc<Mutex<Option<Child>>>;

#[derive(Default)]
struct AppState {
    child: SharedChild,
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

/// 向上查找包含 packages/cli/dist/index.js 的项目根目录。
fn project_root() -> Option<PathBuf> {
    let mut starts = Vec::new();
    if let Ok(cwd) = std::env::current_dir() {
        starts.push(cwd);
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            starts.push(dir.to_path_buf());
        }
    }
    for start in starts {
        let mut dir = start;
        for _ in 0..8 {
            if dir.join("packages").join("cli").join("dist").join("index.js").is_file() {
                return Some(dir);
            }
            if !dir.pop() {
                break;
            }
        }
    }
    None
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
    let cli = root.join("packages").join("cli").join("dist").join("index.js");

    let mut cmd = Command::new("node");
    cmd.arg(&cli)
        .args(&args)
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
        .map_err(|e| format!("启动 CLI 失败：{e}（请确认 node 已加入 PATH）"))?;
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
fn read_config() -> Result<serde_json::Value, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    let path = root.join("data").join("config.json");
    // 首次运行时 config.json 可能不存在。委托 CLI 的 `config` 命令生成默认配置，
    // 默认值统一来自 core 的 DEFAULT_CONFIG，避免在 Rust 侧硬编码造成漂移。
    if !path.is_file() {
        let cli = root.join("packages").join("cli").join("dist").join("index.js");
        let mut cmd = Command::new("node");
        cmd.arg(&cli).arg("config").current_dir(&root)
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

#[tauri::command]
fn cli_path() -> Result<String, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录".to_string())?;
    Ok(root.join("packages").join("cli").join("dist").join("index.js").to_string_lossy().into_owned())
}

/// 解析视频信息：同步调用 CLI 的 info --json，返回结构化结果（含封面原始 URL）。
#[tauri::command]
fn inspect_video(target: String) -> Result<serde_json::Value, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录，请先构建 CLI".to_string())?;
    let cli = root.join("packages").join("cli").join("dist").join("index.js");

    let mut cmd = Command::new("node");
    cmd.arg(&cli)
        .arg("info")
        .arg(&target)
        .arg("--json")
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
        .map_err(|e| format!("启动解析失败：{e}（请确认 node 已加入 PATH）"))?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut info: Option<serde_json::Value> = None;
    let mut error: Option<String> = None;
    for line in stdout.lines() {
        if line.trim().is_empty() {
            continue;
        }
        if let Ok(v) = serde_json::from_str::<serde_json::Value>(line) {
            match v.get("type").and_then(|t| t.as_str()) {
                Some("info") => info = v.get("result").cloned(),
                Some("error") => error = v.get("message").and_then(|m| m.as_str()).map(String::from),
                _ => {}
            }
        }
    }
    if let Some(msg) = error {
        return Err(msg);
    }
    info.ok_or_else(|| {
        let err = String::from_utf8_lossy(&output.stderr);
        format!("解析无结果：{}", err.trim())
    })
}

fn main() {
    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            run_cli,
            cancel_cli,
            read_config,
            save_config,
            cli_path,
            inspect_video
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
