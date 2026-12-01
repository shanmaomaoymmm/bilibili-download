#[cfg(target_env = "ohos")]
use crate::ffmpeg_ohos_bindings::*;
#[cfg(target_env = "ohos")]
use anyhow::bail;
#[cfg(not(target_env = "ohos"))]
use anyhow::Context;
use anyhow::{anyhow, Result};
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
///
/// 优先级：显式配置 > 包内自带（GUI/CLI 同级）> PATH > WinGet 安装位置。
/// 发布包把 ffmpeg 放在可执行文件同级，使其脱离系统 FFmpeg 也能合流。
pub fn find_ffmpeg(explicit: &str) -> Option<PathBuf> {
    if !explicit.is_empty() {
        let p = PathBuf::from(explicit);
        if p.exists() { return Some(p); }
    }
    // 1) 包内自带：优先按当前进程 exe 定位，发布包中 ffmpeg 与 exe 同级。
    #[cfg(windows)]
    const BIN: &str = "ffmpeg.exe";
    #[cfg(not(windows))]
    const BIN: &str = "ffmpeg";
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            let p = dir.join(BIN);
            if p.is_file() { return Some(p); }
        }
    }
    // 2) PATH
    if let Ok(out) = Command::new("ffmpeg").arg("-version").output() {
        if out.status.success() { return Some(PathBuf::from("ffmpeg")); }
    }
    // 3) 常见 WinGet 安装位置
    if let Ok(local) = std::env::var("LOCALAPPDATA") {
        let p = PathBuf::from(local)
            .join("Microsoft").join("WinGet").join("Links").join("ffmpeg.exe");
        if p.exists() { return Some(p); }
    }
    None
}

/// 用 FFmpeg 合并 DASH 视频流与音频流（stream copy，无损）。
pub fn mux(opts: MuxOptions) -> Result<MuxResult> {
    // 确保输出目录存在
    if let Some(parent) = Path::new(&opts.output).parent() {
        std::fs::create_dir_all(parent)?;
    }

    #[cfg(target_env = "ohos")]
    return mux_ohos(&opts);

    #[cfg(not(target_env = "ohos"))]
    {
    let ffmpeg = find_ffmpeg(&opts.ffmpeg_path)
        .ok_or_else(|| anyhow!("未找到 FFmpeg，请在配置中指定 ffmpegPath"))?;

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
}

#[cfg(target_env = "ohos")]
unsafe fn err_text(code: i32) -> String {
    let mut buf = [0 as std::ffi::c_char; 256];
    if av_strerror(code, buf.as_mut_ptr(), buf.len()) == 0 {
        std::ffi::CStr::from_ptr(buf.as_ptr()).to_string_lossy().into_owned()
    } else {
        format!("FFmpeg 错误 {code}")
    }
}

/// FFmpeg 资源的统一清理点，保证错误路径也能关闭输入/输出与 AVIO。
#[cfg(target_env = "ohos")]
struct RemuxGuard {
    video: *mut AVFormatContext,
    audio: *mut AVFormatContext,
    output: *mut AVFormatContext,
    io_opened: bool,
}

#[cfg(target_env = "ohos")]
impl Drop for RemuxGuard {
    fn drop(&mut self) {
        unsafe {
            if !self.output.is_null() {
                if self.io_opened && !(*self.output).pb.is_null() {
                    avio_closep(&mut (*self.output).pb);
                }
                avformat_free_context(self.output);
            }
            if !self.audio.is_null() {
                avformat_close_input(&mut self.audio);
            }
            if !self.video.is_null() {
                avformat_close_input(&mut self.video);
            }
        }
    }
}

#[cfg(target_env = "ohos")]
unsafe fn open_input(path: &str) -> Result<*mut AVFormatContext> {
    let c_path = std::ffi::CString::new(path)?;
    let mut ctx: *mut AVFormatContext = std::ptr::null_mut();
    let rc = avformat_open_input(&mut ctx, c_path.as_ptr(), std::ptr::null(), std::ptr::null_mut());
    if rc < 0 {
        return Err(anyhow!("打开输入失败 {path}: {}", err_text(rc)));
    }
    let rc = avformat_find_stream_info(ctx, std::ptr::null_mut());
    if rc < 0 {
        avformat_close_input(&mut ctx);
        return Err(anyhow!("读取流信息失败 {path}: {}", err_text(rc)));
    }
    Ok(ctx)
}

#[cfg(target_env = "ohos")]
unsafe fn first_stream(ctx: *mut AVFormatContext, media_type: i32) -> Result<usize> {
    for i in 0..(*ctx).nb_streams as usize {
        let stream = *(*ctx).streams.add(i);
        if !stream.is_null()
            && !(*stream).codecpar.is_null()
            && (*(*stream).codecpar).codec_type == media_type
        {
            return Ok(i);
        }
    }
    Err(anyhow!("未找到 {}", if media_type == AVMediaType_AVMEDIA_TYPE_VIDEO { "视频流" } else { "音频流" }))
}

#[cfg(target_env = "ohos")]
unsafe fn copy_stream(
    output: *mut AVFormatContext,
    input: *mut AVFormatContext,
    index: usize,
) -> Result<i32> {
    let src = *(*input).streams.add(index);
    if src.is_null() {
        bail!("输入流 {index} 为空");
    }
    let dst = avformat_new_stream(output, std::ptr::null());
    if dst.is_null() {
        bail!("创建输出流失败");
    }
    let rc = avcodec_parameters_copy((*dst).codecpar, (*src).codecpar);
    if rc < 0 {
        bail!("复制编码参数失败: {}", err_text(rc));
    }
    (*(*dst).codecpar).codec_tag = 0;
    (*dst).time_base = (*src).time_base;
    Ok((*dst).index)
}

#[cfg(target_env = "ohos")]
unsafe fn remux_inputs(
    output: *mut AVFormatContext,
    inputs: &[(*mut AVFormatContext, &Vec<i32>)],
) -> Result<()> {
    let packet = av_packet_alloc();
    if packet.is_null() {
        bail!("分配 AVPacket 失败");
    }
    for (input, map) in inputs {
        while av_read_frame(*input, packet) >= 0 {
            let index = (*packet).stream_index as usize;
            if index >= map.len() || map[index] < 0 {
                av_packet_unref(packet);
                continue;
            }
            let src = *(*(*input)).streams.add(index);
            let out_index = map[index] as usize;
            let dst = *(*output).streams.add(out_index);
            if src.is_null() || dst.is_null() {
                av_packet_unref(packet);
                continue;
            }
            av_packet_rescale_ts(packet, (*src).time_base, (*dst).time_base);
            (*packet).stream_index = map[index];
            let rc = av_interleaved_write_frame(output, packet);
            if rc < 0 {
                let mut to_free = packet;
                av_packet_free(&mut to_free);
                bail!("写入输出失败: {}", err_text(rc));
            }
        }
    }
    let mut to_free = packet;
    av_packet_free(&mut to_free);
    Ok(())
}

#[cfg(target_env = "ohos")]
fn mux_ohos(opts: &MuxOptions) -> Result<MuxResult> {
    unsafe {
        let output_path = std::ffi::CString::new(opts.output.as_str())?;
        let mut guard = RemuxGuard {
            video: open_input(&opts.video)?,
            audio: std::ptr::null_mut(),
            output: std::ptr::null_mut(),
            io_opened: false,
        };
        guard.audio = open_input(&opts.audio)?;

        let vi = first_stream(guard.video, AVMediaType_AVMEDIA_TYPE_VIDEO)?;
        let ai = first_stream(guard.audio, AVMediaType_AVMEDIA_TYPE_AUDIO)?;

        let mut out: *mut AVFormatContext = std::ptr::null_mut();
        let rc = avformat_alloc_output_context2(
            &mut out,
            std::ptr::null(),
            c"mp4".as_ptr(),
            output_path.as_ptr(),
        );
        if rc < 0 || out.is_null() {
            bail!("创建 MP4 输出上下文失败: {}", err_text(rc));
        }
        guard.output = out;
        av_opt_set(
            (*out).priv_data,
            c"movflags".as_ptr(),
            c"+faststart".as_ptr(),
            0,
        );

        let video_out_index = copy_stream(out, guard.video, vi)?;
        let audio_out_index = copy_stream(out, guard.audio, ai)?;
        let mut video_map = vec![-1i32; (*guard.video).nb_streams as usize];
        let mut audio_map = vec![-1i32; (*guard.audio).nb_streams as usize];
        video_map[vi] = video_out_index;
        audio_map[ai] = audio_out_index;

        let rc = avio_open(&mut (*out).pb, output_path.as_ptr(), 2);
        if rc < 0 {
            bail!("打开输出文件失败 {}: {}", opts.output, err_text(rc));
        }
        guard.io_opened = true;

        let rc = avformat_write_header(out, std::ptr::null_mut());
        if rc < 0 {
            bail!("写入 MP4 头失败: {}", err_text(rc));
        }
        remux_inputs(out, &[(guard.video, &video_map), (guard.audio, &audio_map)])?;
        let rc = av_write_trailer(out);
        if rc < 0 {
            bail!("写入 MP4 尾失败: {}", err_text(rc));
        }
        Ok(MuxResult { ok: true, path: opts.output.clone(), error: None })
    }
}
