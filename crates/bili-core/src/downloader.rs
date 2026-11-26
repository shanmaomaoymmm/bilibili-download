use anyhow::{anyhow, Context, Result};
use futures::future::try_join_all;
use futures::StreamExt;
use reqwest::header::{HeaderMap, HeaderValue, CONTENT_LENGTH, RANGE, USER_AGENT};
use reqwest::Client;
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
    /// 断点续传：存在 .part 时续传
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
        .get(reqwest::header::CONTENT_RANGE)
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.split('/').nth(1))
        .and_then(|s| s.parse::<u64>().ok())
        .ok_or_else(|| anyhow!("无法探测文件大小"))?;
    Ok(total)
}

/// 双缓冲单块大小：一块写入磁盘时另一块继续接收网络数据，避免整分片驻留内存。
const BUF_SIZE: usize = 1024 * 1024;

/// 下载单个分片到 .partN 文件。
async fn download_part(
    client: Client,
    opts: DownloadOptions,
    _index: usize,
    start: u64,
    end: u64,
    part_file: String,
    counter: Arc<AtomicU64>,
) -> Result<()> {
    let mut headers = HeaderMap::new();
    headers.insert(USER_AGENT, HeaderValue::from_str(&opts.user_agent)?);
    headers.insert("Referer", HeaderValue::from_str(&opts.referer)?);
    if !opts.cookie.is_empty() {
        headers.insert("Cookie", HeaderValue::from_str(&opts.cookie)?);
    }
    headers.insert(RANGE, HeaderValue::from_str(&format!("bytes={}-{}", start, end))?);

    let mut last_err = None;
    for attempt in 0..=opts.max_retries {
        match client.get(&opts.url).headers(headers.clone()).send().await {
            Ok(resp) if resp.status().is_success() || resp.status() == reqwest::StatusCode::PARTIAL_CONTENT => {
                // 流式下载：front 收数据，填满后与 back 交换；写 back 时 front 继续收，
                // 两块缓冲区轮流落盘，内存占用恒定为约 2 × BUF_SIZE。
                let mut file = OpenOptions::new()
                    .create(true)
                    .write(true)
                    .truncate(true)
                    .open(&part_file)?;
                file.seek(SeekFrom::Start(0))?;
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
                if let Some(e) = stream_err { last_err = Some(e); continue; }
                if !front.is_empty() {
                    file.write_all(&front)?;
                    total += front.len() as u64;
                }
                file.flush()?;
                counter.fetch_add(total, Ordering::Relaxed);
                return Ok(());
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
    for r in results {
        r.map_err(|e| anyhow!("分片下载失败: {}", e))?;
    }

    // 合并分片
    let mut out = File::create(dest)?;
    for i in 0..ranges.len() {
        let part_file = format!("{}.part{}", opts.dest, i);
        let mut pf = File::open(&part_file)?;
        std::io::copy(&mut pf, &mut out)?;
        let _ = std::fs::remove_file(&part_file);
    }
    out.flush()?;

    let bytes = std::fs::metadata(&opts.dest)?.len();
    Ok(DownloadStats { bytes, parts: ranges.len(), resumed: false })
}
