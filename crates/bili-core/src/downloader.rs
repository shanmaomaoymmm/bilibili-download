use anyhow::{anyhow, Context, Result};
use futures::future::try_join_all;
use futures::StreamExt;
use reqwest::header::{HeaderMap, HeaderValue, CONTENT_LENGTH, CONTENT_RANGE, RANGE, USER_AGENT};
use reqwest::{Client, StatusCode};
use serde::Serialize;
use std::fs::{File, OpenOptions};
use std::io::{Seek, SeekFrom, Write};
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::Duration;

#[derive(Debug, Clone)]
pub struct DownloadOptions {
    pub url: String,
    pub dest: String,
    pub referer: String,
    pub user_agent: String,
    pub cookie: String,
    /// 分片数
    pub parts: usize,
    pub max_retries: u32,
    /// 断点续传：存在 .partN 时从已下载字节继续，而非从头覆盖
    pub resume: bool,
}

#[derive(Debug, Serialize, Clone)]
pub struct DownloadStats {
    pub bytes: u64,
    pub parts: usize,
    pub resumed: bool,
}

/// 探测文件大小（HEAD），失败时用 GET Range 0-0 推断。
fn auth_headers(opts: &DownloadOptions) -> Result<HeaderMap> {
    let mut headers = HeaderMap::new();
    headers.insert(USER_AGENT, HeaderValue::from_str(&opts.user_agent)?);
    headers.insert("Referer", HeaderValue::from_str(&opts.referer)?);
    if !opts.cookie.is_empty() {
        headers.insert("Cookie", HeaderValue::from_str(&opts.cookie)?);
    }
    Ok(headers)
}

async fn probe_size(client: &Client, opts: &DownloadOptions) -> Result<u64> {
    let resp = client
        .head(&opts.url)
        .headers(auth_headers(opts)?)
        .send()
        .await
        .context("HEAD 探测失败")?;
    if resp.status().is_success() {
        if let Some(len) = resp.headers().get(CONTENT_LENGTH).and_then(|v| v.to_str().ok()) {
            if let Ok(n) = len.parse::<u64>() {
                if n > 0 { return Ok(n); }
            }
        }
    }

    // 兜底：GET Range 0-0，从 Content-Range 解析总长度
    let mut headers = auth_headers(opts)?;
    headers.insert(RANGE, HeaderValue::from_static("bytes=0-0"));
    let resp = client.get(&opts.url).headers(headers).send().await?;
    let total = resp
        .headers()
        .get(CONTENT_RANGE)
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.split('/').nth(1))
        .and_then(|s| s.parse::<u64>().ok())
        .ok_or_else(|| anyhow!("无法探测文件大小"))?;
    Ok(total)
}

/// 双缓冲单块大小：一块写入磁盘时另一块继续接收网络数据，避免整分片驻留内存。
const BUF_SIZE: usize = 1024 * 1024;

/// 解析 Content-Range: "bytes 100-199/500" → (start, end, total)
fn parse_content_range(value: &str) -> Option<(u64, u64, u64)> {
    let body = value.strip_prefix("bytes ")?;
    let (range, total) = body.split_once('/')?;
    let (start, end) = range.split_once('-')?;
    Some((start.parse().ok()?, end.parse().ok()?, total.parse().ok()?))
}

/// 读取已有分片的字节数（断点位置）。
fn existing_part_size(part_file: &str) -> u64 {
    std::fs::metadata(part_file).map(|m| m.len()).unwrap_or(0)
}

/// 下载单个分片到 .partN 文件，支持从断点续传。
///
/// 借鉴 JiJiDownCore：分片文件本身就是状态。续传时 `stat` 已落盘字节数，
/// 用 `Range: bytes=<start+completed>-<end>` 请求剩余区间，append 写入。
/// 服务端忽略 Range（返回 200 而非 206）时清空分片从头下载，避免拼接错位。
async fn download_part(
    client: Client,
    opts: DownloadOptions,
    index: usize,
    start: u64,
    end: u64,
    part_file: String,
    counter: Arc<AtomicU64>,
) -> Result<bool> {
    let expected = end - start + 1;
    let mut completed = if opts.resume { existing_part_size(&part_file) } else { 0 };
    // 分片已完整：直接跳过（避免重复请求）。
    if completed >= expected {
        counter.fetch_add(completed, Ordering::Relaxed);
        return Ok(completed > 0);
    }
    // 已落盘字节超过预期（源变更/脏文件）：丢弃重下。
    if completed > expected {
        let _ = std::fs::remove_file(&part_file);
        completed = 0;
    }

    let mut last_err = None;
    for attempt in 0..=opts.max_retries {
        let from = start + completed;
        let mut headers = HeaderMap::new();
        headers.insert(USER_AGENT, HeaderValue::from_str(&opts.user_agent)?);
        headers.insert("Referer", HeaderValue::from_str(&opts.referer)?);
        if !opts.cookie.is_empty() {
            headers.insert("Cookie", HeaderValue::from_str(&opts.cookie)?);
        }
        headers.insert(RANGE, HeaderValue::from_str(&format!("bytes={}-{}", from, end))?);

        match client.get(&opts.url).headers(headers).send().await {
            Ok(resp) if resp.status() == StatusCode::PARTIAL_CONTENT => {
                // 校验 CDN 返回的区间与请求一致，防止错位拼接（借鉴 JiJiDownCore 的 Content-Range 强校验）。
                let range_ok = resp
                    .headers()
                    .get(CONTENT_RANGE)
                    .and_then(|v| v.to_str().ok())
                    .and_then(parse_content_range)
                    .map(|(s, e, _)| s == from && e == end)
                    .unwrap_or(false);
                if !range_ok {
                    last_err = Some(anyhow!("分片 {} Content-Range 与请求不符（请求 {}-{}）", index, from, end));
                    // 源可能忽略 Range 或被 CDN 改写：清空分片，下次从 0 重下整段。
                    if opts.resume {
                        let _ = std::fs::remove_file(&part_file);
                        completed = 0;
                    }
                    continue;
                }

                let mut file = OpenOptions::new()
                    .create(true)
                    .write(true)
                    // 续传用 append 追加，确保新数据接在已完成字节之后；write(true) 供新建时使用。
                    .append(true)
                    .open(&part_file)?;
                // append 模式下写入总在文件末尾。分片文件存的是「该分片内」的数据，
                // 因此文件长度应等于分片内已下载字节 completed（= from - start），
                // 而不是绝对起点 from。分片被删后 completed=0，文件末尾也应为 0。
                let actual = file.seek(SeekFrom::End(0))?;
                if actual != completed {
                    last_err = Some(anyhow!(
                        "分片 {} 断点不一致：期望 {}，实际 {}", index, completed, actual
                    ));
                    drop(file);
                    continue;
                }

                let mut stream = resp.bytes_stream();
                let mut front = Vec::with_capacity(BUF_SIZE);
                let mut back = Vec::with_capacity(BUF_SIZE);
                let mut total = 0u64;
                let mut stream_err = None;
                while let Some(chunk) = stream.next().await {
                    match chunk {
                        Ok(chunk) => {
                            if front.len() + chunk.len() > BUF_SIZE {
                                std::mem::swap(&mut front, &mut back);
                                back.extend_from_slice(&chunk);
                                file.write_all(&back)?;
                                total += back.len() as u64;
                                back.clear();
                            } else {
                                front.extend_from_slice(&chunk);
                            }
                        }
                        Err(e) => { stream_err = Some(anyhow!("读取流失败: {}", e)); break; }
                    }
                }
                if let Some(e) = stream_err {
                    last_err = Some(e);
                    // 保留已落盘的分片，下次从新断点续传。
                    completed = existing_part_size(&part_file);
                    drop(file);
                    continue;
                }
                if !front.is_empty() {
                    file.write_all(&front)?;
                    total += front.len() as u64;
                }
                file.flush()?;
                drop(file);

                let now = existing_part_size(&part_file);
                if now < expected {
                    // 服务端提前结束：记录为失败，保留分片继续重试。
                    last_err = Some(anyhow!("分片 {} 数据不完整：{}/{}", index, now, expected));
                    completed = now;
                    continue;
                }
                counter.fetch_add(total, Ordering::Relaxed);
                return Ok(completed > 0);
            }
            Ok(resp) if resp.status() == StatusCode::OK => {
                // 服务端忽略了 Range：清空分片从头下载整段，避免拼出错误文件。
                if opts.resume {
                    let _ = std::fs::remove_file(&part_file);
                }
                let mut file = OpenOptions::new()
                    .create(true)
                    .write(true)
                    .truncate(true)
                    .open(&part_file)?;
                let mut stream = resp.bytes_stream();
                let mut front = Vec::with_capacity(BUF_SIZE);
                let mut back = Vec::with_capacity(BUF_SIZE);
                let mut total = 0u64;
                let mut stream_err = None;
                while let Some(chunk) = stream.next().await {
                    match chunk {
                        Ok(chunk) => {
                            if front.len() + chunk.len() > BUF_SIZE {
                                std::mem::swap(&mut front, &mut back);
                                back.extend_from_slice(&chunk);
                                file.write_all(&back)?;
                                total += back.len() as u64;
                                back.clear();
                            } else {
                                front.extend_from_slice(&chunk);
                            }
                        }
                        Err(e) => { stream_err = Some(anyhow!("读取流失败: {}", e)); break; }
                    }
                }
                if let Some(e) = stream_err {
                    last_err = Some(e);
                    completed = existing_part_size(&part_file);
                    continue;
                }
                if !front.is_empty() {
                    file.write_all(&front)?;
                    total += front.len() as u64;
                }
                file.flush()?;
                drop(file);
                let now = existing_part_size(&part_file);
                if now < expected {
                    last_err = Some(anyhow!("分片 {} 数据不完整：{}/{}", index, now, expected));
                    completed = now;
                    continue;
                }
                counter.fetch_add(total, Ordering::Relaxed);
                return Ok(false);
            }
            Ok(resp) => last_err = Some(anyhow!("HTTP {}: {}", resp.status(), opts.url)),
            Err(e) => last_err = Some(anyhow!("请求失败: {}", e)),
        }
        if attempt < opts.max_retries {
            tokio::time::sleep(Duration::from_millis(500 * (attempt as u64 + 1))).await;
        }
    }
    Err(last_err.unwrap_or_else(|| anyhow!("分片下载失败")))
}

/// 主下载入口：并发分片 + 合并 + 断点续传。
pub async fn download(opts: DownloadOptions) -> Result<DownloadStats> {
    let dest = Path::new(&opts.dest);
    if let Some(parent) = dest.parent() {
        std::fs::create_dir_all(parent)?;
    }

    let client = Client::builder()
        .timeout(Duration::from_secs(120))
        .connect_timeout(Duration::from_secs(20))
        .build()?;

    // 探测总大小
    let total = probe_size(&client, &opts).await?;
    if total == 0 { return Err(anyhow!("文件大小为 0")); }

    let parts = opts.parts.max(1).min(32);
    let chunk = (total + parts as u64 - 1) / parts as u64;
    let mut ranges = Vec::new();
    let mut start = 0u64;
    while start < total {
        let end = std::cmp::min(start + chunk - 1, total - 1);
        ranges.push((start, end));
        start = end + 1;
    }

    let counter = Arc::new(AtomicU64::new(0));
    let mut handles = Vec::new();
    for (i, &(s, e)) in ranges.iter().enumerate() {
        let client = client.clone();
        let opts = opts.clone();
        let part_file = format!("{}.part{}", opts.dest, i);
        let counter = counter.clone();
        handles.push(tokio::spawn(async move {
            download_part(client, opts, i, s, e, part_file, counter).await
        }));
    }
    let results = try_join_all(handles).await.map_err(|e| anyhow!("分片任务调度失败: {}", e))?;
    let mut resumed = false;
    for r in results {
        resumed |= r.map_err(|e| anyhow!("分片下载失败: {}", e))?;
    }

    // 合并分片前逐个校验大小，避免把半截分片拼成损坏文件。
    for (i, &(s, e)) in ranges.iter().enumerate() {
        let part_file = format!("{}.part{}", opts.dest, i);
        let size = std::fs::metadata(&part_file)
            .with_context(|| format!("分片 {} 不存在", i))?
            .len();
        let expected = e - s + 1;
        if size != expected {
            return Err(anyhow!("分片 {} 大小不符：期望 {}，实际 {}", i, expected, size));
        }
    }

    // 合并分片到临时文件，再原子 rename，避免半截成品。
    let temp = format!("{}.merging", opts.dest);
    {
        let mut out = File::create(&temp)?;
        for i in 0..ranges.len() {
            let part_file = format!("{}.part{}", opts.dest, i);
            let mut pf = File::open(&part_file)?;
            std::io::copy(&mut pf, &mut out)?;
        }
        out.flush()?;
    }
    let merged = std::fs::metadata(&temp)?.len();
    if merged != total {
        let _ = std::fs::remove_file(&temp);
        return Err(anyhow!("合并后大小不符：期望 {}，实际 {}", total, merged));
    }
    std::fs::rename(&temp, dest)?;

    // 合并成功后删除分片，保留失败任务的分片供下次续传。
    for i in 0..ranges.len() {
        let part_file = format!("{}.part{}", opts.dest, i);
        let _ = std::fs::remove_file(&part_file);
    }

    let bytes = std::fs::metadata(&opts.dest)?.len();
    Ok(DownloadStats { bytes, parts: ranges.len(), resumed })
}
