//! Web 远程模式：复用桌面端 Vue 界面，通过 HTTP/SSE 暴露与 Tauri 命令等价的接口。
//!
//! 启动：`bili-dl -s` 或 `bili-dl -s --port 2636`。
//! 首次访问浏览器设置远程用户名与密码；之后使用会话 Cookie 鉴权。

use crate::api::BiliApi;
use crate::auth::{clear_cookies, create_qr_login, get_login_state, load_cookies, poll_qr_login};
use crate::config::{
    hash_password, load_config, save_config, validate_password, verify_password, DEFAULT_WEB_PORT,
};
use crate::http::{header_pairs_owned, Http, UA};
use crate::inspect::{inspect, inspect_items};
use crate::paths::{data_dir, ensure_layout, project_root, resolve_path, tmp_dir, web_dir};
use anyhow::{anyhow, Result};
use axum::{
    body::Body,
    extract::{Path, State},
    http::{header, HeaderMap, HeaderValue, StatusCode, Uri},
    response::{sse::Event, IntoResponse, Response, Sse},
    routing::{get, post},
    Json, Router,
};
use base64::Engine;
use rusqlite::{params, params_from_iter, Connection};
use serde_json::{json, Value};
use std::collections::HashSet;
use std::io::{BufRead, BufReader};
use std::net::SocketAddr;
use std::path::{Component, Path as FsPath};
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use tokio::net::TcpListener;
use tokio::sync::broadcast;

const COOKIE_NAME: &str = "bili_dl_session";

struct WebState {
    /// 已登录浏览器会话令牌（进程重启后失效，需重新登录）。
    sessions: Mutex<HashSet<String>>,
    /// 当前下载子进程（与 Tauri 一样同时只允许一个）。
    child: Arc<Mutex<Option<Child>>>,
    /// 发往浏览器的事件总线（cli-line / cli-done）。
    tx: broadcast::Sender<String>,
}

impl WebState {
    fn new() -> Result<Self> {
        ensure_layout()?;
        let (tx, _) = broadcast::channel(256);
        Ok(Self {
            sessions: Mutex::new(HashSet::new()),
            child: Arc::new(Mutex::new(None)),
            tx,
        })
    }
}

type SharedState = Arc<WebState>;

// ---------------------------------------------------------------------------
// 鉴权辅助
// ---------------------------------------------------------------------------

fn session_token(headers: &HeaderMap) -> Option<String> {
    let cookie = headers.get(header::COOKIE)?.to_str().ok()?;
    for part in cookie.split(';') {
        let part = part.trim();
        if let Some((k, v)) = part.split_once('=') {
            if k == COOKIE_NAME {
                return Some(v.to_string());
            }
        }
    }
    None
}

fn authorized(state: &SharedState, headers: &HeaderMap) -> bool {
    let Some(token) = session_token(headers) else {
        return false;
    };
    state
        .sessions
        .lock()
        .map(|s| s.contains(&token))
        .unwrap_or(false)
}

fn unauthorized() -> Response {
    (StatusCode::UNAUTHORIZED, Json(json!({ "error": "请先登录 Web 远程" }))).into_response()
}

fn ok_response(token: &str) -> Response {
    let cookie = format!(
        "{COOKIE_NAME}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000"
    );
    let header_value = match HeaderValue::from_str(&cookie) {
        Ok(v) => v,
        Err(_) => return Json(json!({ "ok": true })).into_response(),
    };
    (
        StatusCode::OK,
        [(header::SET_COOKIE, header_value)],
        Json(json!({ "ok": true })),
    )
        .into_response()
}

fn new_token() -> String {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    format!("{:x}-{:x}", nanos, std::process::id())
}

fn has_password() -> bool {
    load_config()
        .map(|c| !c.web_password_hash.is_empty())
        .unwrap_or(false)
}

// ---------------------------------------------------------------------------
// 路由处理
// ---------------------------------------------------------------------------

async fn session_handler(State(state): State<SharedState>, headers: HeaderMap) -> Json<Value> {
    let cfg = load_config().ok();
    Json(json!({
        "firstRun": cfg.as_ref().map(|c| c.web_password_hash.is_empty()).unwrap_or(true),
        "authenticated": authorized(&state, &headers),
        "username": cfg.as_ref().map(|c| c.web_username.clone()).unwrap_or_else(|| "admin".into()),
    }))
}

async fn setup_handler(
    State(state): State<SharedState>,
    Json(payload): Json<Value>,
) -> Response {
    if has_password() {
        return (StatusCode::CONFLICT, Json(json!({ "error": "远程账户已初始化" }))).into_response();
    }
    let username = payload.get("username").and_then(Value::as_str).unwrap_or("").trim();
    let password = payload.get("password").and_then(Value::as_str).unwrap_or("");
    if username.is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": "用户名不能为空" })),
        )
            .into_response();
    }
    if let Err(msg) = validate_password(password) {
        return (StatusCode::BAD_REQUEST, Json(json!({ "error": msg }))).into_response();
    }
    let mut cfg = match load_config() {
        Ok(c) => c,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    cfg.web_username = username.into();
    cfg.web_password_hash = hash_password(password);
    if let Err(e) = save_config(&cfg) {
        return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response();
    }
    let token = new_token();
    if let Ok(mut sessions) = state.sessions.lock() {
        sessions.insert(token.clone());
    }
    ok_response(&token)
}

async fn login_handler(
    State(state): State<SharedState>,
    Json(payload): Json<Value>,
) -> Response {
    let username = payload.get("username").and_then(Value::as_str).unwrap_or("");
    let password = payload.get("password").and_then(Value::as_str).unwrap_or("");
    let cfg = match load_config() {
        Ok(c) => c,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    if cfg.web_username != username || !verify_password(password, &cfg.web_password_hash) {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "用户名或密码错误" })),
        )
            .into_response();
    }
    let token = new_token();
    if let Ok(mut sessions) = state.sessions.lock() {
        sessions.insert(token.clone());
    }
    ok_response(&token)
}

async fn logout_handler(State(state): State<SharedState>, headers: HeaderMap) -> Response {
    if let Some(token) = session_token(&headers) {
        if let Ok(mut sessions) = state.sessions.lock() {
            sessions.remove(&token);
        }
    }
    let cookie = format!("{COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
    match HeaderValue::from_str(&cookie) {
        Ok(v) => (StatusCode::OK, [(header::SET_COOKIE, v)], Json(json!({ "ok": true }))).into_response(),
        Err(_) => Json(json!({ "ok": true })).into_response(),
    }
}

async fn events_handler(State(state): State<SharedState>, headers: HeaderMap) -> Response {
    if !authorized(&state, &headers) {
        return unauthorized();
    }
    let rx = state.tx.subscribe();
    let stream = futures::stream::unfold(rx, |mut rx| async move {
        loop {
            match rx.recv().await {
                Ok(msg) => {
                    return Some((Ok::<Event, std::convert::Infallible>(Event::default().data(msg)), rx));
                }
                Err(broadcast::error::RecvError::Lagged(_)) => continue,
                Err(_) => return None,
            }
        }
    });
    Sse::new(stream).into_response()
}

async fn invoke_handler(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Json(payload): Json<Value>,
) -> Response {
    if !authorized(&state, &headers) {
        return unauthorized();
    }
    let cmd = payload.get("cmd").and_then(Value::as_str).unwrap_or("");
    let args = payload.get("args").cloned().unwrap_or_else(|| json!({}));
    match dispatch(&state, cmd, &args).await {
        Ok(result) => Json(json!({ "result": result })).into_response(),
        Err(e) => (
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": format!("{e:#}") })),
        )
            .into_response(),
    }
}

// ---------------------------------------------------------------------------
// Tauri 命令等价映射
// ---------------------------------------------------------------------------

fn arg_str<'a>(args: &'a Value, key: &str) -> Result<&'a str> {
    args.get(key)
        .and_then(Value::as_str)
        .ok_or_else(|| anyhow!("缺少参数 {key}"))
}

fn arg_strings(args: &Value, key: &str) -> Vec<String> {
    args.get(key)
        .and_then(Value::as_array)
        .map(|a| a.iter().filter_map(Value::as_str).map(String::from).collect())
        .unwrap_or_default()
}

async fn dispatch(state: &SharedState, cmd: &str, args: &Value) -> Result<Value> {
    match cmd {
        "read_config" => {
            let cfg = load_config()?;
            let mut value = serde_json::to_value(cfg)?;
            if let Some(obj) = value.as_object_mut() {
                // 前端不需要知道密码哈希。
                obj.remove("webPasswordHash");
            }
            Ok(value)
        }
        "save_config" => {
            let value = args.get("value").ok_or_else(|| anyhow!("缺少配置内容"))?;
            // 合并而不是覆盖：前端读到的配置不含 webPasswordHash，直接写回会抹掉远程密码。
            let mut merged = serde_json::to_value(load_config()?)?;
            if let (Some(dst), Some(src)) = (merged.as_object_mut(), value.as_object()) {
                for (k, v) in src {
                    dst.insert(k.clone(), v.clone());
                }
            }
            ensure_layout()?;
            std::fs::write(
                crate::paths::config_file(),
                format!("{}\n", serde_json::to_string_pretty(&merged)?),
            )?;
            Ok(json!(null))
        }
        "max_download_cache_mb" => Ok(json!(2048)),
        "system_accent_color" => Ok(json!(null)),
        "cli_path" => Ok(json!(std::env::current_exe()?.to_string_lossy())),
        "cache_cover" => cache_cover(arg_str(args, "url")?),
        "inspect_video" => {
            let target = arg_str(args, "target")?;
            let kind = args.get("kind").and_then(Value::as_str);
            let api = BiliApi::new(load_cookies())?;
            Ok(inspect(target, &api, None, kind).await?)
        }
        "inspect_items" => {
            let bvids = arg_strings(args, "bvids");
            let api = BiliApi::new(load_cookies())?;
            Ok(json!({ "items": inspect_items(&api, bvids).await }))
        }
        "auth_status" => Ok(json!({ "state": get_login_state().await })),
        "auth_qr_start" => {
            let ticket = create_qr_login().await?;
            Ok(json!({
                "key": ticket.key,
                "url": ticket.url,
                "qrDataUrl": ticket.qr_data_url,
            }))
        }
        "auth_qr_poll" => {
            let key = arg_str(args, "key")?;
            let (status, state) = poll_qr_login(key).await?;
            let mut out = json!({ "status": status });
            if let Some(s) = state {
                out["state"] = serde_json::to_value(s)?;
            }
            Ok(out)
        }
        "auth_logout" => {
            clear_cookies();
            Ok(json!(null))
        }
        "open_user_space" | "open_video_file" | "show_in_folder" | "shutdown_app" => Ok(json!(null)),
        "web_remote_status" => {
            let cfg = load_config()?;
            Ok(json!({
                "enabled": cfg.web_remote,
                "port": cfg.web_port,
                "username": cfg.web_username,
                "hasPassword": !cfg.web_password_hash.is_empty(),
            }))
        }
        "web_remote_save_config" => {
            let mut cfg = load_config()?;
            if let Some(v) = args.get("enabled").and_then(Value::as_bool) {
                cfg.web_remote = v;
            }
            if let Some(v) = args.get("port").and_then(Value::as_u64) {
                if v > 0 && v <= 65535 {
                    cfg.web_port = v as u16;
                }
            }
            if let Some(v) = args.get("username").and_then(Value::as_str) {
                if !v.trim().is_empty() {
                    cfg.web_username = v.trim().into();
                }
            }
            if let Some(v) = args.get("password").and_then(Value::as_str) {
                if !v.is_empty() {
                    if let Err(msg) = validate_password(v) {
                        return Err(anyhow!(msg));
                    }
                    cfg.web_password_hash = hash_password(v);
                }
            }
            save_config(&cfg)?;
            // 会话中的旧密码不再有效，但令牌仍有效；刷新页面会重新校验。
            Ok(json!({
                "enabled": cfg.web_remote,
                "port": cfg.web_port,
                "username": cfg.web_username,
                "hasPassword": !cfg.web_password_hash.is_empty(),
            }))
        }
        "run_cli" => run_cli(state, args),
        "cancel_cli" => cancel_cli(state),
        "list_inspect_history" => db_list_history(args),
        "push_inspect_history" => db_push_history(args),
        "list_download_queue" => db_list_queue(),
        "upsert_download_queue" => db_upsert_queue(args),
        "clear_download_queue" => {
            let keep = arg_strings(args, "keepIds");
            db_clear_queue(&keep)
        }
        "delete_download_tasks" => {
            let ids = arg_strings(args, "ids");
            db_delete_tasks(&ids)
        }
        "remove_task_files" => {
            let paths = arg_strings(args, "paths");
            let mut n = 0usize;
            for p in paths {
                let path = FsPath::new(&p);
                if path.is_file() && std::fs::remove_file(path).is_ok() {
                    n += 1;
                }
            }
            Ok(json!(n))
        }
        "clean_partial_files" => {
            let dir = tmp_dir();
            let mut n = 0usize;
            if dir.is_dir() {
                for entry in std::fs::read_dir(dir)?.flatten() {
                    let p = entry.path();
                    if (p.is_dir() && std::fs::remove_dir_all(&p).is_ok())
                        || (p.is_file() && std::fs::remove_file(&p).is_ok())
                    {
                        n += 1;
                    }
                }
            }
            Ok(json!(n))
        }
        _ => Err(anyhow!("Web 模式不支持的命令: {cmd}")),
    }
}

fn cache_cover(url: &str) -> Result<Value> {
    if url.trim().is_empty() {
        return Ok(json!(""));
    }
    let dir = data_dir().join("cache").join("covers");
    std::fs::create_dir_all(&dir)?;
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for b in url.bytes() {
        h ^= b as u64;
        h = h.wrapping_mul(0x100_0000_01b3);
    }
    let file = dir.join(format!("{h:016x}.img"));
    if !file.is_file() {
        let http = Http::new()?;
        let header_values = [
            ("User-Agent".to_string(), UA.to_string()),
            ("Referer".to_string(), "https://www.bilibili.com/".to_string()),
        ];
        let headers = header_pairs_owned(&header_values);
        let (_, _, bytes) = futures::executor::block_on(http.get_bytes(url, &headers))?;
        if bytes.len() < 64 {
            return Ok(json!(""));
        }
        std::fs::write(&file, bytes)?;
    }
    let bytes = std::fs::read(&file)?;
    Ok(json!(format!(
        "data:image/jpeg;base64,{}",
        base64::engine::general_purpose::STANDARD.encode(bytes)
    )))
}

fn run_cli(state: &SharedState, args: &Value) -> Result<Value> {
    let cli_args = arg_strings(args, "args");
    let run_id = args
        .get("runId")
        .and_then(Value::as_str)
        .unwrap_or("")
        .to_string();

    let exe = std::env::current_exe()?;
    let mut cmd = Command::new(exe);
    cmd.arg("--json");
    for a in cli_args {
        cmd.arg(a);
    }
    cmd.current_dir(project_root())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }

    let mut child = cmd.spawn()?;
    let stdout = child.stdout.take().ok_or_else(|| anyhow!("无法读取 CLI 输出"))?;
    {
        let mut guard = state.child.lock().map_err(|e| anyhow!("{e}"))?;
        if let Some(old) = guard.as_mut() {
            let _ = old.kill();
            let _ = old.wait();
        }
        *guard = Some(child);
    }

    let tx = state.tx.clone();
    let rid = run_id.clone();
    let child_ref = state.child.clone();
    std::thread::spawn(move || {
        for line in BufReader::new(stdout).lines().flatten() {
            if line.trim().is_empty() {
                continue;
            }
            let msg = json!({
                "event": "cli-line",
                "payload": { "run_id": rid, "line": line },
            });
            let _ = tx.send(msg.to_string());
        }
        let code = loop {
            let Ok(mut guard) = child_ref.lock() else { break -1 };
            if let Some(child) = guard.as_mut() {
                match child.try_wait() {
                    Ok(Some(status)) => {
                        let code = status.code().unwrap_or(-1);
                        *guard = None;
                        break code;
                    }
                    Ok(None) => {}
                    Err(_) => {
                        *guard = None;
                        break -1;
                    }
                }
            } else {
                break -1;
            }
            drop(guard);
            std::thread::sleep(std::time::Duration::from_millis(80));
        };
        let done = json!({
            "event": "cli-done",
            "payload": { "run_id": rid, "code": code },
        });
        let _ = tx.send(done.to_string());
    });
    Ok(json!(null))
}

fn cancel_cli(state: &SharedState) -> Result<Value> {
    let mut guard = state.child.lock().map_err(|e| anyhow!("{e}"))?;
    let killed = if let Some(child) = guard.as_mut() {
        let ok = child.kill().is_ok();
        let _ = child.wait();
        *guard = None;
        ok
    } else {
        false
    };
    Ok(json!(killed))
}

// ---------------------------------------------------------------------------
// SQLite：历史与队列（与 Tauri 侧同结构）
// ---------------------------------------------------------------------------

fn open_db() -> Result<Connection> {
    ensure_layout()?;
    let conn = Connection::open(data_dir().join("app.sqlite"))?;
    conn.busy_timeout(std::time::Duration::from_secs(3))?;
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
    )?;
    Ok(conn)
}

fn s(v: &Value, key: &str) -> String {
    v.get(key).and_then(Value::as_str).unwrap_or("").to_string()
}

fn i(v: &Value, key: &str) -> i64 {
    v.get(key).and_then(Value::as_i64).unwrap_or(0)
}

fn db_list_history(args: &Value) -> Result<Value> {
    let conn = open_db()?;
    let limit = i(args, "limit").clamp(1, 50);
    let mut stmt = conn.prepare(
        "SELECT input, title, bvid, owner, at, kind, result FROM inspect_history ORDER BY at DESC LIMIT ?1",
    )?;
    let rows = stmt.query_map(params![limit], |row| {
        Ok(json!({
            "input": row.get::<_, String>(0)?,
            "title": row.get::<_, String>(1)?,
            "bvid": row.get::<_, String>(2)?,
            "owner": row.get::<_, String>(3)?,
            "at": row.get::<_, i64>(4)?,
            "kind": row.get::<_, String>(5)?,
            "result": row.get::<_, String>(6)?,
        }))
    })?;
    let mut out = Vec::new();
    for row in rows {
        out.push(row?);
    }
    Ok(json!(out))
}

fn db_push_history(args: &Value) -> Result<Value> {
    let entry = args.get("entry").ok_or_else(|| anyhow!("缺少历史记录"))?;
    let conn = open_db()?;
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as i64;
    let at = i(entry, "at");
    let at = if at > 0 { at } else { now };
    conn.execute(
        "INSERT INTO inspect_history(input, title, bvid, owner, at, kind, result) VALUES (?1,?2,?3,?4,?5,?6,?7)
         ON CONFLICT(bvid) DO UPDATE SET input=excluded.input, title=excluded.title,
             owner=excluded.owner, at=excluded.at, kind=excluded.kind, result=excluded.result",
        params![
            s(entry, "input"), s(entry, "title"), s(entry, "bvid"), s(entry, "owner"),
            at, s(entry, "kind"), s(entry, "result"),
        ],
    )?;
    conn.execute(
        "DELETE FROM inspect_history WHERE id NOT IN (SELECT id FROM inspect_history ORDER BY at DESC LIMIT 50)",
        [],
    )?;
    Ok(json!(null))
}

fn db_list_queue() -> Result<Value> {
    let conn = open_db()?;
    let mut stmt = conn.prepare(
        "SELECT id, title, bvid, quality, codec, status, progress, detail, args, dir, files, items
         FROM download_queue ORDER BY created_at DESC",
    )?;
    let rows = stmt.query_map([], |row| {
        Ok(json!({
            "id": row.get::<_, String>(0)?,
            "title": row.get::<_, String>(1)?,
            "bvid": row.get::<_, String>(2)?,
            "quality": row.get::<_, String>(3)?,
            "codec": row.get::<_, String>(4)?,
            "status": row.get::<_, String>(5)?,
            "progress": row.get::<_, i64>(6)?,
            "detail": row.get::<_, String>(7)?,
            "args": row.get::<_, String>(8)?,
            "dir": row.get::<_, String>(9)?,
            "files": row.get::<_, String>(10)?,
            "items": row.get::<_, String>(11)?,
            "demo": false,
        }))
    })?;
    let mut out = Vec::new();
    for row in rows {
        out.push(row?);
    }
    Ok(json!(out))
}

fn json_text(v: Option<&Value>, key: &str) -> String {
    match v.and_then(|x| x.get(key)) {
        Some(Value::Array(_)) | Some(Value::Object(_)) => {
            serde_json::to_string(&v.and_then(|x| x.get(key)).unwrap()).unwrap_or_else(|_| "[]".into())
        }
        Some(Value::String(s)) => s.clone(),
        _ => "[]".into(),
    }
}

fn db_upsert_queue(args: &Value) -> Result<Value> {
    let task = args.get("task").ok_or_else(|| anyhow!("缺少任务记录"))?;
    let conn = open_db()?;
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as i64;
    conn.execute(
        "INSERT INTO download_queue
             (id,title,bvid,quality,codec,status,progress,detail,args,dir,files,items,created_at,updated_at)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?13)
         ON CONFLICT(id) DO UPDATE SET
             title=excluded.title, bvid=excluded.bvid, quality=excluded.quality,
             codec=excluded.codec, status=excluded.status, progress=excluded.progress,
             detail=excluded.detail, args=excluded.args, dir=excluded.dir,
             files=excluded.files, items=excluded.items, updated_at=excluded.updated_at",
        params![
            s(task, "id"), s(task, "title"), s(task, "bvid"), s(task, "quality"),
            s(task, "codec"), s(task, "status"), i(task, "progress"), s(task, "detail"),
            json_text(Some(task), "args"), s(task, "dir"),
            json_text(Some(task), "files"), json_text(Some(task), "items"), now,
        ],
    )?;
    Ok(json!(null))
}

fn db_clear_queue(keep: &[String]) -> Result<Value> {
    let conn = open_db()?;
    if keep.is_empty() {
        conn.execute("DELETE FROM download_queue", [])?;
    } else {
        let marks = vec!["?"; keep.len()].join(", ");
        conn.execute(
            &format!("DELETE FROM download_queue WHERE id NOT IN ({marks})"),
            params_from_iter(keep.iter().map(String::as_str)),
        )?;
    }
    Ok(json!(null))
}

fn db_delete_tasks(ids: &[String]) -> Result<Value> {
    if ids.is_empty() {
        return Ok(json!(0));
    }
    let conn = open_db()?;
    let marks = vec!["?"; ids.len()].join(", ");
    let n = conn.execute(
        &format!("DELETE FROM download_queue WHERE id IN ({marks})"),
        params_from_iter(ids.iter().map(String::as_str)),
    )?;
    Ok(json!(n))
}

// ---------------------------------------------------------------------------
// 静态资源与视频文件
// ---------------------------------------------------------------------------

fn mime_for(path: &FsPath) -> &'static str {
    match path.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase().as_str() {
        "html" => "text/html; charset=utf-8",
        "js" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "svg" => "image/svg+xml",
        "ico" => "image/x-icon",
        "mp4" => "video/mp4",
        "webm" => "video/webm",
        "m4s" => "video/mp4",
        _ => "application/octet-stream",
    }
}

async fn static_handler(uri: Uri) -> Response {
    let root = web_dir();
    let rel = uri.path().trim_start_matches('/');
    let file = if rel.is_empty() {
        root.join("index.html")
    } else {
        root.join(rel)
    };
    let file = if file.is_file() { file } else { root.join("index.html") };
    if !file.is_file() {
        return (
            StatusCode::NOT_FOUND,
            "Web 前端资源缺失，请先执行 pnpm --filter @bili/desktop build",
        )
            .into_response();
    }
    let mime = mime_for(&file);
    match std::fs::read(file) {
        Ok(bytes) => (
            StatusCode::OK,
            [(header::CONTENT_TYPE, HeaderValue::from_static(mime))],
            Body::from(bytes),
        )
            .into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    }
}

async fn file_handler(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Path(rel): Path<String>,
) -> Response {
    if !authorized(&state, &headers) {
        return unauthorized();
    }
    let rel_path = FsPath::new(&rel);
    if rel_path.is_absolute()
        || rel_path
            .components()
            .any(|c| matches!(c, Component::ParentDir | Component::RootDir | Component::Prefix(_)))
    {
        return (StatusCode::BAD_REQUEST, "非法路径").into_response();
    }
    let cfg = match load_config() {
        Ok(c) => c,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    };
    let base = resolve_path(&cfg.download_dir);
    let full = base.join(rel_path);
    if !full.is_file() {
        return (StatusCode::NOT_FOUND, "文件不存在").into_response();
    }
    let bytes = match std::fs::read(&full) {
        Ok(b) => b,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    };
    let mime = mime_for(&full);
    let range = headers
        .get(header::RANGE)
        .and_then(|v| v.to_str().ok())
        .and_then(parse_range);
    if let Some((start, end)) = range {
        if start < bytes.len() {
            let end = end.min(bytes.len().saturating_sub(1));
            let slice = bytes[start..=end].to_vec();
            let cr = format!("bytes {start}-{end}/{}", bytes.len());
            return (
                StatusCode::PARTIAL_CONTENT,
                [
                    (header::CONTENT_TYPE, HeaderValue::from_static(mime)),
                    (header::ACCEPT_RANGES, HeaderValue::from_static("bytes")),
                    (header::CONTENT_RANGE, HeaderValue::from_str(&cr).unwrap()),
                ],
                Body::from(slice),
            )
                .into_response();
        }
    }
    (
        StatusCode::OK,
        [
            (header::CONTENT_TYPE, HeaderValue::from_static(mime)),
            (header::ACCEPT_RANGES, HeaderValue::from_static("bytes")),
        ],
        Body::from(bytes),
    )
        .into_response()
}

fn parse_range(value: &str) -> Option<(usize, usize)> {
    let value = value.strip_prefix("bytes=")?;
    let mut parts = value.splitn(2, '-');
    let start: usize = parts.next()?.parse().ok()?;
    let end: usize = parts
        .next()
        .and_then(|v| if v.is_empty() { None } else { v.parse().ok() })
        .unwrap_or(usize::MAX);
    Some((start, end))
}

/// 启动 Web 远程服务，监听 0.0.0.0 方便手机在同一局域网访问。
pub async fn serve(port: u16) -> Result<()> {
    let state = Arc::new(WebState::new()?);
    let app = Router::new()
        .route("/api/session", get(session_handler))
        .route("/api/setup", post(setup_handler))
        .route("/api/login", post(login_handler))
        .route("/api/logout", post(logout_handler))
        .route("/api/events", get(events_handler))
        .route("/api/invoke", post(invoke_handler))
        .route("/files/{*rel}", get(file_handler))
        .fallback(static_handler)
        .with_state(state);

    let port = if port == 0 { DEFAULT_WEB_PORT } else { port };
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    let listener = TcpListener::bind(addr).await?;
    println!("[bili-dl] Web 远程已启动：http://0.0.0.0:{port}");
    axum::serve(listener, app).await?;
    Ok(())
}
