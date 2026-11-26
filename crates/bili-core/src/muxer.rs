use anyhow::{anyhow, Context, Result};
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::process::Command;

#[derive(Debug, Clone)]
pub struct MuxOptions {
    pub video: String,
    pub audio: String,
    pub output: String,
    /// 用户指定的 ffmpeg 路径；为空则自动探测
    pub ffmpeg_path: String,
}

#[derive(Debug, Serialize, Clone)]
pub struct MuxResult {
    pub ok: bool,
    pub path: String,
    pub error: Option<String>,
}

/// 自动探测 FFmpeg 可执行文件。
pub fn find_ffmpeg(explicit: &str) -> Option<PathBuf> {
    if !explicit.is_empty() {
        let p = PathBuf::from(explicit);
        if p.exists() { return Some(p); }
    }
    // 1) PATH
    if let Ok(out) = Command::new("ffmpeg").arg("-version").output() {
        if out.status.success() { return Some(PathBuf::from("ffmpeg")); }
    }
    // 2) 常见 WinGet 安装位置
    if let Ok(local) = std::env::var("LOCALAPPDATA") {
        let p = PathBuf::from(local)
            .join("Microsoft").join("WinGet").join("Links").join("ffmpeg.exe");
        if p.exists() { return Some(p); }
    }
    None
}

/// 用 FFmpeg 合并 DASH 视频流与音频流（stream copy，无损）。
pub fn mux(opts: MuxOptions) -> Result<MuxResult> {
    let ffmpeg = find_ffmpeg(&opts.ffmpeg_path)
        .ok_or_else(|| anyhow!("未找到 FFmpeg，请在配置中指定 ffmpegPath"))?;

    // 确保输出目录存在
    if let Some(parent) = Path::new(&opts.output).parent() {
        std::fs::create_dir_all(parent)?;
    }

    let output = Command::new(&ffmpeg)
        .args([
            "-y",
            "-i", &opts.video,
            "-i", &opts.audio,
            "-c", "copy",
            "-movflags", "+faststart",
            "-map", "0:v:0",
            "-map", "1:a:0",
            &opts.output,
        ])
        .output()
        .context("FFmpeg 执行失败")?;

    if !output.status.success() {
        let err = String::from_utf8_lossy(&output.stderr);
        return Ok(MuxResult {
            ok: false,
            path: opts.output,
            error: Some(err.chars().take(800).collect()),
        });
    }

    Ok(MuxResult { ok: true, path: opts.output, error: None })
}
