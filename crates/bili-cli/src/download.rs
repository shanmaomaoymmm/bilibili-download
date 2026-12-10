use crate::i18n::{tr, trf};
use crate::api::{BiliApi, PlayUrlInfo, VideoInfo};
use crate::auth::load_cookies;
use crate::codec::{codecs_from_value, label as codec_label};
use crate::http::{header_pairs_owned, UA};
use crate::naming::{render_collection_dir, render_multi_page_dir, render_name};
use crate::paths::{ensure_layout, state_file, tmp_dir};
use crate::quality::{main_qn, parse_quality, QualityChoice};
use crate::reporter::Reporter;
use crate::selection::{indices, pages_for, parse_selection, preview, Selection};
use crate::types::{
    Config, DownloadItemEvent, DownloadPlanItem, DownloadProgressEvent, TaskState, VideoRef,
};
use anyhow::{anyhow, Result};
use bili_core::{download, mux, DownloadOptions, MuxOptions};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

#[derive(Debug)]
pub struct DownloadOutcome {
    pub total: usize,
    pub ok: usize,
    pub skipped: usize,
    pub failed: usize,
    pub dir: String,
    pub files: Vec<String>,
}

#[derive(Clone)]
struct Job {
    bvid: String,
    reference: VideoRef,
    info: VideoInfo,
    page: u32,
    target_dir: PathBuf,
}

fn load_states() -> BTreeMap<String, TaskState> {
    let path = state_file();
    if !path.is_file() {
        return BTreeMap::new();
    }
    serde_json::from_str::<BTreeMap<String, TaskState>>(&std::fs::read_to_string(path).unwrap_or_default())
        .unwrap_or_default()
}

fn save_states(states: &BTreeMap<String, TaskState>) {
    let _ = ensure_layout();
    if let Ok(text) = serde_json::to_string_pretty(states) {
        let _ = std::fs::write(state_file(), text);
    }
}

async fn probe_size(api: &BiliApi, url: &str, referer: &str, cookie: &str, fallback: u64) -> u64 {
    let headers = vec![
        ("User-Agent".to_string(), UA.to_string()),
        ("Referer".to_string(), referer.to_string()),
        ("Cookie".to_string(), cookie.to_string()),
        ("Range".to_string(), "bytes=0-0".to_string()),
    ];
    if let Ok((_, hs, _)) = api.http.get_bytes(url, &header_pairs_owned(&headers)).await {
        if let Some(cr) = hs.get("content-range").and_then(|v| v.to_str().ok()) {
            if let Some(total) = cr.split('/').nth(1).and_then(|s| s.parse::<u64>().ok()) {
                if total > 0 {
                    return total;
                }
            }
        }
        if let Some(len) = hs.get("content-length").and_then(|v| v.to_str().ok()) {
            if let Ok(n) = len.parse::<u64>() {
                if n > 0 {
                    return n;
                }
            }
        }
    }
    fallback
}

fn collect_stream_urls(main: Option<String>, backups: Vec<String>) -> Vec<String> {
    let mut out = Vec::new();
    if let Some(u) = main {
        out.push(u);
    }
    for u in backups {
        if !out.contains(&u) {
            out.push(u);
        }
    }
    out
}

fn part_files(dest: &Path) -> Vec<PathBuf> {
    let dir = match dest.parent() {
        Some(d) => d,
        None => return vec![],
    };
    let name = dest.file_name().and_then(|s| s.to_str()).unwrap_or("");
    std::fs::read_dir(dir)
        .map(|rd| {
            rd.filter_map(Result::ok)
                .filter_map(|e| {
                    let f = e.file_name().to_string_lossy().to_string();
                    if f.starts_with(&format!("{name}.part")) && f.rsplit('.').next().map(|n| n.chars().all(|c| c.is_ascii_digit())).unwrap_or(false) {
                        Some(e.path())
                    } else {
                        None
                    }
                })
                .collect()
        })
        .unwrap_or_default()
}

fn clear_chunks(dest: &Path) {
    for p in part_files(dest) {
        let _ = std::fs::remove_file(p);
    }
}

fn stream_complete(dest: &Path, total: u64) -> bool {
    if !dest.is_file() || !part_files(dest).is_empty() {
        return false;
    }
    let size = std::fs::metadata(dest).map(|m| m.len()).unwrap_or(0);
    size > 0 && (total == 0 || size.abs_diff(total) <= std::cmp::max(4096, total / 100))
}

fn spawn_progress(
    reporter: Reporter,
    dest: PathBuf,
    bvid: String,
    page: u32,
    file: String,
    total: Arc<AtomicU64>,
    base: u32,
    span: u32,
    stop: Arc<AtomicBool>,
) {
    tokio::spawn(async move {
        let mut ticker = tokio::time::interval(Duration::from_millis(400));
        let mut last = u32::MAX;
        loop {
            ticker.tick().await;
            if stop.load(Ordering::Relaxed) {
                break;
            }
            let bytes: u64 = part_files(&dest).iter().filter_map(|p| std::fs::metadata(p).ok()).map(|m| m.len()).sum();
            if bytes == 0 {
                continue;
            }
            let size = total.load(Ordering::Relaxed);
            let ratio = if size > 0 {
                (bytes as f64 / size as f64).min(1.0)
            } else {
                (bytes as f64 / (bytes as f64 + 8.0 * 1024.0 * 1024.0)).min(1.0)
            };
            let pct = (base as f64 + ratio * span as f64).round() as u32;
            if pct != last {
                last = pct;
                reporter.progress_item(&DownloadProgressEvent {
                    bvid: bvid.clone(),
                    page,
                    file: file.clone(),
                    percent: pct,
                    stage: "video".into(),
                });
            }
        }
    });
}

async fn download_stream(
    api: &BiliApi,
    cfg: &Config,
    reporter: &Reporter,
    urls: Vec<String>,
    dest: &Path,
    referer: &str,
    cookie: &str,
    fallback: u64,
    bvid: &str,
    cid: u64,
    kind: &str,
    choice: &QualityChoice,
    codecs: &[String],
) -> Result<u64> {
    let mut urls = urls;
    let mut total = probe_size(api, urls.first().map(String::as_str).unwrap_or(""), referer, cookie, fallback).await;
    for round in 0..=2 {
        let mut last_err = String::new();
        for url in &urls {
            let opts = DownloadOptions {
                url: url.clone(),
                dest: dest.to_string_lossy().to_string(),
                referer: referer.to_string(),
                user_agent: UA.to_string(),
                cookie: cookie.to_string(),
                parts: cfg.concurrency.max(1) as usize,
                max_retries: 3,
                resume: true,
            };
            match download(opts).await {
                Ok(stats) => {
                    if stats.resumed {
                        reporter.success(trf("{}从断点续传完成: {}", &[("__0", (if kind == "video" { tr("视频流") } else { tr("音频流") }).to_string()), ("__1", (dest.file_name().and_then(|s| s.to_str()).unwrap_or("")).to_string())]));
                    }
                    return Ok(total);
                }
                Err(e) => last_err = format!("{e:#}"),
            }
        }
        let expired = regex::Regex::new(r"HTTP\s+(403|404|410)\b|无法探测文件大小|大小不符|Content-Range 与请求不符")
            .unwrap()
            .is_match(&last_err);
        if !expired || round == 2 {
            return Err(anyhow!(trf("{}下载失败: {}", &[("__0", (kind).to_string()), ("__1", (&last_err[..last_err.len().min(200)]).to_string())])));
        }
        reporter.warn(trf("{}真实链接已失效，后台重新获取…", &[("__0", (if kind == "video" { tr("视频流") } else { tr("音频流") }).to_string())]));
        let fresh: PlayUrlInfo = api.play_url(bvid, cid, choice, codecs).await?;
        let next = if kind == "video" {
            collect_stream_urls(fresh.video_url, fresh.video_backups)
        } else {
            collect_stream_urls(fresh.audio_url, fresh.audio_backups)
        };
        if next.is_empty() {
            return Err(anyhow!(trf("{}重新获取的真实链接为空", &[("__0", (kind).to_string())])));
        }
        let new_total = probe_size(api, &next[0], referer, cookie, fallback).await;
        if new_total > 0 && total > 0 && new_total.abs_diff(total) > std::cmp::max(4096, total / 100) {
            clear_chunks(dest);
        }
        if new_total > 0 {
            total = new_total;
        }
        urls = next;
    }
    Err(anyhow!(trf("{}重试次数已用尽", &[("__0", (kind).to_string())])))
}

async fn download_page(
    api: &BiliApi,
    cfg: &Config,
    reporter: &Reporter,
    job: &Job,
    states: &Arc<Mutex<BTreeMap<String, TaskState>>>,
    downdir: &Path,
    force: bool,
    completed: &AtomicU64,
    queue_len: usize,
) -> &'static str {
    let key = format!(
        "{}/{}_p{}",
        path_relative(downdir, &job.target_dir),
        job.bvid,
        job.page
    );
    let mut hasher = Sha256::new();
    hasher.update(key.as_bytes());
    let digest = hex::encode(hasher.finalize());
    let work = tmp_dir().join(&digest[..20]);
    let digest2 = hex::encode(Sha256::digest(key.as_bytes()));
    let file_name = render_name(cfg, &job.info, job.page);
    let target = job.target_dir.join(&file_name);
    let temp_target = PathBuf::from(format!("{}.part.mp4", target.to_string_lossy()));

    {
        let mut guard = match states.lock() {
            Ok(g) => g,
            Err(_) => return "failed",
        };
        guard.insert(
            key.clone(),
            TaskState {
                key: key.clone(),
                bvid: job.bvid.clone(),
                page: job.page,
                target: target.to_string_lossy().to_string(),
                status: "pending".into(),
                updated_at: now_secs(),
                ..Default::default()
            },
        );
        save_states(&guard);
    }

    if !force && target.is_file() && std::fs::metadata(&target).map(|m| m.len()).unwrap_or(0) > 1024 * 100 {
        if let Ok(mut guard) = states.lock() {
            if let Some(s) = guard.get_mut(&key) {
                s.status = "done".into();
            }
            save_states(&guard);
        }
        reporter.success(trf("跳过已存在: {file_name}", &[("file_name", (file_name).to_string())]));
        done_event(reporter, completed, queue_len, &job.bvid, job.page, &file_name, "skipped");
        return "skipped";
    }

    let cid = job
        .info
        .pages
        .iter()
        .find(|p| p.page == job.page)
        .map(|p| p.cid)
        .or(job.reference.cid)
        .unwrap_or(0);
    if cid == 0 {
        return "failed";
    }

    if force {
        let _ = std::fs::remove_dir_all(&work);
    }
    let _ = std::fs::create_dir_all(&work);
    let cookies = load_cookies();
    let cookie = cookies.iter().map(|(k, v)| format!("{k}={v}")).collect::<Vec<_>>().join("; ");
    let referer = format!("https://www.bilibili.com/video/{}/", job.bvid);
    let choice = parse_quality(Some(quality_value(cfg).as_str())).unwrap_or(QualityChoice::Auto);
    let codecs = codecs_from_value(&cfg.codec).unwrap_or_else(|_| vec!["avc".into()]);

    // 通知 GUI：该文件已开始处理（解析播放地址/连接 CDN），尚未有字节进度。
    reporter.progress_item(&DownloadProgressEvent {
        bvid: job.bvid.clone(),
        page: job.page,
        file: file_name.clone(),
        percent: 0,
        stage: "connect".into(),
    });

    let play = match api.play_url(&job.bvid, cid, &choice, &codecs).await {
        Ok(p) => p,
        Err(e) => {
            reporter.error(trf("解析播放地址失败 {}: {e}", &[("e", (e).to_string()), ("__0", (job.bvid).to_string())]));
            return "failed";
        }
    };
    if let QualityChoice::Fixed(token) = &choice {
        if let Some(q) = main_qn(token) {
            if play.quality < q {
                reporter.warn(trf("{} p{} 无片源，实际 {}", &[("__0", (job.bvid).to_string()), ("__1", (job.page).to_string()), ("__2", (play.quality).to_string())]));
            }
        }
    }
    if play.codec_fallback {
        reporter.warn(trf("{} p{}: {} 在该档无片源，已回退 {}", &[("__0", (job.bvid).to_string()), ("__1", (job.page).to_string()), ("__2", (codec_label(codecs.first().map(String::as_str))).to_string()), ("__3", (codec_label(play.codec.as_deref())).to_string())]));
    }
    let duration = job.info.pages.iter().find(|p| p.page == job.page).map(|p| p.duration).unwrap_or(0);
    let has_audio = play.dash && play.audio_url.is_some();
    let video_dest = work.join("video.m4s");
    let audio_dest = work.join("audio.m4s");

    let report = |pct: u32, stage: &str| {
        reporter.progress_item(&DownloadProgressEvent {
            bvid: job.bvid.clone(),
            page: job.page,
            file: file_name.clone(),
            percent: pct,
            stage: stage.to_string(),
        });
    };

    let video_urls = collect_stream_urls(play.video_url.clone(), play.video_backups.clone());
    if video_urls.is_empty() {
        reporter.error(tr("未获取到视频流地址"));
        return "failed";
    }
    let video_fallback = play.video_size.saturating_mul(duration) / 8;
    let video_total = Arc::new(AtomicU64::new(0));
    if stream_complete(&video_dest, 0) {
        reporter.success(tr("视频流已完成，直接复用"));
    } else {
        if has_audio {
            let stop = Arc::new(AtomicBool::new(false));
            spawn_progress(reporter.clone(), video_dest.clone(), job.bvid.clone(), job.page, file_name.clone(), video_total.clone(), 0, 78, stop.clone());
            let r = download_stream(api, cfg, reporter, video_urls, &video_dest, &referer, &cookie, video_fallback, &job.bvid, cid, "video", &choice, &codecs).await;
            stop.store(true, Ordering::Relaxed);
            match r {
                Ok(n) => video_total.store(n, Ordering::Relaxed),
                Err(e) => {
                    reporter.error(trf("视频流失败: {e}", &[("e", (e).to_string())]));
                    return "failed";
                }
            }
        } else {
            let stop = Arc::new(AtomicBool::new(false));
            spawn_progress(reporter.clone(), video_dest.clone(), job.bvid.clone(), job.page, file_name.clone(), video_total.clone(), 0, 96, stop.clone());
            let r = download_stream(api, cfg, reporter, video_urls, &video_dest, &referer, &cookie, video_fallback, &job.bvid, cid, "video", &choice, &codecs).await;
            stop.store(true, Ordering::Relaxed);
            match r {
                Ok(n) => video_total.store(n, Ordering::Relaxed),
                Err(e) => {
                    reporter.error(trf("视频流失败: {e}", &[("e", (e).to_string())]));
                    return "failed";
                }
            }
        }
    }
    report(if has_audio { 78 } else { 96 }, "video");

    if has_audio {
        let urls = collect_stream_urls(play.audio_url.clone(), play.audio_backups.clone());
        let fallback = play.audio_size.saturating_mul(duration) / 8;
        let total = Arc::new(AtomicU64::new(0));
        let stop = Arc::new(AtomicBool::new(false));
        spawn_progress(reporter.clone(), audio_dest.clone(), job.bvid.clone(), job.page, file_name.clone(), total.clone(), 78, 18, stop.clone());
        let r = download_stream(api, cfg, reporter, urls, &audio_dest, &referer, &cookie, fallback, &job.bvid, cid, "audio", &choice, &codecs).await;
        stop.store(true, Ordering::Relaxed);
        if let Err(e) = r {
            reporter.error(trf("音频流失败: {e}", &[("e", (e).to_string())]));
            return "failed";
        }
        report(96, "audio");

        if let Ok(mut guard) = states.lock() {
            if let Some(s) = guard.get_mut(&key) {
                s.status = "merging".into();
                s.quality = Some(play.quality);
                s.codec = play.codec.clone();
            }
            save_states(&guard);
        }
        reporter.info(trf("合成: {file_name}", &[("file_name", (file_name).to_string())]));
        report(98, "merge");
        let opts = MuxOptions {
            video: video_dest.to_string_lossy().to_string(),
            audio: audio_dest.to_string_lossy().to_string(),
            output: temp_target.to_string_lossy().to_string(),
            ffmpeg_path: cfg.ffmpeg_path.clone(),
        };
        let result = tokio::task::spawn_blocking(move || mux(opts)).await;
        match result {
            Ok(Ok(r)) if r.ok => {}
            Ok(Ok(r)) => {
                reporter.error(trf("音视频合成失败: {}", &[("__0", (r.error.unwrap_or_default()).to_string())]));
                return "failed";
            }
            Ok(Err(e)) => {
                reporter.error(trf("音视频合成失败: {e}", &[("e", (e).to_string())]));
                return "failed";
            }
            Err(e) => {
                reporter.error(trf("合成任务失败: {e}", &[("e", (e).to_string())]));
                return "failed";
            }
        }
    } else if let Err(e) = std::fs::copy(&video_dest, &temp_target) {
        reporter.error(trf("落盘失败: {e}", &[("e", (e).to_string())]));
        return "failed";
    }

    if target.exists() {
        let _ = std::fs::remove_file(&target);
    }
    if let Err(e) = std::fs::rename(&temp_target, &target) {
        reporter.error(trf("重命名失败: {e}", &[("e", (e).to_string())]));
        return "failed";
    }
    let _ = std::fs::remove_dir_all(&work);

    {
        let mut guard = match states.lock() {
            Ok(g) => g,
            Err(_) => return "failed",
        };
        if let Some(s) = guard.get_mut(&key) {
            s.status = "done".into();
            s.quality = Some(play.quality);
            s.codec = play.codec.clone();
            s.updated_at = now_secs();
        }
        save_states(&guard);
    }
    report(100, "merge");
    done_event(reporter, completed, queue_len, &job.bvid, job.page, &file_name, "done");
    let _ = digest2;
    "ok"
}

fn done_event(reporter: &Reporter, completed: &AtomicU64, total: usize, bvid: &str, page: u32, file: &str, status: &str) {
    let n = completed.fetch_add(1, Ordering::Relaxed) as usize + 1;
    reporter.progress(n, total, Some(file));
    reporter.item(&DownloadItemEvent {
        bvid: bvid.to_string(),
        page,
        file: file.to_string(),
        status: status.to_string(),
    });
}

fn path_relative(base: &Path, target: &Path) -> String {
    target
        .strip_prefix(base)
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_else(|_| "_root".into())
}

fn now_secs() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

fn quality_value(cfg: &Config) -> String {
    match &cfg.quality {
        Value::String(s) => s.clone(),
        Value::Number(n) => n.to_string(),
        _ => "0".into(),
    }
}

fn collect_mp4(dir: &Path, base: &Path) -> Vec<String> {
    let mut out = Vec::new();
    if let Ok(rd) = std::fs::read_dir(dir) {
        for entry in rd.filter_map(Result::ok) {
            let p = entry.path();
            if p.is_dir() {
                out.extend(collect_mp4(&p, base));
            } else if p.to_string_lossy().to_lowercase().ends_with(".mp4") {
                out.push(path_relative(base, &p));
            }
        }
    }
    out.sort();
    out
}

pub async fn run_download(
    api: &BiliApi,
    cfg: &Config,
    reporter: &Reporter,
    refs: &[VideoRef],
    downdir: &Path,
    pages: Option<&str>,
    dry_run: bool,
    force: bool,
) -> Result<DownloadOutcome> {
    let _ = ensure_layout();
    let _ = std::fs::create_dir_all(downdir);
    let selection: Option<Selection> = parse_selection(pages)?;
    if let Some(sel) = &selection {
        reporter.info(trf("选择 -p {}", &[("__0", (preview(sel)).to_string())]));
    }

    let active: Vec<VideoRef> = match &selection {
        Some(sel) => {
            let idx = indices(sel);
            refs.iter()
                .filter(|r| r.collection.is_none() || idx.contains(&r.index.unwrap_or(1)))
                .cloned()
                .collect()
        }
        None => refs.to_vec(),
    };

    if dry_run {
        reporter.info(trf("[dry-run] 选中 {} 个视频，目标根目录 {}", &[("__0", (active.len()).to_string()), ("__1", (downdir.display()).to_string())]));
        for r in &active {
            reporter.info(format!("  {} {}", r.bvid, r.title.clone().unwrap_or_default()));
        }
        return Ok(DownloadOutcome {
            total: active.len(),
            ok: 0,
            skipped: 0,
            failed: 0,
            dir: downdir.to_string_lossy().to_string(),
            files: vec![],
        });
    }

    let mut jobs: Vec<Job> = Vec::new();
    let mut outcome = DownloadOutcome {
        total: 0,
        ok: 0,
        skipped: 0,
        failed: 0,
        dir: downdir.to_string_lossy().to_string(),
        files: vec![],
    };
    for r in &active {
        let info = match api.video_info(&r.bvid).await {
            Ok(i) => i,
            Err(e) => {
                reporter.error(trf("解析失败 {}: {e}", &[("e", (e).to_string()), ("__0", (r.bvid).to_string())]));
                outcome.failed += 1;
                continue;
            }
        };
        let all: Vec<u32> = info.pages.iter().map(|p| p.page).collect();
        let chosen: Vec<u32> = if let Some(sel) = &selection {
            if r.collection.is_some() {
                match pages_for(sel, r.index.unwrap_or(1)) {
                    Some(p) => all.iter().copied().filter(|x| p.contains(x)).collect(),
                    None => all.clone(),
                }
            } else {
                let idx = indices(sel);
                all.iter().copied().filter(|x| idx.contains(&(*x as usize))).collect()
            }
        } else if let Some(p) = r.page {
            vec![p]
        } else {
            all.clone()
        };
        let valid: Vec<u32> = chosen.iter().copied().filter(|p| all.contains(p)).collect();
        if valid.is_empty() {
            continue;
        }
        let target_dir = if let Some(col) = &r.collection {
            downdir.join(render_collection_dir(cfg, col))
        } else if info.pages.len() > 1 {
            downdir.join(render_multi_page_dir(cfg, &info))
        } else {
            downdir.to_path_buf()
        };
        for page in valid {
            jobs.push(Job {
                bvid: r.bvid.clone(),
                reference: r.clone(),
                info: info.clone(),
                page,
                target_dir: target_dir.clone(),
            });
        }
    }

    outcome.total = jobs.len();
    let plan: Vec<DownloadPlanItem> = jobs
        .iter()
        .map(|j| {
            let part = j.info.pages.iter().find(|p| p.page == j.page).map(|p| p.part.clone()).unwrap_or_default();
            let video_title = j.info.title.clone();
            let title = if j.info.pages.len() > 1 && !part.is_empty() && part != video_title {
                format!("{video_title} · {part}")
            } else {
                video_title.clone()
            };
            let file = render_name(cfg, &j.info, j.page);
            let rel = path_relative(downdir, &j.target_dir.join(&file));
            DownloadPlanItem {
                bvid: j.bvid.clone(),
                page: j.page,
                title,
                video_title,
                part,
                pic: if j.info.pic.is_empty() {
                    j.reference.pic.clone().unwrap_or_default()
                } else {
                    j.info.pic.clone()
                },
                file: file.clone(),
                rel_path: rel,
                owner: j.info.owner.clone(),
                source: j.reference.source.clone().unwrap_or_else(|| "video".into()),
                collection_name: j.reference.collection.as_ref().map(|c| c.name.clone()).unwrap_or_default(),
                collection_kind: j.reference.collection.as_ref().map(|c| c.kind.clone()).unwrap_or_default(),
                index: j.reference.index.unwrap_or(0),
            }
        })
        .collect();
    reporter.plan(&plan);

    let concurrency = cfg.concurrency.max(1) as usize;
    reporter.info(trf("开始下载 {} 个分 P，并发 {concurrency}", &[("concurrency", (concurrency).to_string()), ("__0", (jobs.len()).to_string())]));
    let cursor = Arc::new(AtomicU64::new(0));
    let completed = Arc::new(AtomicU64::new(0));
    let ok_count = Arc::new(AtomicU64::new(0));
    let skipped_count = Arc::new(AtomicU64::new(0));
    let failed_count = Arc::new(AtomicU64::new(0));
    let states = Arc::new(Mutex::new(load_states()));
    let api = Arc::new(api.clone());
    let cfg = Arc::new(cfg.clone());
    let reporter = Arc::new(reporter.clone());
    let downdir = Arc::new(downdir.to_path_buf());
    let jobs = Arc::new(jobs);

    let mut handles = Vec::new();
    for _ in 0..concurrency {
        let cursor = cursor.clone();
        let completed = completed.clone();
        let ok_count = ok_count.clone();
        let skipped_count = skipped_count.clone();
        let failed_count = failed_count.clone();
        let states = states.clone();
        let api = api.clone();
        let cfg = cfg.clone();
        let reporter = reporter.clone();
        let downdir = downdir.clone();
        let jobs = jobs.clone();
        handles.push(tokio::spawn(async move {
            loop {
                let i = cursor.fetch_add(1, Ordering::Relaxed) as usize;
                if i >= jobs.len() {
                    break;
                }
                let job = &jobs[i];
                let result = download_page(&api, &cfg, &reporter, job, &states, &downdir, force, &completed, jobs.len()).await;
                match result {
                    "ok" => { ok_count.fetch_add(1, Ordering::Relaxed); }
                    "skipped" => { skipped_count.fetch_add(1, Ordering::Relaxed); }
                    _ => { failed_count.fetch_add(1, Ordering::Relaxed); }
                }
            }
        }));
    }
    for h in handles {
        let _ = h.await;
    }

    outcome.ok = ok_count.load(Ordering::Relaxed) as usize;
    outcome.skipped = skipped_count.load(Ordering::Relaxed) as usize;
    outcome.failed = failed_count.load(Ordering::Relaxed) as usize;
    outcome.files = collect_mp4(downdir.as_ref(), downdir.as_ref());
    reporter.success(trf("完成：成功 {}，跳过 {}，失败 {}，目录 {}", &[("__0", (outcome.ok).to_string()), ("__1", (outcome.skipped).to_string()), ("__2", (outcome.failed).to_string()), ("__3", (downdir.display()).to_string())]));
    Ok(outcome)
}
