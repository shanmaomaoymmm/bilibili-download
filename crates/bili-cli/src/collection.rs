//!B站「数字收藏集 / 装扮收藏集」下载。
//!
//! 参考父目录 BilibiliCollectionsDownloader 的流程，但去掉 Selenium：
//! - 分享短链（b23.tv / bilibili.com/h5/mall/digital-card/home）跳转后的 URL 直接带 act_id/lottery_id；
//! - 收藏集分享二维码可本地解码成同样的链接；
//! - 也可直接传 `act_id:lottery_id`；
//! - 详情接口当前返回 `collect_list` 数字键对象（旧版是 item_list / collect_infos），这里三种都兼容。
//!
//! 视频是 CDN 直链 mp4，图片是 PNG，不需要 FFmpeg，复用 Reporter 的 plan/progress-item/item 事件接入队列。

use crate::i18n::{tr, trf};
use anyhow::{anyhow, Result};
use futures::{stream, StreamExt};
use reqwest::header::{HeaderMap, HeaderName, HeaderValue};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::Duration;

use crate::download::DownloadOutcome;
use crate::http::{map_reqwest_error, UA};
use crate::reporter::Reporter;
use crate::types::{Config, DownloadItemEvent, DownloadPlanItem, DownloadProgressEvent};

const DETAIL_API: &str = "https://api.bilibili.com/x/vas/dlc_act/lottery/home_detail/v2";
const ACT_LIST_API: &str = "https://api.bilibili.com/x/vas/dlc_act/act/list";
const REFERER: &str = "https://www.bilibili.com/";

/// 资源类型：无水印动画 / 图片 / 带水印动画。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AssetKind {
    Image,
    Video,
    Watermark,
}

impl AssetKind {
    fn as_str(self) -> &'static str {
        match self {
            Self::Image => "image",
            Self::Video => "video",
            Self::Watermark => "watermark",
        }
    }

    fn dir(self) -> &'static str {
        match self {
            Self::Image => "img",
            Self::Video => "video",
            Self::Watermark => "watermark_video",
        }
    }

    fn ext(self) -> &'static str {
        match self {
            Self::Image => "png",
            Self::Video | Self::Watermark => "mp4",
        }
    }
}

/// 一个可下载资产（一张卡的图片或视频）。
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CollectionAsset {
    pub id: String,
    pub name: String,
    pub kind: AssetKind,
    pub url: String,
    /// 卡片封面；视频与图片共用同一张卡面图。
    pub pic: String,
    pub duration: u64,
}

/// 一个收藏集的解析结果，同时也是 `info --kind collection` 的输出。
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CollectionInfo {
    /// 固定为 "collection"，让前端按统一方式识别解析结果。
    pub kind: String,
    /// 固定为 "collection"，与 SourceKind 对齐。
    pub source: String,
    pub act_id: u64,
    pub lottery_id: u64,
    pub name: String,
    pub cover: String,
    /// 对外（GUI）字段名与 InspectCollection.items 对齐，Rust 内部继续叫 assets。
    #[serde(rename = "items")]
    pub assets: Vec<CollectionAsset>,
}

fn client() -> Result<reqwest::Client> {
    Ok(reqwest::Client::builder()
        .no_proxy()
        .user_agent(UA)
        .timeout(Duration::from_secs(25))
        .build()?)
}

fn header_map() -> HeaderMap {
    let mut headers = HeaderMap::new();
    headers.insert(HeaderName::from_static("user-agent"), HeaderValue::from_static(UA));
    headers.insert(HeaderName::from_static("referer"), HeaderValue::from_static(REFERER));
    headers
}

fn as_str(v: Option<&Value>) -> &str {
    v.and_then(Value::as_str).unwrap_or("")
}

fn first_url(v: Option<&Value>) -> String {
    match v {
        Some(Value::Array(list)) => list
            .iter()
            .find_map(|x| x.as_str().filter(|s| !s.is_empty()))
            .unwrap_or("")
            .to_string(),
        Some(Value::String(s)) => s.clone(),
        _ => String::new(),
    }
}

fn collect_entries(value: Option<&Value>) -> Vec<Value> {
    match value {
        Some(Value::Array(list)) => list.clone(),
        // 当前接口返回 {"collect_list":{"0":{...},"1":{...}}}。
        Some(Value::Object(map)) => map.values().cloned().collect(),
        _ => Vec::new(),
    }
}

fn safe_name(name: &str) -> String {
    let replaced = name
        .replace(['·', '•'], "_")
        .replace(['\\', '/', ':', '*', '?', '"', '<', '>', '|'], "_")
        .replace(['\r', '\n', '\t'], " ");
    let mut out = String::new();
    let mut last_space = false;
    for ch in replaced.chars() {
        if ch == ' ' {
            if last_space {
                continue;
            }
            last_space = true;
        } else {
            last_space = false;
        }
        out.push(if ch == ' ' { '_' } else { ch });
    }
    let out = out.trim_matches(|c| c == '_' || c == '.').to_string();
    if out.is_empty() { "unnamed".into() } else { out }
}

/// 从任意文本里提取 act_id / lottery_id；URL 优先取 query。
fn ids_from_text(input: &str) -> Option<(u64, u64)> {
    if let Ok(url) = url::Url::parse(input) {
        let act = url
            .query_pairs()
            .find(|(k, _)| k == "act_id" || k == "dlc_act_id")
            .and_then(|(_, v)| v.parse::<u64>().ok());
        let lottery = url
            .query_pairs()
            .find(|(k, _)| k == "lottery_id" || k == "dlc_lottery_id")
            .and_then(|(_, v)| v.parse::<u64>().ok());
        if let (Some(a), Some(l)) = (act, lottery) {
            return Some((a, l));
        }
        // 只拿到 act_id 时留给调用方补 lottery_id。
        if let Some(a) = act {
            return Some((a, 0));
        }
    }
    let trimmed = input.trim();
    for sep in [':', '/', ',', ' ', '-'] {
        if let Some((a, l)) = trimmed.split_once(sep) {
            if let (Ok(a), Ok(l)) = (a.trim().parse::<u64>(), l.trim().parse::<u64>()) {
                return Some((a, l));
            }
        }
    }
    None
}

/// 解码本地二维码图片，返回其中的文本（第一张可解码的二维码）。
/// 解码本地二维码图片，返回其中的文本（通常是收藏集分享链接）。
/// 供 `qr-decode` 内部命令调用，GUI 选图后先解出链接再发起解析。
pub fn decode_qr(path: &Path) -> Result<String> {
    let img = image::open(path)
        .map_err(|e| anyhow!(trf("读取二维码图片失败：{e}", &[("e", (e).to_string())])))?
        .to_luma8();
    let mut prepared = rqrr::PreparedImage::prepare(img);
    let grids = prepared.detect_grids();
    for grid in grids {
        if let Ok((_, text)) = grid.decode() {
            if !text.trim().is_empty() {
                return Ok(text.trim().to_string());
            }
        }
    }
    Err(anyhow!(trf("图片中没有识别到二维码：{}", &[("__0", (path.display()).to_string())])))
}

/// 解析分享链接：b23.tv 短链跟随跳转，最终 URL 上通常带 act_id/lottery_id。
async fn ids_from_url(input: &str) -> Result<(u64, u64)> {
    let http = client()?;
    let resp = http.get(input).headers(header_map()).send().await.map_err(map_reqwest_error)?;
    let final_url = resp.url().clone();
    if let Some(ids) = ids_from_text(final_url.as_str()) {
        return Ok(ids);
    }
    // 有些短链跳到中间页，从响应文本里再找一次。
    let text = resp.text().await.map_err(map_reqwest_error)?;
    if let Some(ids) = ids_from_text(&text) {
        return Ok(ids);
    }
    Err(anyhow!(trf("分享链接中没有找到 act_id：{final_url}", &[("final_url", (final_url).to_string())])))
}

/// 只拿到 act_id 时：先试 act_id+1（B站收藏集绝大多数如此），再用活动列表兜底。
async fn resolve_lottery_id(act_id: u64) -> Result<u64> {
    let http = client()?;
    let try_detail = |lottery_id: u64| {
        let http = http.clone();
        async move {
            let url = format!("{DETAIL_API}?act_id={act_id}&lottery_id={lottery_id}");
            let json = http.get(&url).headers(header_map()).send().await
                .map_err(map_reqwest_error)?
                .json::<Value>().await.map_err(map_reqwest_error)?;
            Ok::<_, anyhow::Error>(as_str(json.get("data").and_then(|d| d.get("name"))).to_string())
        }
    };
    if !try_detail(act_id + 1).await.unwrap_or_default().is_empty() {
        return Ok(act_id + 1);
    }
    for site in (0..200).step_by(20) {
        let url = format!("{ACT_LIST_API}?scene=1&site={site}");
        let json = match http.get(&url).headers(header_map()).send().await {
            Ok(r) => r.json::<Value>().await.unwrap_or(Value::Null),
            // 兜底枚举允许跳过失败的站点；真正的网络超时由详情接口报出。
            Err(e) if e.is_timeout() => return Err(map_reqwest_error(e)),
            Err(_) => break,
        };
        let list = json.get("data").and_then(|d| d.get("list")).and_then(Value::as_array);
        let Some(list) = list else { break };
        if list.is_empty() {
            break;
        }
        for item in list {
            if item.get("act_id").and_then(Value::as_u64) == Some(act_id) {
                if let Some(id) = item.get("lottery_id").and_then(Value::as_u64) {
                    return Ok(id);
                }
            }
        }
    }
    Err(anyhow!(trf("无法根据 act_id={act_id} 找到 lottery_id，请在链接里提供完整参数", &[("act_id", (act_id).to_string())])))
}

/// 支持 URL、二维码图片、`act_id:lottery_id` 三种输入。
pub async fn resolve_ids(input: &str) -> Result<(u64, u64)> {
    let input = input.trim();
    if input.is_empty() {
        return Err(anyhow!(tr("请输入收藏集分享链接、二维码图片或 act_id:lottery_id")));
    }
    let path = PathBuf::from(input);
    if path.is_file() {
        // 解码后是普通链接/ID，不再走二维码分支，避免 async 递归。
        let text = decode_qr(&path)?;
        return resolve_text(&text).await;
    }
    resolve_text(input).await
}

async fn resolve_text(input: &str) -> Result<(u64, u64)> {
    let input = input.trim();
    if let Some(ids) = ids_from_text(input) {
        if ids.1 > 0 {
            return Ok(ids);
        }
        return Ok((ids.0, resolve_lottery_id(ids.0).await?));
    }
    if input.starts_with("http://") || input.starts_with("https://") {
        let ids = ids_from_url(input).await?;
        if ids.1 > 0 {
            return Ok(ids);
        }
        return Ok((ids.0, resolve_lottery_id(ids.0).await?));
    }
    Err(anyhow!(trf("无法识别收藏集输入：{input}", &[("input", (input).to_string())])))
}

fn push_asset(
    assets: &mut Vec<CollectionAsset>,
    seen: &mut std::collections::HashSet<String>,
    id: String,
    name: &str,
    kind: AssetKind,
    url: &str,
    pic: &str,
    duration: u64,
) {
    if url.is_empty() || !seen.insert(format!("{}:{}", kind.as_str(), url)) {
        return;
    }
    let name = if name.trim().is_empty() { "unnamed" } else { name.trim() };
    assets.push(CollectionAsset {
        id,
        name: name.to_string(),
        kind,
        url: url.to_string(),
        pic: pic.to_string(),
        duration,
    });
}

/// 读取收藏集详情，兼容新旧三种返回结构。
pub async fn fetch_info(act_id: u64, lottery_id: u64) -> Result<CollectionInfo> {
    let http = client()?;
    let url = format!("{DETAIL_API}?act_id={act_id}&lottery_id={lottery_id}&f_source=plat&from=picture&web_location=333.40208");
    let json = http.get(&url).headers(header_map()).send().await
        .map_err(map_reqwest_error)?
        .json::<Value>().await.map_err(map_reqwest_error)?;
    if json.get("code").and_then(Value::as_i64).unwrap_or(-1) != 0 {
        return Err(anyhow!(trf("收藏集接口返回错误：{}", &[("__0", (as_str(json.get("message"))).to_string())])));
    }
    let data = json.get("data").ok_or_else(|| anyhow!(tr("收藏集详情为空")))?;
    let name = as_str(data.get("name"));
    if name.is_empty() {
        return Err(anyhow!(trf("收藏集不存在或已下架（act_id={act_id}, lottery_id={lottery_id}）", &[("act_id", (act_id).to_string()), ("lottery_id", (lottery_id).to_string())])));
    }

    let mut assets = Vec::new();
    let mut seen = std::collections::HashSet::new();

    // 旧版 item_list：card_info 里是 video_list / video_list_download / card_img。
    if let Some(list) = data.get("item_list").and_then(Value::as_array) {
        for (i, item) in list.iter().enumerate() {
            let card = item.get("card_info").unwrap_or(item);
            let card_name = as_str(card.get("card_name"));
            let pic = as_str(card.get("card_img")).to_string();
            push_asset(&mut assets, &mut seen, format!("item-{i}"), card_name, AssetKind::Image, &pic, &pic, 0);
            let video = first_url(card.get("video_list"));
            if !video.is_empty() {
                push_asset(&mut assets, &mut seen, format!("item-{i}-v"), card_name, AssetKind::Video, &video, &pic, 0);
            }
            let watermark = first_url(card.get("video_list_download"));
            if !watermark.is_empty() {
                push_asset(&mut assets, &mut seen, format!("item-{i}-w"), card_name, AssetKind::Watermark, &watermark, &pic, 0);
            }
        }
    }

    // 新版 collect_list（数组或数字键对象）：card_item.card_type_info。
    for (i, entry) in collect_entries(data.get("collect_list")).into_iter().enumerate() {
        let card = entry
            .get("card_item")
            .and_then(|v| v.get("card_type_info"))
            .or_else(|| entry.get("card_info"))
            .unwrap_or(&entry);
        let card_name = if as_str(card.get("name")).is_empty() {
            as_str(entry.get("redeem_item_name"))
        } else {
            as_str(card.get("name"))
        };
        let pic = if as_str(card.get("overview_image")).is_empty() {
            as_str(entry.get("redeem_item_image")).to_string()
        } else {
            as_str(card.get("overview_image")).to_string()
        };
        let animation = card.get("content").and_then(|v| v.get("animation"));
        let duration = animation
            .and_then(|v| v.get("duration"))
            .and_then(Value::as_u64)
            .unwrap_or(0);
        let video = animation
            .map(|v| first_url(v.get("animation_video_urls")))
            .unwrap_or_default();
        let watermark = card
            .get("watermark_animations")
            .and_then(Value::as_array)
            .and_then(|list| list.first())
            .and_then(|w| w.get("watermark_animation"))
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_string();
        push_asset(&mut assets, &mut seen, format!("collect-{i}-i"), card_name, AssetKind::Image, &pic, &pic, duration);
        push_asset(&mut assets, &mut seen, format!("collect-{i}-v"), card_name, AssetKind::Video, &video, &pic, duration);
        push_asset(&mut assets, &mut seen, format!("collect-{i}-w"), card_name, AssetKind::Watermark, &watermark, &pic, duration);
    }

    // card_list：卡面图兜底（新版接口里视频仍从 collect_list 取）。
    if let Some(list) = data.get("card_list").and_then(Value::as_array) {
        for (i, card) in list.iter().enumerate() {
            let pic = as_str(card.get("card_img")).to_string();
            push_asset(&mut assets, &mut seen, format!("card-{i}"), as_str(card.get("card_name")), AssetKind::Image, &pic, &pic, 0);
        }
    }

    let cover = assets
        .iter()
        .find(|a| !a.pic.is_empty())
        .map(|a| a.pic.clone())
        .unwrap_or_default();

    Ok(CollectionInfo {
        kind: "collection".into(),
        source: "collection".into(),
        act_id,
        lottery_id,
        name: name.to_string(),
        cover,
        assets,
    })
}

/// 解析输入并读取详情，供 `info --kind collection` / GUI 预览复用。
pub async fn inspect(input: &str) -> Result<CollectionInfo> {
    let (act_id, lottery_id) = resolve_ids(input).await?;
    fetch_info(act_id, lottery_id).await
}

/// `--assets` 解析：all / image / video / watermark，支持逗号分隔。
fn parse_assets_filter(filter: &str) -> Vec<AssetKind> {
    let mut out = Vec::new();
    let mut add = |kind: AssetKind| {
        if !out.contains(&kind) {
            out.push(kind);
        }
    };
    for token in filter.split([',', '+', '|']) {
        match token.trim().to_ascii_lowercase().as_str() {
            "all" | "*" => {
                add(AssetKind::Image);
                add(AssetKind::Video);
                add(AssetKind::Watermark);
            }
            "image" | "img" | "图片" => add(AssetKind::Image),
            "video" | "视频" => add(AssetKind::Video),
            "watermark" | "wm" | "水印" => add(AssetKind::Watermark),
            _ => {}
        }
    }
    if out.is_empty() {
        out.push(AssetKind::Image);
        out.push(AssetKind::Video);
    }
    out
}

async fn download_one(
    client: &reqwest::Client,
    reporter: &Reporter,
    bvid: &str,
    page: u32,
    file_label: &str,
    url: &str,
    dest: &Path,
    force: bool,
) -> Result<&'static str> {
    if dest.is_file() && !force {
        let len = client
            .head(url)
            .headers(header_map())
            .send()
            .await
            .ok()
            .and_then(|r| r.content_length());
        if len.is_some() && len == std::fs::metadata(dest).ok().map(|m| m.len()) {
            return Ok("skipped");
        }
    }
    if let Some(parent) = dest.parent() {
        tokio::fs::create_dir_all(parent).await?;
    }
    let tmp = dest.with_extension(format!("{}.part", dest.extension().and_then(|s| s.to_str()).unwrap_or("bin")));
    // 通知 GUI：该文件已开始处理（连接 CDN），尚未有字节进度。
    reporter.progress_item(&DownloadProgressEvent {
        bvid: bvid.to_string(),
        page,
        file: file_label.to_string(),
        percent: 0,
        stage: "connect".into(),
    });
    let resp = client.get(url).headers(header_map()).send().await?;
    if !resp.status().is_success() {
        return Err(anyhow!("HTTP {}", resp.status()));
    }
    let total = resp.content_length().unwrap_or(0);
    let mut file = tokio::fs::File::create(&tmp).await?;
    let mut stream = resp.bytes_stream();
    let mut written = 0u64;
    let mut last_pct = 0u32;
    use tokio::io::AsyncWriteExt;
    while let Some(chunk) = stream.next().await {
        let chunk = chunk?;
        file.write_all(&chunk).await?;
        written += chunk.len() as u64;
        let pct = if total > 0 {
            ((written as f64 / total as f64) * 100.0).round().min(100.0) as u32
        } else {
            0
        };
        if pct.saturating_sub(last_pct) >= 5 || pct == 100 {
            last_pct = pct;
            reporter.progress_item(&DownloadProgressEvent {
                bvid: bvid.to_string(),
                page,
                file: file_label.to_string(),
                percent: pct,
                stage: "merge".into(),
            });
        }
    }
    file.flush().await?;
    drop(file);
    tokio::fs::rename(&tmp, dest).await?;
    Ok("done")
}

/// 下载收藏集资产，输出与视频下载一致的 plan / progress-item / item / done 事件。
pub async fn download(
    info: &CollectionInfo,
    assets_filter: &str,
    limit: Option<usize>,
    cfg: &Config,
    reporter: &Reporter,
    root: &Path,
    force: bool,
    dry_run: bool,
) -> Result<DownloadOutcome> {
    let kinds = parse_assets_filter(assets_filter);
    let mut selected: Vec<(usize, &CollectionAsset)> = info
        .assets
        .iter()
        .enumerate()
        .filter(|(_, a)| kinds.contains(&a.kind))
        .collect();
    selected.sort_by(|a, b| {
        a.1.kind
            .as_str()
            .cmp(b.1.kind.as_str())
            .then_with(|| a.0.cmp(&b.0))
    });
    if let Some(n) = limit {
        selected.truncate(n);
    }
    if selected.is_empty() {
        return Err(anyhow!(trf("收藏集「{}」没有可下载的资产", &[("__0", (info.name).to_string())])));
    }

    let activity_dir = safe_name(&info.name);
    let mut plan = Vec::new();
    let mut jobs = Vec::new();
    for (index, (_, asset_ref)) in selected.iter().enumerate() {
        let asset = *asset_ref;
        let file = format!("{}.{}", safe_name(&asset.name), asset.kind.ext());
        // 用平台原生分隔符：Windows 资源管理器 /select 对正斜杠混合路径处理不可靠。
        let rel_path = PathBuf::from(&activity_dir)
            .join(asset.kind.dir())
            .join(&file)
            .to_string_lossy()
            .into_owned();
        let bvid = format!("DLC{}-{:04}", info.act_id, index + 1);
        plan.push(DownloadPlanItem {
            bvid: bvid.clone(),
            page: 1,
            title: asset.name.clone(),
            video_title: asset.name.clone(),
            part: String::new(),
            pic: if asset.pic.is_empty() { info.cover.clone() } else { asset.pic.clone() },
            file: file.clone(),
            rel_path: rel_path.clone(),
            owner: tr("装扮收藏集").into(),
            source: "collection".into(),
            collection_name: info.name.clone(),
            collection_kind: "collection".into(),
            index: index + 1,
        });
        jobs.push((bvid, index as u32 + 1, file, rel_path, asset.clone()));
    }
    reporter.plan(&plan);
    if dry_run {
        return Ok(DownloadOutcome {
            total: jobs.len(), ok: 0, skipped: 0, failed: 0,
            dir: root.to_string_lossy().into_owned(), files: Vec::new(),
        });
    }

    let http = client()?;
    let limit = cfg.concurrency.max(1) as usize;
    let reporter = Arc::new(reporter.clone());
    let root = root.to_path_buf();
    let results = stream::iter(jobs)
        .map(|(bvid, page, file, rel_path, asset)| {
            let http = http.clone();
            let reporter = reporter.clone();
            let root = root.clone();
            async move {
                let dest = root.join(&rel_path);
                let result = download_one(&http, &reporter, &bvid, page, &file, &asset.url, &dest, force).await;
                let status = match result {
                    Ok(s) => s,
                    Err(e) => {
                        reporter.error(trf("{} 下载失败：{e}", &[("e", (e).to_string()), ("__0", (asset.name).to_string())]));
                        "failed"
                    }
                };
                reporter.item(&DownloadItemEvent {
                    bvid, page, file: file.clone(), status: status.to_string(),
                });
                (status, file, rel_path)
            }
        })
        .buffer_unordered(limit)
        .collect::<Vec<_>>()
        .await;

    let mut outcome = DownloadOutcome {
        total: results.len(), ok: 0, skipped: 0, failed: 0,
        dir: root.to_string_lossy().into_owned(), files: Vec::new(),
    };
    for (status, file, rel_path) in results {
        match status {
            "done" => { outcome.ok += 1; outcome.files.push(rel_path); }
            "skipped" => { outcome.skipped += 1; outcome.files.push(rel_path); }
            _ => outcome.failed += 1,
        }
        let _ = file;
    }
    outcome.files.sort_by(|a, b| {
        match (a.rsplit_once('/'), b.rsplit_once('/')) {
            (Some((ad, af)), Some((bd, bf))) => ad.cmp(bd).then_with(|| af.cmp(bf)),
            _ => a.cmp(b),
        }
    });
    Ok(outcome)
}
