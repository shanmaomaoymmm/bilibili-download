//! Web 远程模式：复用桌面端 Vue 界面，通过 HTTP/SSE 暴露与 Tauri 命令等价的接口。
//!
//! 启动：`bili-dl -s` 或 `bili-dl -s --port 2636`。
//! 首次访问浏览器设置远程用户名与密码；之后使用会话 Cookie 鉴权。

use crate::i18n::{tr, trf};
use crate::api::BiliApi;
use crate::auth::{clear_cookies, create_qr_login, get_login_state, load_cookies, poll_qr_login};
use crate::config::{
    hash_password, has_web_credentials, load_config, reset_web_credentials, save_config,
    validate_password, verify_password, DEFAULT_WEB_PORT,
};
use crate::gui_config::{read_gui_config, save_gui_config};
use crate::http::{header_pairs_owned, Http, UA};
use crate::inspect::{inspect, inspect_items};
use crate::paths::{data_dir, ensure_layout, project_root, resolve_path, tmp_dir, web_dir};
use crate::webauthn::{
    add_credential, clear_credentials, list_credentials, revoke_credential, rp_id_usable,
    update_counter, webauthn_for_request,
};
use anyhow::{anyhow, Context, Result};
use axum::{
    body::Body,
    extract::{Extension, Path, State},
    http::{header, HeaderMap, HeaderValue, StatusCode, Uri},
    response::{sse::Event, IntoResponse, Response, Sse},
    routing::{get, post},
    Json, Router,
};
use base64::Engine;
use rusqlite::{params, params_from_iter, Connection};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::{BufRead, BufReader};
use std::net::SocketAddr;
use std::path::{Component, Path as FsPath};
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use tokio::net::TcpListener;
use tokio::sync::{broadcast, oneshot};
use tokio::task::JoinHandle;
use webauthn_rs_core::proto::{PublicKeyCredential, RegisterPublicKeyCredential};

const COOKIE_NAME: &str = "bili_dl_session";
/// 浏览器凭据有效期：24 小时，超时需要重新登录。
const SESSION_TTL_SECS: i64 = 24 * 60 * 60;

pub(crate) struct WebState {
    /// 已登录浏览器会话令牌 → 过期时间戳（Unix 秒）。进程重启后失效，需重新登录。
    sessions: Mutex<HashMap<String, i64>>,
    /// WebAuthn 注册 ceremony 状态：state token → (序列化的 RegistrationState, 过期时间戳)。
    reg_states: Mutex<HashMap<String, (serde_json::Value, i64)>>,
    /// WebAuthn 认证 ceremony 状态：state token → (序列化的 AuthenticationState, 过期时间戳)。
    auth_states: Mutex<HashMap<String, (serde_json::Value, i64)>>,
    /// 当前下载子进程（与 Tauri 一样同时只允许一个）。
    child: Arc<Mutex<Option<Child>>>,
    /// 当前运行任务的 run_id。页面刷新后前端据此恢复 activeRunId，
    /// 使服务端仍在跑的下载进度事件继续被前端接收，而不是误判为暂停。
    active_run: Arc<Mutex<Option<String>>>,
    /// 发往浏览器的事件总线（cli-line / cli-done）。
    tx: broadcast::Sender<String>,
    /// 兼容版本机回环模式：只绑 127.0.0.1、无鉴权。所有端点直接放行。
    local_only: bool,
}

impl WebState {
    fn new() -> Result<Self> {
        Self::with_mode(false)
    }

    fn with_mode(local_only: bool) -> Result<Self> {
        ensure_layout()?;
        let (tx, _) = broadcast::channel(256);
        Ok(Self {
            sessions: Mutex::new(HashMap::new()),
            reg_states: Mutex::new(HashMap::new()),
            auth_states: Mutex::new(HashMap::new()),
            child: Arc::new(Mutex::new(None)),
            active_run: Arc::new(Mutex::new(None)),
            tx,
            local_only,
        })
    }

    /// 清理过期的会话与 ceremony 状态。
    fn prune(&self) {
        let now = now_secs();
        if let Ok(mut s) = self.sessions.lock() {
            s.retain(|_, exp| *exp > now);
        }
        if let Ok(mut s) = self.reg_states.lock() {
            s.retain(|_, (_, exp)| *exp > now);
        }
        if let Ok(mut s) = self.auth_states.lock() {
            s.retain(|_, (_, exp)| *exp > now);
        }
    }
}

type SharedState = Arc<WebState>;

/// 进程内宿主（鸿蒙 NAPI）复用的运行时。
/// 与 Web 模式共用同一份命令分发与事件总线，但 `run_cli` 不再 spawn 子进程，
/// 而是在当前进程调用 `runtime::run_with_args`，把 Reporter 的 NDJSON 转成 cli-line 事件。
/// 进程内 Web 远程服务的生命周期句柄。
/// `shutdown` 发出停止信号，`task` 用于避免重复启动。
struct WebServerHandle {
    shutdown: oneshot::Sender<()>,
    task: JoinHandle<()>,
}

pub struct NativeRuntime {
    state: SharedState,
    cancelled: Arc<std::sync::atomic::AtomicBool>,
    web: Mutex<Option<WebServerHandle>>,
}

impl NativeRuntime {
    pub fn new() -> Result<Self> {
        Self::with_mode(false)
    }

    /// local=true 用于兼容版回环服务：WebState 跳过会话鉴权。
    pub fn with_mode(local: bool) -> Result<Self> {
        Ok(Self {
            state: Arc::new(WebState::with_mode(local)?),
            cancelled: Arc::new(std::sync::atomic::AtomicBool::new(false)),
            web: Mutex::new(None),
        })
    }

    #[allow(dead_code)] // 保留 axum 版 compat 路由的调试入口；XP 实际走 compat_http。
    pub(crate) fn state_handle(&self) -> SharedState {
        self.state.clone()
    }

    /// compat 专用 std::net 服务用：取出事件广播发送端，不暴露整个 WebState。
    pub(crate) fn event_tx(&self) -> tokio::sync::broadcast::Sender<String> {
        self.state.tx.clone()
    }

    pub fn subscribe(&self) -> broadcast::Receiver<String> {
        self.state.tx.subscribe()
    }

    pub async fn invoke(&self, cmd: &str, args: &Value) -> Result<Value> {
        match cmd {
            "run_cli" => self.run_cli_in_process(args),
            "cancel_cli" => {
                self.cancelled.store(true, std::sync::atomic::Ordering::SeqCst);
                Ok(json!(true))
            }
            "cli_status" => {
                let run_id = self.state.active_run.lock()
                    .ok()
                    .and_then(|g| g.clone())
                    .unwrap_or_default();
                Ok(json!({ "runId": run_id, "running": !run_id.is_empty() }))
            }
            "web_remote_start" => self.start_web().await,
            "web_remote_stop" => self.stop_web(),
            "web_remote_set_enabled" => {
                let enabled = args.get("enabled").and_then(Value::as_bool)
                    .ok_or_else(|| anyhow!(tr("缺少参数 enabled")))?;
                let mut cfg = load_config()?;
                cfg.web_remote = enabled;
                save_config(&cfg)?;
                if enabled { self.start_web().await } else { self.stop_web() }
            }
            _ => dispatch(&self.state, cmd, args).await,
        }
    }

    fn run_cli_in_process(&self, args: &Value) -> Result<Value> {
        let cli_args = arg_strings(args, "args");
        let run_id = args
            .get("runId")
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_string();

        if let Ok(mut active) = self.state.active_run.lock() {
            if active.is_some() {
                return Err(anyhow!(tr("已有任务正在下载")));
            }
            *active = Some(run_id.clone());
        }

        self.cancelled.store(false, std::sync::atomic::Ordering::SeqCst);
        let tx = self.state.tx.clone();
        let active_run = self.state.active_run.clone();
        let cancelled = self.cancelled.clone();
        let rid = run_id.clone();

        tokio::spawn(async move {
            let tx_emit = tx.clone();
            let emit = Arc::new(move |value: Value| {
                let msg = json!({
                    "event": "cli-line",
                    "payload": { "run_id": rid, "line": value.to_string() },
                });
                let _ = tx_emit.send(msg.to_string());
            });
            let mut raw = vec!["bili-dl".to_string(), "--json".to_string()];
            raw.extend(cli_args);
            // 目前 download 层尚未接入 cancel token；取消仅置位，后续任务可据此中断。
            let _ = cancelled.load(std::sync::atomic::Ordering::SeqCst);
            let code = match crate::runtime::run_with_args(raw, Some(emit)).await {
                Ok(_) => 0,
                Err(e) => {
                    let msg = json!({
                        "event": "cli-line",
                        "payload": {
                            "run_id": run_id,
                            "line": json!({ "type": "error", "message": format!("{e:#}") }).to_string(),
                        },
                    });
                    let _ = tx.send(msg.to_string());
                    1
                }
            };
            if let Ok(mut active) = active_run.lock() {
                if active.as_deref() == Some(run_id.as_str()) {
                    *active = None;
                }
            }
            let done = json!({
                "event": "cli-done",
                "payload": { "run_id": run_id, "code": code },
            });
            let _ = tx.send(done.to_string());
        });

        Ok(json!(null))
    }

    /// 进程内启动 Web 远程服务；与 CLI 的 `serve` 共用 WebState，
    /// 因此命令行下载事件也能被局域网浏览器收到。
    async fn start_web(&self) -> Result<Value> {
        let cfg = load_config()?;
        if let Some(guard) = self.web.lock().ok() {
            if let Some(handle) = guard.as_ref() {
                if !handle.task.is_finished() {
                    let mut status = web_remote_status_json()?;
                    if let Some(obj) = status.as_object_mut() {
                        obj.insert("running".into(), json!(true));
                        obj.insert("port".into(), json!(cfg.web_port));
                    }
                    return Ok(status);
                }
            }
        }

        // 先绑定端口，启动失败可以同步返回给前端，而不是静默丢弃任务。
        let (listener, port) = bind_web_listener(cfg.web_port).await?;
        let (shutdown_tx, shutdown_rx) = oneshot::channel::<()>();
        let state = self.state.clone();
        let task = tokio::spawn(async move {
            let shutdown = async move {
                let _ = shutdown_rx.await;
            };
            if let Err(e) = serve_listener(listener, state, shutdown).await {
                eprintln!("{}", trf("[bili-dl] Web 远程服务退出: {e:#}", &[("e", (format!("{e:#}")).to_string())]));
            }
        });
        if let Ok(mut guard) = self.web.lock() {
            *guard = Some(WebServerHandle { shutdown: shutdown_tx, task });
        }

        let mut status = web_remote_status_json()?;
        if let Some(obj) = status.as_object_mut() {
            obj.insert("running".into(), json!(true));
            obj.insert("port".into(), json!(port));
        }
        Ok(status)
    }

    fn stop_web(&self) -> Result<Value> {
        if let Ok(mut guard) = self.web.lock() {
            if let Some(handle) = guard.take() {
                let _ = handle.shutdown.send(());
            }
        }
        let mut status = web_remote_status_json()?;
        if let Some(obj) = status.as_object_mut() {
            obj.insert("running".into(), json!(false));
        }
        Ok(status)
    }
}

// ---------------------------------------------------------------------------
// 鉴权辅助
// ---------------------------------------------------------------------------

fn now_secs() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}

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
    // 兼容版本机回环模式：只在本机随机端口监听，无需会话鉴权。
    if state.local_only {
        return true;
    }
    // 账户被 CLI / GUI 在另一个进程重置后，旧会话必须立即失效。
    if !load_config().map(|c| has_web_credentials(&c)).unwrap_or(false) {
        if let Ok(mut sessions) = state.sessions.lock() {
            sessions.clear();
        }
        return false;
    }
    let Some(token) = session_token(headers) else {
        return false;
    };
    if let Ok(mut sessions) = state.sessions.lock() {
        match sessions.get(&token) {
            Some(exp) if *exp > now_secs() => true,
            _ => {
                sessions.remove(&token);
                false
            }
        }
    } else {
        false
    }
}

fn unauthorized() -> Response {
    (StatusCode::UNAUTHORIZED, Json(json!({ "error": tr("请先登录 Web 远程") }))).into_response()
}

fn ok_response(token: &str) -> Response {
    let cookie = format!(
        "{COOKIE_NAME}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={SESSION_TTL_SECS}"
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

/// 签发一个 24 小时有效的会话并返回带 Cookie 的响应。
fn issue_session(state: &SharedState) -> Response {
    state.prune();
    let token = new_token();
    let expires_at = now_secs() + SESSION_TTL_SECS;
    if let Ok(mut sessions) = state.sessions.lock() {
        sessions.insert(token.clone(), expires_at);
    }
    ok_response(&token)
}

fn has_password() -> bool {
    load_config()
        .map(|c| has_web_credentials(&c))
        .unwrap_or(false)
}

// ---------------------------------------------------------------------------
// 路由处理
// ---------------------------------------------------------------------------

async fn session_handler(State(state): State<SharedState>, headers: HeaderMap) -> Json<Value> {
    state.prune();
    if state.local_only {
        return Json(json!({
            "firstRun": false,
            "authenticated": true,
            "local": true,
            "expiresAt": null,
            "webAuthnAvailable": false,
        }));
    }
    let cfg = load_config().ok();
    let authenticated = authorized(&state, &headers);
    let expires_at = if authenticated {
        session_token(&headers).and_then(|t| {
            state.sessions.lock().ok().and_then(|s| s.get(&t).copied())
        })
    } else {
        None
    };
    // 未登录时绝不返回用户名：登录页会在用户填写前把它显示出来，等于泄露账户名。
    // 已登录客户端需要用户名时走鉴权后的 web_remote_status，不放进公开会话端点。
    Json(json!({
        "firstRun": cfg.as_ref().map(|c| !has_web_credentials(c)).unwrap_or(true),
        "authenticated": authenticated,
        "expiresAt": expires_at,
        "webAuthnAvailable": list_credentials().map(|c| !c.is_empty()).unwrap_or(false),
    }))
}

async fn setup_handler(
    State(state): State<SharedState>,
    Json(payload): Json<Value>,
) -> Response {
    if has_password() {
        return (StatusCode::CONFLICT, Json(json!({ "error": tr("远程账户已初始化") }))).into_response();
    }
    let username = payload.get("username").and_then(Value::as_str).unwrap_or("").trim();
    let password = payload.get("password").and_then(Value::as_str).unwrap_or("");
    if username.is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": tr("用户名不能为空") })),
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
    // 重置后重新设置账户：旧令牌一律作废。
    if let Ok(mut sessions) = state.sessions.lock() {
        sessions.clear();
    }
    issue_session(&state)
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
            Json(json!({ "error": tr("用户名或密码错误") })),
        )
            .into_response();
    }
    issue_session(&state)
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

/// 兼容版本机回环端点：入参是 JSON 字符串信封 `{"cmd":..,"args":..}`（与鸿蒙 NAPI 完全一致），
/// 返回 `{ok:true,data}` / `{ok:false,error}`。命令走 NativeRuntime，与鸿蒙共用同一套语义，
/// 包括进程内 run_cli（事件经 state.tx → SSE）、web_remote_* 与数据库命令。
/// 只绑 127.0.0.1 的随机端口，无鉴权；鉴权由 `local_only` 的网络边界保证。
#[allow(dead_code)] // axum 版参考实现；XP 实际走 compat_http::serve_invoke。
async fn compat_invoke_handler(
    Extension(runtime): Extension<Arc<NativeRuntime>>,
    body: String,
) -> Response {
    let payload: Value = match serde_json::from_str(&body) {
        Ok(v) => v,
        Err(e) => {
            return Json(json!({ "ok": false, "error": format!("非法请求信封: {e}") })).into_response();
        }
    };
    let cmd = payload.get("cmd").and_then(Value::as_str).unwrap_or("");
    let args = payload.get("args").cloned().unwrap_or_else(|| json!({}));
    match runtime.invoke(cmd, &args).await {
        Ok(data) => Json(json!({ "ok": true, "data": data })).into_response(),
        Err(e) => Json(json!({ "ok": false, "error": format!("{e:#}") })).into_response(),
    }
}

// ---------------------------------------------------------------------------
// Tauri 命令等价映射
// ---------------------------------------------------------------------------

fn arg_str<'a>(args: &'a Value, key: &str) -> Result<&'a str> {
    args.get(key)
        .and_then(Value::as_str)
        .ok_or_else(|| anyhow!(trf("缺少参数 {key}", &[("key", (key).to_string())])))
}

fn arg_strings(args: &Value, key: &str) -> Vec<String> {
    args.get(key)
        .and_then(Value::as_array)
        .map(|a| a.iter().filter_map(Value::as_str).map(String::from).collect())
        .unwrap_or_default()
}

/// 与 Tauri web_remote_status 同形，供 Web 设置页与重置流程共用。
fn web_remote_status_json() -> Result<Value> {
    let cfg = load_config()?;
    Ok(json!({
        "enabled": cfg.web_remote,
        "port": cfg.web_port,
        "username": cfg.web_username,
        "hasPassword": !cfg.web_password_hash.is_empty(),
    }))
}

/// 与 Tauri ffmpeg_version 同形：供 Web「关于」卡片显示实际版本。
fn ffmpeg_version_text() -> Result<String> {
    let cfg = load_config()?;
    let configured = cfg.ffmpeg_path.trim();
    let candidate = if configured.is_empty() {
        "ffmpeg".to_string()
    } else {
        let p = FsPath::new(configured);
        if p.is_absolute() {
            configured.to_string()
        } else {
            let bundled = project_root().join(configured);
            if bundled.is_file() {
                bundled.to_string_lossy().into_owned()
            } else {
                configured.to_string()
            }
        }
    };
    let output = Command::new(&candidate).arg("-version").output()?;
    let text = String::from_utf8_lossy(&output.stdout);
    Ok(text.lines().next().unwrap_or("").trim().to_string())
}

async fn dispatch(state: &SharedState, cmd: &str, args: &Value) -> Result<Value> {
    match cmd {
        "ffmpeg_version" => Ok(json!(ffmpeg_version_text().unwrap_or_default())),
        "app_platform" => Ok(serde_json::to_value(crate::platform::detect())?),
        "read_config" => {
            let cfg = load_config()?;
            let mut value = serde_json::to_value(cfg)?;
            if let Some(obj) = value.as_object_mut() {
                // 前端不需要知道密码哈希。
                obj.remove("webPasswordHash");
            }
            Ok(value)
        }
        "read_gui_config" => read_gui_config().map_err(|e| anyhow!("{e}")),
        "save_gui_config" => {
            let value = args.get("value").ok_or_else(|| anyhow!(tr("缺少配置内容")))?;
            save_gui_config(value.clone()).map_err(|e| anyhow!("{e}"))?;
            Ok(json!(null))
        }
        "save_config" => {
            let value = args.get("value").ok_or_else(|| anyhow!(tr("缺少配置内容")))?;
            // 合并而不是覆盖：前端读到的配置不含 webPasswordHash，直接写回会抹掉远程密码。
            let mut merged = serde_json::to_value(load_config()?)?;
            if let (Some(dst), Some(src)) = (merged.as_object_mut(), value.as_object()) {
                for (k, v) in src {
                    dst.insert(k.clone(), v.clone());
                }
            }
            // Web 端外观偏好由浏览器 localStorage 负责，清理历史遗留字段，
            // 避免同一份 config.json 同时存在两份相互覆盖的主题设置。
            if let Some(obj) = merged.as_object_mut() {
                for key in ["themeMode", "accentMode", "accentColor", "recentAccents"] {
                    obj.remove(key);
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
        // Web 远程模式无法访问本机文件；桌面端的二维码选择按钮在 IS_WEB 下隐藏。
        "choose_image_file" => Ok(json!(null)),
        "cache_cover" => {
            // 封面下载是同步网络 IO，必须放到阻塞线程池，避免占满 tokio
            // async 工作线程（手机端会并发请求大量封面，曾导致整个服务卡死）。
            let url = arg_str(args, "url")?.to_string();
            tokio::task::spawn_blocking(move || cache_cover(&url))
                .await
                .map_err(|e| anyhow!(trf("封面缓存任务失败: {e}", &[("e", (e).to_string())])))?
        }
        "inspect_video" => {
            let target = arg_str(args, "target")?;
            let kind = args.get("kind").and_then(Value::as_str);
            if kind == Some("collection") {
                return Ok(serde_json::to_value(crate::collection::inspect(target).await?)?);
            }
            let api = BiliApi::new(load_cookies())?;
            Ok(inspect(target, &api, None, kind).await?)
        }
        "inspect_items" => {
            let bvids = arg_strings(args, "bvids");
            let api = BiliApi::new(load_cookies())?;
            Ok(json!({ "items": inspect_items(&api, bvids).await }))
        }
        // 与 Tauri 的 auth_status 命令保持同形：直接返回 LoginState。
        // 之前多包一层 state，前端读到的是 undefined，导致已登录仍显示“未登录”。
        "auth_status" => Ok(serde_json::to_value(get_login_state().await)?),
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
        "webauthn_list" => {
            let list = list_credentials()?;
            let items: Vec<Value> = list.iter().map(|c| json!({
                "id": c.id, "label": c.label, "createdAt": c.created_at,
            })).collect();
            Ok(json!({ "credentials": items }))
        }
        "webauthn_revoke" => {
            let id = args.get("id").and_then(Value::as_str).ok_or_else(|| anyhow!(tr("缺少凭据 id")))?;
            let removed = revoke_credential(id)?;
            Ok(json!({ "id": removed.id }))
        }
        "web_remote_status" => web_remote_status_json(),
        "web_remote_reset" => {
            let removed = clear_credentials()?;
            reset_web_credentials()?;
            // 账户重置后旧会话立即失效，浏览器会回到首次设置门禁。
            if let Ok(mut sessions) = state.sessions.lock() {
                sessions.clear();
            }
            let mut status = web_remote_status_json()?;
            if let Some(obj) = status.as_object_mut() {
                obj.insert("credentialsRemoved".into(), json!(removed));
            }
            Ok(status)
        }
        "web_remote_save_config" => {
            // 用户名为空是显式重置：删除 Web 登录账户与全部通行密钥。
            if args.get("username").and_then(Value::as_str).map(|v| v.trim().is_empty()).unwrap_or(false) {
                let removed = clear_credentials()?;
                reset_web_credentials()?;
                if let Ok(mut sessions) = state.sessions.lock() {
                    sessions.clear();
                }
                let mut status = web_remote_status_json()?;
                if let Some(obj) = status.as_object_mut() {
                    obj.insert("credentialsRemoved".into(), json!(removed));
                }
                return Ok(status);
            }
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
                cfg.web_username = v.trim().into();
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
            web_remote_status_json()
        }
        "run_cli" => run_cli(state, args),
        "cancel_cli" => cancel_cli(state),
        "cli_status" => {
            // 页面刷新后前端据此恢复 activeRunId：服务端进程仍在跑的任务不该被当成暂停。
            let run_id = state.active_run.lock()
                .ok()
                .and_then(|g| g.clone())
                .unwrap_or_default();
            let has_child = state.child.lock()
                .map(|g| g.is_some())
                .unwrap_or(false);
            Ok(json!({ "runId": run_id, "running": has_child && !run_id.is_empty() }))
        }
        "list_inspect_history" => db_list_history(args),
        "push_inspect_history" => db_push_history(args),
        "delete_inspect_history" => db_delete_history(args),
        "clear_inspect_history" => db_clear_history(),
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
        _ => Err(anyhow!(trf("Web 模式不支持的命令: {cmd}", &[("cmd", (cmd).to_string())]))),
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
    let stdout = child.stdout.take().ok_or_else(|| anyhow!(tr("无法读取 CLI 输出")))?;
    {
        let mut guard = state.child.lock().map_err(|e| anyhow!("{e}"))?;
        if let Some(old) = guard.as_mut() {
            let _ = old.kill();
            let _ = old.wait();
        }
        *guard = Some(child);
        if let Ok(mut active) = state.active_run.lock() {
            *active = Some(run_id.clone());
        }
    }

    let tx = state.tx.clone();
    let rid = run_id.clone();
    let child_ref = state.child.clone();
    let active_ref = state.active_run.clone();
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
        // 仅当结束的是当前记录的任务才清空，避免旧进程收尾时误清新任务的 run_id。
        if let Ok(mut active) = active_ref.lock() {
            if active.as_deref() == Some(rid.as_str()) {
                *active = None;
            }
        }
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
    drop(guard);
    if killed {
        if let Ok(mut active) = state.active_run.lock() {
            *active = None;
        }
    }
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
    let entry = args.get("entry").ok_or_else(|| anyhow!(tr("缺少历史记录")))?;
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

fn db_delete_history(args: &Value) -> Result<Value> {
    let bvid = s(args, "bvid");
    if bvid.is_empty() {
        return Ok(json!(0));
    }
    let conn = open_db()?;
    let n = conn.execute("DELETE FROM inspect_history WHERE bvid = ?1", params![bvid])?;
    Ok(json!(n))
}

fn db_clear_history() -> Result<Value> {
    let conn = open_db()?;
    let n = conn.execute("DELETE FROM inspect_history", [])?;
    Ok(json!(n))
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
    let task = args.get("task").ok_or_else(|| anyhow!(tr("缺少任务记录")))?;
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

pub(crate) fn mime_for(path: &FsPath) -> &'static str {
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
            tr("Web 前端资源缺失，请先执行 pnpm --filter @bili/desktop build"),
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
        return (StatusCode::BAD_REQUEST, tr("非法路径")).into_response();
    }
    let cfg = match load_config() {
        Ok(c) => c,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
    };
    let base = resolve_path(&cfg.download_dir);
    let full = base.join(rel_path);
    if !full.is_file() {
        return (StatusCode::NOT_FOUND, tr("文件不存在")).into_response();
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

// ---------------------------------------------------------------------------
// WebAuthn（通行密钥）接口
// ---------------------------------------------------------------------------

/// 提前检测当前 Host 是否可用作 WebAuthn rpId，供前端决定是否显示入口。
async fn webauthn_capability_handler(headers: HeaderMap) -> Json<Value> {
    let host = headers
        .get(header::HOST)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    let rp_id = host.split(':').next().unwrap_or("");
    let usable = rp_id_usable(rp_id);
    let credentials = list_credentials().map(|c| c.len()).unwrap_or(0);
    Json(json!({
        "rpId": rp_id,
        "usable": usable,
        "registered": credentials,
        "reason": if usable { String::new() } else { tr("WebAuthn 需要 localhost 或 HTTPS 域名访问，局域网 IP + HTTP 不可用") },
    }))
}

/// 注册第一步：生成 challenge，返回浏览器 create() 所需参数。
async fn webauthn_register_begin_handler(
    State(state): State<SharedState>,
    headers: HeaderMap,
) -> Response {
    if !authorized(&state, &headers) {
        return unauthorized();
    }
    let webauthn = match webauthn_for_request(&headers) {
        Ok(v) => v,
        Err(e) => return (StatusCode::BAD_REQUEST, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    let cfg = load_config().unwrap_or_default();
    let user_id = format!("bili-dl-{}", cfg.web_username).into_bytes();
    let builder = match webauthn.new_challenge_register_builder(&user_id, &cfg.web_username, &cfg.web_username) {
        Ok(b) => b,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    let (challenge, reg_state) = match webauthn.generate_challenge_register(builder) {
        Ok(v) => v,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    let token = new_token();
    if let Ok(mut states) = state.reg_states.lock() {
        states.insert(token.clone(), (serde_json::to_value(&reg_state).unwrap_or(json!(null)), now_secs() + 300));
    }
    Json(json!({ "state": token, "challenge": challenge })).into_response()
}

/// 注册第二步：浏览器 create() 的结果交给 Rust 验证并持久化凭据。
async fn webauthn_register_finish_handler(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Json(payload): Json<Value>,
) -> Response {
    if !authorized(&state, &headers) {
        return unauthorized();
    }
    let Some(state_token) = payload.get("state").and_then(Value::as_str) else {
        return (StatusCode::BAD_REQUEST, Json(json!({ "error": tr("缺少 ceremony state") }))).into_response();
    };
    let reg_state = match state.reg_states.lock().ok().and_then(|mut s| s.remove(state_token)) {
        Some((value, exp)) if exp > now_secs() => match serde_json::from_value(value) {
            Ok(v) => v,
            Err(e) => return (StatusCode::BAD_REQUEST, Json(json!({ "error": e.to_string() }))).into_response(),
        },
        _ => return (StatusCode::BAD_REQUEST, Json(json!({ "error": tr("注册会话已过期，请重试") }))).into_response(),
    };
    let webauthn = match webauthn_for_request(&headers) {
        Ok(v) => v,
        Err(e) => return (StatusCode::BAD_REQUEST, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    let credential_json = match payload.get("credential") {
        Some(v) => v.clone(),
        None => return (StatusCode::BAD_REQUEST, Json(json!({ "error": tr("缺少凭据数据") }))).into_response(),
    };
    let credential: RegisterPublicKeyCredential = match serde_json::from_value(credential_json) {
        Ok(v) => v,
        Err(e) => return (StatusCode::BAD_REQUEST, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    let verified = match webauthn.register_credential(&credential, &reg_state, None) {
        Ok(v) => v,
        Err(e) => return (StatusCode::BAD_REQUEST, Json(json!({ "error": trf("凭据验证失败：{e}", &[("e", (e).to_string())]) }))).into_response(),
    };
    match add_credential(verified, tr("通行密钥").into()) {
        Ok(entry) => Json(json!({ "ok": true, "id": entry.id, "label": entry.label })).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    }
}

/// 认证第一步：生成 challenge，允许使用任一已注册凭据（无用户名枚举）。
async fn webauthn_login_begin_handler(
    State(state): State<SharedState>,
    headers: HeaderMap,
) -> Response {
    let credentials = match list_credentials() {
        Ok(c) => c.into_iter().map(|e| e.credential).collect::<Vec<_>>(),
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    if credentials.is_empty() {
        return (StatusCode::NOT_FOUND, Json(json!({ "error": tr("尚未注册通行密钥") }))).into_response();
    }
    let webauthn = match webauthn_for_request(&headers) {
        Ok(v) => v,
        Err(e) => return (StatusCode::BAD_REQUEST, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    let builder = match webauthn.new_challenge_authenticate_builder(credentials, None) {
        Ok(b) => b,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    let (challenge, auth_state) = match webauthn.generate_challenge_authenticate(builder) {
        Ok(v) => v,
        Err(e) => return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    let token = new_token();
    if let Ok(mut states) = state.auth_states.lock() {
        states.insert(token.clone(), (serde_json::to_value(&auth_state).unwrap_or(json!(null)), now_secs() + 300));
    }
    Json(json!({ "state": token, "challenge": challenge })).into_response()
}

/// 认证第二步：验证断言签名，成功后签发 24 小时会话。
async fn webauthn_login_finish_handler(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Json(payload): Json<Value>,
) -> Response {
    let Some(state_token) = payload.get("state").and_then(Value::as_str) else {
        return (StatusCode::BAD_REQUEST, Json(json!({ "error": tr("缺少 ceremony state") }))).into_response();
    };
    let auth_state = match state.auth_states.lock().ok().and_then(|mut s| s.remove(state_token)) {
        Some((value, exp)) if exp > now_secs() => match serde_json::from_value(value) {
            Ok(v) => v,
            Err(e) => return (StatusCode::BAD_REQUEST, Json(json!({ "error": e.to_string() }))).into_response(),
        },
        _ => return (StatusCode::BAD_REQUEST, Json(json!({ "error": tr("登录会话已过期，请重试") }))).into_response(),
    };
    let webauthn = match webauthn_for_request(&headers) {
        Ok(v) => v,
        Err(e) => return (StatusCode::BAD_REQUEST, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    let credential_json = match payload.get("credential") {
        Some(v) => v.clone(),
        None => return (StatusCode::BAD_REQUEST, Json(json!({ "error": tr("缺少凭据数据") }))).into_response(),
    };
    let credential: PublicKeyCredential = match serde_json::from_value(credential_json) {
        Ok(v) => v,
        Err(e) => return (StatusCode::BAD_REQUEST, Json(json!({ "error": e.to_string() }))).into_response(),
    };
    let result = match webauthn.authenticate_credential(&credential, &auth_state) {
        Ok(v) => v,
        Err(e) => return (StatusCode::UNAUTHORIZED, Json(json!({ "error": trf("通行密钥验证失败：{e}", &[("e", (e).to_string())]) }))).into_response(),
    };
    if let Err(e) = update_counter(
        &base64::Engine::encode(&base64::engine::general_purpose::URL_SAFE_NO_PAD, result.cred_id()),
        result.counter(),
    ) {
        return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response();
    }
    issue_session(&state)
}

/// 已注册凭据列表（供设置页展示与撤销）。
async fn webauthn_credentials_handler(State(state): State<SharedState>, headers: HeaderMap) -> Response {
    if !authorized(&state, &headers) {
        return unauthorized();
    }
    match list_credentials() {
        Ok(list) => Json(json!({ "credentials": list })).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({ "error": e.to_string() }))).into_response(),
    }
}

/// 撤销指定凭据（令牌）。
async fn webauthn_revoke_handler(
    State(state): State<SharedState>,
    headers: HeaderMap,
    Json(payload): Json<Value>,
) -> Response {
    if !authorized(&state, &headers) {
        return unauthorized();
    }
    let Some(id) = payload.get("id").and_then(Value::as_str) else {
        return (StatusCode::BAD_REQUEST, Json(json!({ "error": tr("缺少凭据 id") }))).into_response();
    };
    match revoke_credential(id) {
        Ok(entry) => Json(json!({ "ok": true, "id": entry.id })).into_response(),
        Err(e) => (StatusCode::BAD_REQUEST, Json(json!({ "error": e.to_string() }))).into_response(),
    }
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

/// 绑定 Web 远程监听端口，返回实际使用的端口。
pub async fn bind_web_listener(port: u16) -> Result<(TcpListener, u16)> {
    let port = if port == 0 { DEFAULT_WEB_PORT } else { port };
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    let listener = TcpListener::bind(addr).await?;
    Ok((listener, port))
}

/// 启动 Web 远程服务，监听 0.0.0.0 方便手机在同一局域网访问。
pub async fn serve(port: u16) -> Result<()> {
    let state = Arc::new(WebState::new()?);
    let (listener, port) = bind_web_listener(port).await?;
    println!("{}", trf("[bili-dl] Web 远程已启动：http://0.0.0.0:{port}", &[("port", (port).to_string())]));
    serve_listener(listener, state, std::future::pending()).await
}

/// 兼容版本机回环服务：只绑 127.0.0.1；port=0 时由系统分配真随机端口；无鉴权。
/// 启动后把实际端口写入 port_file，供 launcher 轮询。命令走 NativeRuntime（鸿蒙同款），
/// 前端注入 compat-bridge.js 后以为自己仍在 Tauri 中。
pub async fn serve_local(port: u16, port_file: Option<&str>) -> Result<()> {
    let runtime = Arc::new(NativeRuntime::with_mode(true).context("创建兼容版本机运行时失败")?);
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    // XP 上 tokio/mio 的 socket 创建/接管路径会触发 10041/10022；
    // compat 服务改用 std::net 的阻塞监听线程，命令执行仍复用 tokio runtime。
    let listener = std::net::TcpListener::bind(addr)
        .with_context(|| format!("绑定本机回环地址 {addr} 失败"))?;
    let actual_port = listener.local_addr().context("读取本机监听端口失败")?.port();
    if let Some(pf) = port_file {
        if let Some(parent) = FsPath::new(pf).parent() {
            if !parent.as_os_str().is_empty() {
                let _ = std::fs::create_dir_all(parent);
            }
        }
        std::fs::write(pf, actual_port.to_string()).context("写入端口文件失败")?;
    }
    println!(
        "{}",
        trf("[bili-dl] 兼容版本机服务已启动：http://127.0.0.1:{port}", &[("port", (actual_port).to_string())])
    );
    let events = runtime.event_tx();
    let handle = tokio::runtime::Handle::current();
    tokio::task::spawn_blocking(move || crate::compat_http::serve_std(listener, events, runtime, handle))
        .await
        .context("compat 服务线程启动失败")?
        .context("compat 服务运行失败")
}

/// compat 专用 router：与 serve_listener 共用静态资源/事件/文件路由，
/// 但 invoke 端点换成走 NativeRuntime 的 `/api/compat/invoke`（鸿蒙同款信封）。
#[allow(dead_code)] // axum 版参考实现；XP 实际走 compat_http::serve_std。
async fn serve_compat_listener<F>(
    listener: TcpListener,
    state: SharedState,
    runtime: Arc<NativeRuntime>,
    shutdown: F,
) -> Result<()>
where
    F: std::future::Future<Output = ()> + Send + 'static,
{
    let app = Router::new()
        .route("/api/session", get(session_handler))
        .route("/api/events", get(events_handler))
        .route("/api/compat/invoke", post(compat_invoke_handler))
        .route("/files/{*rel}", get(file_handler))
        .fallback(static_handler)
        .layer(Extension(runtime))
        .with_state(state);

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown)
        .await?;
    Ok(())
}

/// 使用给定 WebState 与关闭信号运行服务，供进程内宿主（鸿蒙 NAPI）复用。
pub(crate) async fn serve_listener<F>(listener: TcpListener, state: SharedState, shutdown: F) -> Result<()>
where
    F: std::future::Future<Output = ()> + Send + 'static,
{
    let app = Router::new()
        .route("/api/session", get(session_handler))
        .route("/api/setup", post(setup_handler))
        .route("/api/login", post(login_handler))
        .route("/api/logout", post(logout_handler))
        .route("/api/webauthn/capability", get(webauthn_capability_handler))
        .route("/api/webauthn/register/begin", post(webauthn_register_begin_handler))
        .route("/api/webauthn/register/finish", post(webauthn_register_finish_handler))
        .route("/api/webauthn/login/begin", post(webauthn_login_begin_handler))
        .route("/api/webauthn/login/finish", post(webauthn_login_finish_handler))
        .route("/api/webauthn/credentials", get(webauthn_credentials_handler))
        .route("/api/webauthn/revoke", post(webauthn_revoke_handler))
        .route("/api/events", get(events_handler))
        .route("/api/invoke", post(invoke_handler))
        .route("/files/{*rel}", get(file_handler))
        .fallback(static_handler)
        .with_state(state);

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown)
        .await?;
    Ok(())
}
