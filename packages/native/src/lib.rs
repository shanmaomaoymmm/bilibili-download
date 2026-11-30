#![deny(clippy::all)]

use napi_derive_ohos::napi;
use napi_ohos::bindgen_prelude::*;
use std::sync::{Arc, Mutex, OnceLock};

use bili_cli::web::NativeRuntime;
use bili_core::{download, mux, sha256_file, DownloadOptions, MuxOptions};
use serde_json::Value;

#[napi(object)]
pub struct JsDownloadRequest {
    pub url: String,
    pub dest: String,
    pub referer: String,
    pub user_agent: String,
    pub cookie: Option<String>,
    pub parts: Option<i32>,
    pub max_retries: Option<i32>,
}

#[napi(object)]
pub struct JsDownloadResult {
    pub ok: bool,
    pub path: String,
    pub bytes: f64,
    /// 本次是否命中了断点续传（至少一个分片有已下载数据）
    pub resumed: bool,
    pub error: Option<String>,
}

#[napi(object)]
pub struct JsMuxRequest {
    pub video: String,
    pub audio: String,
    pub output: String,
    pub ffmpeg_path: Option<String>,
}

#[napi(object)]
pub struct JsMuxResult {
    pub ok: bool,
    pub path: String,
    pub error: Option<String>,
}

#[napi]
pub async fn download_file(req: JsDownloadRequest) -> Result<JsDownloadResult> {
    let opts = DownloadOptions {
        url: req.url,
        dest: req.dest.clone(),
        referer: req.referer,
        user_agent: req.user_agent,
        cookie: req.cookie.unwrap_or_default(),
        parts: req.parts.unwrap_or(4) as usize,
        max_retries: req.max_retries.unwrap_or(5) as u32,
        resume: true,
    };
    match download(opts).await {
        Ok(stats) => Ok(JsDownloadResult {
            ok: true,
            path: req.dest,
            bytes: stats.bytes as f64,
            resumed: stats.resumed,
            error: None,
        }),
        Err(e) => Ok(JsDownloadResult {
            ok: false,
            path: req.dest,
            bytes: 0.0,
            resumed: false,
            error: Some(format!("{:#}", e)),
        }),
    }
}

#[napi]
pub async fn mux_av(req: JsMuxRequest) -> Result<JsMuxResult> {
    let opts = MuxOptions {
        video: req.video,
        audio: req.audio,
        output: req.output.clone(),
        ffmpeg_path: req.ffmpeg_path.unwrap_or_default(),
    };
    // FFmpeg 合成是阻塞式，放到阻塞线程池
    let result = tokio::task::spawn_blocking(move || mux(opts)).await;
    match result {
        Ok(Ok(r)) => Ok(JsMuxResult { ok: r.ok, path: r.path, error: r.error }),
        Ok(Err(e)) => Ok(JsMuxResult {
            ok: false,
            path: req.output,
            error: Some(format!("{:#}", e)),
        }),
        Err(e) => Ok(JsMuxResult {
            ok: false,
            path: req.output,
            error: Some(format!("任务失败: {}", e)),
        }),
    }
}

#[napi]
pub async fn file_sha256(path: String) -> Result<String> {
    let p = Arc::new(path);
    let result = tokio::task::spawn_blocking(move || sha256_file(&p)).await;
    match result {
        Ok(Ok(hash)) => Ok(hash),
        Ok(Err(e)) => Err(Error::from_reason(format!("{:#}", e))),
        Err(e) => Err(Error::from_reason(format!("任务失败: {}", e))),
    }
}

// ---------------------------------------------------------------------------
// HarmonyOS 进程内命令桥：桌面端同一份 Vue UI 的 invoke 命令直接走 Rust CLI 核心。
// ---------------------------------------------------------------------------

static RUNTIME: OnceLock<NativeRuntime> = OnceLock::new();
static EVENT_RX: Mutex<Option<tokio::sync::broadcast::Receiver<String>>> = Mutex::new(None);

fn cli_runtime() -> Result<&'static NativeRuntime> {
    if let Some(runtime) = RUNTIME.get() {
        return Ok(runtime);
    }
    let runtime = NativeRuntime::new()
        .map_err(|e| Error::from_reason(format!("初始化 Rust 核心失败: {e:#}")))?;
    let rx = runtime.subscribe();
    let _ = RUNTIME.set(runtime);
    *EVENT_RX
        .lock()
        .map_err(|e| Error::from_reason(format!("事件总线锁失败: {e}")))? = Some(rx);
    Ok(RUNTIME.get().expect("runtime 刚写入"))
}

/// 宿主必须最先调用：把应用私有目录注入 Rust 侧，config/cookies/下载都写这里。
#[napi]
pub fn set_data_dir(path: String) -> Result<()> {
    let dir = std::path::PathBuf::from(&path);
    std::fs::create_dir_all(&dir)
        .map_err(|e| Error::from_reason(format!("创建数据目录失败: {e}")))?;
    // edition 2021 下 set_var 是安全 API；只在 App 启动时调用一次。
    std::env::set_var("BILI_DATA_DIR", dir);
    // 鸿蒙端已随包分发 LGPL FFmpeg 动态库，走 DASH + 进程内 stream-copy 合流。
    std::env::set_var("BILI_FORCE_MERGED_MP4", "0");
    Ok(())
}

/// 与桌面端 `window.__TAURI_INTERNALS__.invoke(cmd, args)` 同形。
/// args 为 JSON 字符串，返回值也是 JSON 字符串（null 返回 "null"）。
#[napi]
pub async fn invoke(cmd: String, args_json: String) -> Result<String> {
    let args: Value = serde_json::from_str(&args_json)
        .map_err(|e| Error::from_reason(format!("参数不是合法 JSON: {e}")))?;
    let value = cli_runtime()?
        .invoke(&cmd, &args)
        .await
        .map_err(|e| Error::from_reason(format!("{cmd} 失败: {e:#}")))?;
    Ok(value.to_string())
}

/// 进程内 CLI 通过 Reporter 产出的 NDJSON 事件，由前端轮询后转成 Tauri event。
#[napi]
pub fn take_events() -> Result<Vec<String>> {
    let _ = cli_runtime()?;
    let mut guard = EVENT_RX
        .lock()
        .map_err(|e| Error::from_reason(format!("事件总线锁失败: {e}")))?;
    let mut events = Vec::new();
    if let Some(rx) = guard.as_mut() {
        loop {
            match rx.try_recv() {
                Ok(event) => events.push(event),
                Err(_) => break,
            }
        }
    }
    Ok(events)
}
