#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use rusqlite::{params, params_from_iter, Connection};
use serde::{Deserialize, Serialize};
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
    #[serde(default)]
    demo: bool,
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
fn list_download_queue() -> Result<Vec<TaskRecord>, String> {
    let conn = open_db()?;
    let mut stmt = conn
        .prepare(
            "SELECT id, title, bvid, quality, codec, status, progress, detail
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
             (id, title, bvid, quality, codec, status, progress, detail, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)
         ON CONFLICT(id) DO UPDATE SET
             title = excluded.title, bvid = excluded.bvid, quality = excluded.quality,
             codec = excluded.codec, status = excluded.status, progress = excluded.progress,
             detail = excluded.detail, updated_at = excluded.updated_at",
        params![
            task.id, task.title, task.bvid, task.quality, task.codec, task.status,
            task.progress, task.detail, now,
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

// ---------------------------------------------------------------------------
// 登录：复用 CLI 的同一套 core 逻辑，避免 GUI 侧重复实现扫码流程
// ---------------------------------------------------------------------------
fn run_cli_json(args: &[&str]) -> Result<Vec<serde_json::Value>, String> {
    let root = project_root().ok_or_else(|| "找不到项目根目录，请先构建 CLI".to_string())?;
    let cli = root.join("packages").join("cli").join("dist").join("index.js");
    let mut cmd = Command::new("node");
    cmd.arg(&cli).arg("--json");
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
        .map_err(|e| format!("启动 CLI 失败：{e}（请确认 node 已加入 PATH）"))?;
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

/// 用系统默认浏览器打开 B 站个人主页。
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

fn main() {
    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            run_cli,
            cancel_cli,
            read_config,
            save_config,
            cli_path,
            inspect_video,
            list_inspect_history,
            push_inspect_history,
            list_download_queue,
            upsert_download_queue,
            clear_download_queue,
            auth_status,
            auth_qr_start,
            auth_qr_poll,
            open_user_space
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
