use crate::i18n::tr;
use crate::api::BiliApi;
use crate::reporter::Reporter;
use crate::resolver::{detect_kind, resolve_bvid, resolve_with_reporter, user_profile};
use crate::types::{InspectItem, InspectItemDetail, InspectList, InspectVideo, PageInspection};
use anyhow::{anyhow, Result};
use futures::stream::{self, StreamExt};
use serde_json::Value;

pub fn cover_display(pic: &str) -> String {
    if pic.is_empty() {
        return tr("(无封面)").into();
    }
    let name = pic.rsplit('/').next().unwrap_or("cover").split('?').next().unwrap_or("cover");
    let mut h = 0u32;
    for b in pic.bytes() {
        h = h.wrapping_mul(31).wrapping_add(b as u32);
    }
    format!("{name} #{:08x}", h & 0xffff_ffff)
}

async fn map_limit<T, F, R>(items: Vec<T>, limit: usize, f: F) -> Vec<R>
where
    T: Send + 'static,
    F: Fn(T) -> futures::future::BoxFuture<'static, R> + Send + Sync + 'static,
    R: Send + 'static,
{
    stream::iter(items)
        .map(|item| f(item))
        .buffer_unordered(limit)
        .collect()
        .await
}

fn empty_page(page: &crate::api::VideoPage) -> PageInspection {
    PageInspection {
        page: page.page,
        cid: page.cid,
        part: page.part.clone(),
        duration: page.duration,
        qualities: vec![],
        codecs: vec![],
        size_mb: 0,
        width: None,
        height: None,
        frame_rate: None,
    }
}

pub async fn inspect(input: &str, api: &BiliApi, max_pages: Option<usize>, kind: Option<&str>) -> Result<Value> {
    inspect_with_reporter(input, api, max_pages, kind, None).await
}

pub async fn inspect_with_reporter(
    input: &str,
    api: &BiliApi,
    max_pages: Option<usize>,
    kind: Option<&str>,
    reporter: Option<&Reporter>,
) -> Result<Value> {
    let kind = kind.map(str::to_string).unwrap_or_else(|| detect_kind(input).to_string());
    if kind == "video" {
        let bvid = resolve_bvid(api, input).await?;
        let info = api.video_info(&bvid).await?;
        let total_pages = info.pages.len().max(1);
        if let Some(r) = reporter {
            r.progress(0, total_pages, Some(&tr("正在探测分 P")));
        }
        let bvid2 = bvid.clone();
        let api2 = api.clone();
        let reporter2 = reporter.cloned();
        let pages = map_limit(info.pages.clone(), 4, move |p| {
            let api = api2.clone();
            let bvid = bvid2.clone();
            let reporter = reporter2.clone();
            Box::pin(async move {
                let result = api.inspect_page(&bvid, &p).await.unwrap_or_else(|_| empty_page(&p));
                if let Some(r) = reporter {
                    r.progress(p.page as usize, total_pages, Some(&tr("正在探测分 P")));
                }
                result
            })
        })
        .await;
        let result = InspectVideo {
            kind: "video".into(),
            bvid: info.bvid,
            title: info.title,
            owner: info.owner,
            owner_mid: info.owner_mid,
            pic: info.pic,
            pages,
        };
        return Ok(serde_json::to_value(result)?);
    }
    if matches!(kind.as_str(), "user" | "season" | "series") {
        let refs = resolve_with_reporter(api, input, max_pages, &kind, reporter).await?;
        if refs.is_empty() {
            return Err(anyhow!(tr("没找到")));
        }
        let items: Vec<InspectItem> = refs
            .iter()
            .enumerate()
            .map(|(i, r)| InspectItem {
                bvid: r.bvid.clone(),
                title: r.title.clone().unwrap_or_else(|| r.bvid.clone()),
                owner: r.owner.clone().unwrap_or_default(),
                index: r.index.unwrap_or(i + 1),
                pic: r.pic.clone().unwrap_or_default(),
                duration: r.duration.unwrap_or(0),
                size_mb: 0,
                pages: vec![],
                collection: r.collection.clone(),
            })
            .collect();
        let owner_mid = refs[0].owner_mid.unwrap_or(0);
        let (face, profile_name) = if owner_mid > 0 {
            user_profile(api, owner_mid).await
        } else {
            (String::new(), String::new())
        };
        let mut cover = if kind == "user" { String::new() } else { items[0].pic.clone() };
        let mut list_name = refs[0]
            .collection
            .as_ref()
            .map(|c| c.name.clone())
            .unwrap_or_else(|| match kind.as_str() {
                "user" => tr("用户投稿").into(),
                "season" => tr("合集").into(),
                _ => tr("系列").into(),
            });
        let mut list_owner = items[0].owner.clone();
        if !profile_name.is_empty() {
            list_owner = profile_name.clone();
            if kind == "user" {
                cover = face;
                list_name = profile_name;
            }
        }
        let result = InspectList {
            kind: "list".into(),
            source: kind,
            name: list_name,
            cover,
            owner_mid,
            owner: list_owner,
            items,
        };
        return Ok(serde_json::to_value(result)?);
    }
    Err(anyhow!(tr("没找到")))
}

pub async fn inspect_items(api: &BiliApi, bvids: Vec<String>) -> Vec<InspectItemDetail> {
    let api = api.clone();
    map_limit(bvids, 4, move |bvid| {
        let api = api.clone();
        Box::pin(async move {
            let info = match api.video_info(&bvid).await {
                Ok(i) => i,
                Err(_) => {
                    return InspectItemDetail {
                        bvid,
                        pic: String::new(),
                        duration: 0,
                        size_mb: 0,
                        pages: vec![],
                    }
                }
            };
            let mut pages: Vec<PageInspection> = info.pages.iter().map(empty_page).collect();
            let total_duration: u64 = pages.iter().map(|p| p.duration).sum();
            let mut size_mb = 0i64;
            if let Some(first) = info.pages.first() {
                if let Ok(detail) = api.inspect_page(&bvid, first).await {
                    let per_sec = if first.duration > 0 { detail.size_mb as f64 / first.duration as f64 } else { 0.0 };
                    size_mb = (per_sec * total_duration as f64).round() as i64;
                    if size_mb == 0 { size_mb = detail.size_mb; }
                    for p in &mut pages {
                        p.size_mb = (per_sec * p.duration as f64).round() as i64;
                        p.qualities = detail.qualities.clone();
                        p.codecs = detail.codecs.clone();
                        p.width = detail.width;
                        p.height = detail.height;
                        p.frame_rate = detail.frame_rate.clone();
                    }
                }
            }
            InspectItemDetail {
                bvid,
                pic: info.pic,
                duration: total_duration,
                size_mb,
                pages,
            }
        })
    })
    .await
}
