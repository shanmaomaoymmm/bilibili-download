#![deny(clippy::all)]

use napi::bindgen_prelude::*;
use napi_derive::napi;
use std::sync::Arc;

use bili_core::{download, mux, sha256_file, DownloadOptions, MuxOptions};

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
