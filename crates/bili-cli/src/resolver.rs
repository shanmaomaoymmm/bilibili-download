use crate::i18n::{tr, trf};
use crate::api::{fetch_user_profile, parse_duration, BiliApi};
use crate::http::{header_pairs_owned, Http};
use crate::reporter::Reporter;
use crate::types::{CollectionMeta, VideoRef};
use crate::wbi::WbiParams;
use anyhow::{anyhow, Result};
use regex::Regex;
use serde_json::Value;

pub fn extract_bvid(input: &str) -> Option<String> {
    let re = Regex::new(r"(?i)BV[0-9A-Za-z]{10}").unwrap();
    re.find(input).map(|m| m.as_str().to_string())
}

/// 从输入里取 av 号（av170001 / aid=170001 / /video/av170001）。
pub fn extract_aid(input: &str) -> Option<u64> {
    let re = Regex::new(r"(?i)(?:^|[/=?&]|\b)av(\d+)|(?:^|[?&])aid=(\d+)").unwrap();
    re.captures(input).and_then(|c| {
        c.get(1)
            .or_else(|| c.get(2))
            .and_then(|m| m.as_str().parse().ok())
    })
}

/// 把视频输入解析成 BV 号：直接 BV / b23.tv 等短链跟随跳转 / av 号换 BV。
/// 下载阶段统一传解析后的 BV 号，避免短链过期后再次下载失效。
pub async fn resolve_bvid(api: &BiliApi, input: &str) -> Result<String> {
    let s = input.trim();
    if let Some(bvid) = extract_bvid(s) {
        return Ok(bvid);
    }
    // av 号（av170001 / aid=170001 / /video/av170001）用详情接口换成 BV。
    if let Some(aid) = extract_aid(s) {
        return api.bvid_from_aid(aid).await;
    }
    if s.starts_with("http://") || s.starts_with("https://") {
        let final_url = api.http.final_url(s).await?;
        if let Some(bvid) = extract_bvid(&final_url) {
            return Ok(bvid);
        }
        if let Some(aid) = extract_aid(&final_url) {
            return api.bvid_from_aid(aid).await;
        }
    }
    Err(anyhow!(tr("没找到")))
}

fn extract_num(input: &str, pattern: &str) -> Option<u64> {
    let re = Regex::new(pattern).ok()?;
    re.captures(input).and_then(|c| c.get(1)).and_then(|m| m.as_str().parse().ok())
}

/// 短链先跟随到最终地址再提 ID：b23.tv 分享的 UP 主/合集/系列链接同样常见。
/// 网络失败时退回原输入，保持离线时的既有行为。
async fn normalized_input(api: &BiliApi, input: &str) -> String {
    let s = input.trim();
    if s.starts_with("http://") || s.starts_with("https://") {
        if let Ok(url) = api.http.final_url(s).await {
            return url;
        }
    }
    s.to_string()
}

fn space_mid(input: &str) -> Option<u64> {
    let s = input.trim();
    extract_num(s, r"(?i)space\.bilibili\.com/(\d+)")
        // 移动端分享链接：https://m.bilibili.com/space/123456
        .or_else(|| extract_num(s, r"(?i)m\.bilibili\.com/space/(\d+)"))
}

fn user_id(input: &str) -> Option<u64> {
    let s = input.trim();
    if s.to_lowercase().contains("/lists/") {
        return None;
    }
    space_mid(s).or_else(|| if s.chars().all(|c| c.is_ascii_digit()) { s.parse().ok() } else { None })
}

fn list_id(input: &str) -> Option<u64> {
    let s = input.trim();
    extract_num(s, r"(?i)/lists/(\d+)")
        .or_else(|| if s.chars().all(|c| c.is_ascii_digit()) { s.parse().ok() } else { None })
}

pub fn detect_kind(input: &str) -> &'static str {
    let s = input.trim();
    if extract_bvid(s).is_some() {
        return "video";
    }
    let lower = s.to_lowercase();
    // 短链本身看不出类型，交给 resolve_bvid 跟随跳转；默认按视频解释。
    // 收藏集短链需显式 --kind collection（GUI 第五个选项卡即如此）。
    if lower.contains("b23.tv") || lower.contains("bili2233.cn") {
        return "video";
    }
    if extract_aid(s).is_some() {
        return "video";
    }
    if lower.contains("/lists/") {
        return if lower.contains("type=series") { "series" } else { "season" };
    }
    if lower.contains("type=season") {
        return "season";
    }
    if lower.contains("type=series") {
        return "series";
    }
    if lower.contains("space.bilibili.com/")
        || lower.contains("m.bilibili.com/space/")
        || s.chars().all(|c| c.is_ascii_digit())
    {
        return "user";
    }
    "unknown"
}

fn wbi_base() -> WbiParams {
    [
        ("ps", "40"),
        ("tid", "0"),
        ("special_type", ""),
        ("order", "pubdate"),
        ("index", "0"),
        ("keyword", ""),
        ("order_avoided", "true"),
        ("platform", "web"),
        ("web_location", "333.1387"),
        ("x-bili-locale-json", "{\"c_locale\":{\"language\":\"zh\",\"script\":\"Hans\"},\"always_translate\":false}"),
        ("x-bili-device-req-json", "{\"platform\":\"web\",\"device\":\"pc\",\"spmid\":\"333.1387\",\"mobi_app\":\"web_cn\"}"),
        ("dm_img_list", "[]"),
        ("dm_img_str", "V2ViR0wgMS4wIChPcGVuR0wgRVMgMi4wIENocm9taXVtKQ"),
        ("dm_cover_img_str", "QU5HTEUgKEludGVsLCBJbnRlbChSKSBBcmMoVE0pIEE3NzAgR3JhcGhpY3MgKDB4MDAwMDU2QTApIERpcmVjdDNEMTEgdnNfNV8wIHBzXzVfMCwgRDNEMTEpR29vZ2xlIEluYy4gKEludGVsKQ"),
        ("dm_img_inter", "{\"ds\":[],\"wh\":[4748,4526,46],\"of\":[153,306,153]}"),
    ]
    .into_iter()
    .map(|(k, v)| (k.to_string(), v.to_string()))
    .collect()
}

pub async fn resolve(api: &BiliApi, input: &str, max_pages: Option<usize>, kind: &str) -> Result<Vec<VideoRef>> {
    resolve_with_reporter(api, input, max_pages, kind, None).await
}

pub async fn resolve_with_reporter(
    api: &BiliApi,
    input: &str,
    max_pages: Option<usize>,
    kind: &str,
    reporter: Option<&Reporter>,
) -> Result<Vec<VideoRef>> {
    match kind {
        "video" => {
            let bvid = resolve_bvid(api, input).await?;
            let mut r = VideoRef {
                bvid,
                source: Some("video".into()),
                ..Default::default()
            };
            if let Some(c) = Regex::new(r"[?&]p=(\d+)").unwrap().captures(input) {
                r.page = c.get(1).and_then(|m| m.as_str().parse().ok());
            }
            Ok(vec![r])
        }
        "user" => resolve_user(api, input, max_pages, reporter).await,
        "season" => resolve_season(api, input, reporter).await,
        "series" => resolve_series(api, input, reporter).await,
        _ => Err(anyhow!(tr("没找到"))),
    }
}

async fn resolve_user(
    api: &BiliApi,
    input: &str,
    max_pages: Option<usize>,
    reporter: Option<&Reporter>,
) -> Result<Vec<VideoRef>> {
    let input = normalized_input(api, input).await;
    let mid = user_id(&input).ok_or_else(|| anyhow!(tr("没找到")))?;
    let refs_url = format!("https://space.bilibili.com/{mid}/upload/video");
    let mut out = Vec::new();
    let mut owner = String::new();
    let limit = max_pages.unwrap_or(usize::MAX);
    for pn in 1..=limit {
        let mut params = wbi_base();
        params.insert("mid".into(), mid.to_string());
        params.insert("pn".into(), pn.to_string());
        let data = api.signed_get("https://api.bilibili.com/x/space/wbi/arc/search", params, Some(&refs_url)).await?;
        let vlist = data.get("list").and_then(|l| l.get("vlist")).and_then(Value::as_array).cloned().unwrap_or_default();
        for v in &vlist {
            let name = v.get("author").and_then(Value::as_str).unwrap_or("").to_string();
            if owner.is_empty() && !name.is_empty() {
                owner = name.clone();
            }
            out.push(VideoRef {
                bvid: v.get("bvid").and_then(Value::as_str).unwrap_or("").to_string(),
                aid: v.get("aid").and_then(Value::as_u64),
                title: v.get("title").and_then(Value::as_str).map(String::from),
                owner: Some(name),
                owner_mid: Some(mid),
                pic: v.get("pic").and_then(Value::as_str).map(String::from),
                duration: Some(parse_duration(v.get("length"))),
                source: Some("user".into()),
                ..Default::default()
            });
        }
        let count = data.get("page").and_then(|p| p.get("count")).and_then(Value::as_u64).unwrap_or(0);
        let ps = data.get("page").and_then(|p| p.get("ps")).and_then(Value::as_u64).unwrap_or(40) as usize;
        let total_pages = if ps > 0 { count.div_ceil(ps as u64) as usize } else { pn };
        if let Some(r) = reporter {
            let label = trf("正在解析第 {current}/{total} 页", &[
                ("current", pn.to_string()), ("total", total_pages.to_string()),
            ]);
            r.progress(pn, total_pages.max(pn), Some(&label));
        }
        if vlist.is_empty() || pn * ps >= count as usize {
            break;
        }
    }
    let collection = CollectionMeta {
        kind: "user".into(),
        name: if owner.is_empty() { mid.to_string() } else { owner },
        id: mid,
    };
    for (i, r) in out.iter_mut().enumerate() {
        r.collection = Some(collection.clone());
        r.index = Some(i + 1);
    }
    Ok(out)
}

async fn resolve_season(api: &BiliApi, input: &str, reporter: Option<&Reporter>) -> Result<Vec<VideoRef>> {
    let input = normalized_input(api, input).await;
    let season_id = list_id(&input).ok_or_else(|| anyhow!(tr("没找到")))?;
    let mut owner_mid = space_mid(&input).unwrap_or(0);
    let mut name = String::new();
    let mut out = Vec::new();
    let mut page = 1u64;
    loop {
        let url = format!(
            "https://api.bilibili.com/x/polymer/web-space/seasons_archives_list?season_id={season_id}&page_num={page}&page_size=30"
        );
        let headers = vec![("Referer".to_string(), format!("https://space.bilibili.com/{}", if owner_mid > 0 { owner_mid } else { season_id }))];
        let r = api.http.get_json(&url, &header_pairs_owned(&headers)).await?;
        let code = r.get("code").and_then(Value::as_i64).unwrap_or(0);
        if code == -404 || r.get("data").is_none() {
            return Err(anyhow!(tr("没找到")));
        }
        if code != 0 {
            return Err(anyhow!(trf("合集解析失败: {code}", &[("code", (code).to_string())])));
        }
        let d = &r["data"];
        owner_mid = d.get("meta").and_then(|m| m.get("mid")).and_then(Value::as_u64).unwrap_or(owner_mid);
        if name.is_empty() {
            name = d.get("meta").and_then(|m| m.get("name")).or_else(|| d.get("meta").and_then(|m| m.get("title"))).and_then(Value::as_str).unwrap_or("").to_string();
        }
        let archives = d.get("archives").and_then(Value::as_array).cloned().unwrap_or_default();
        if page == 1 && archives.is_empty() {
            return Err(anyhow!(tr("没找到")));
        }
        for a in &archives {
            out.push(VideoRef {
                bvid: a.get("bvid").and_then(Value::as_str).unwrap_or("").to_string(),
                aid: a.get("aid").and_then(Value::as_u64),
                title: a.get("title").and_then(Value::as_str).map(String::from),
                owner: a.get("owner").and_then(|o| o.get("name")).and_then(Value::as_str).map(String::from),
                owner_mid: Some(a.get("owner").and_then(|o| o.get("mid")).and_then(Value::as_u64).unwrap_or(owner_mid)),
                pic: a.get("pic").and_then(Value::as_str).map(String::from),
                duration: Some(parse_duration(a.get("duration"))),
                source: Some("season".into()),
                ..Default::default()
            });
        }
        let pg = d.get("page").cloned().unwrap_or(Value::Null);
        let total_pages = pg.get("total_page").and_then(Value::as_u64)
            .or_else(|| {
                let total = pg.get("total").and_then(Value::as_u64)?;
                let size = pg.get("page_size").and_then(Value::as_u64)?;
                Some(total.div_ceil(size))
            })
            .unwrap_or(1);
        if let Some(r) = reporter {
            let label = trf("正在解析第 {current}/{total} 页", &[
                ("current", page.to_string()), ("total", total_pages.to_string()),
            ]);
            r.progress(page as usize, total_pages.max(1) as usize, Some(&label));
        }
        if archives.is_empty() || page >= total_pages {
            break;
        }
        page += 1;
    }
    let col = CollectionMeta { kind: "season".into(), name: if name.is_empty() { season_id.to_string() } else { name }, id: season_id };
    for (i, r) in out.iter_mut().enumerate() {
        r.collection = Some(col.clone());
        r.index = Some(i + 1);
    }
    Ok(out)
}

async fn resolve_series(api: &BiliApi, input: &str, reporter: Option<&Reporter>) -> Result<Vec<VideoRef>> {
    let input = normalized_input(api, input).await;
    let series_id = list_id(&input).ok_or_else(|| anyhow!(tr("没找到")))?;
    let http = Http::new()?;
    let meta_headers = vec![("Referer".to_string(), "https://www.bilibili.com/".to_string())];
    let meta_res = http.get_json(&format!("https://api.bilibili.com/x/series/series?series_id={series_id}"), &header_pairs_owned(&meta_headers)).await?;
    if meta_res.get("code").and_then(Value::as_i64) != Some(0) {
        return Err(anyhow!(tr("没找到")));
    }
    let real_mid = space_mid(&input)
        .or_else(|| meta_res.get("data").and_then(|d| d.get("meta")).and_then(|m| m.get("mid")).and_then(Value::as_u64))
        .ok_or_else(|| anyhow!(tr("没找到")))?;
    let name = meta_res.get("data").and_then(|d| d.get("meta")).and_then(|m| m.get("name")).and_then(Value::as_str).unwrap_or("").to_string();
    let mut out = Vec::new();
    let mut pn = 1u64;
    loop {
        let url = format!("https://api.bilibili.com/x/series/archives?mid={real_mid}&series_id={series_id}&pn={pn}&ps=30");
        let headers = vec![("Referer".to_string(), format!("https://space.bilibili.com/{real_mid}"))];
        let r = api.http.get_json(&url, &header_pairs_owned(&headers)).await?;
        let code = r.get("code").and_then(Value::as_i64).unwrap_or(0);
        if matches!(code, -400 | -404) || r.get("data").is_none() {
            return Err(anyhow!(tr("没找到")));
        }
        if code != 0 {
            return Err(anyhow!(trf("系列解析失败: {code}", &[("code", (code).to_string())])));
        }
        let archives = r.get("data").and_then(|d| d.get("archives")).and_then(Value::as_array).cloned().unwrap_or_default();
        if pn == 1 && archives.is_empty() {
            return Err(anyhow!(tr("没找到")));
        }
        for a in &archives {
            out.push(VideoRef {
                bvid: a.get("bvid").and_then(Value::as_str).unwrap_or("").to_string(),
                aid: a.get("aid").and_then(Value::as_u64),
                title: a.get("title").and_then(Value::as_str).map(String::from),
                owner: a.get("owner").and_then(|o| o.get("name")).and_then(Value::as_str).map(String::from),
                owner_mid: Some(real_mid),
                pic: a.get("pic").and_then(Value::as_str).map(String::from),
                duration: Some(parse_duration(a.get("duration"))),
                source: Some("series".into()),
                ..Default::default()
            });
        }
        let pg = r.get("data").and_then(|d| d.get("page")).cloned().unwrap_or(Value::Null);
        let total = pg.get("total").and_then(Value::as_u64).unwrap_or(0);
        let size = pg.get("size").and_then(Value::as_u64).unwrap_or(30);
        let total_pages = if total > 0 { total.div_ceil(size) } else { 1 };
        if let Some(r) = reporter {
            let label = trf("正在解析第 {current}/{total} 页", &[
                ("current", pn.to_string()), ("total", total_pages.to_string()),
            ]);
            r.progress(pn as usize, total_pages.max(1) as usize, Some(&label));
        }
        if archives.is_empty() || pn >= total_pages {
            break;
        }
        pn += 1;
    }
    let col = CollectionMeta {
        kind: "series".into(),
        name: if name.is_empty() { series_id.to_string() } else { name },
        id: series_id,
    };
    for (i, r) in out.iter_mut().enumerate() {
        r.collection = Some(col.clone());
        r.index = Some(i + 1);
    }
    Ok(out)
}

pub async fn user_profile(api: &BiliApi, mid: u64) -> (String, String) {
    fetch_user_profile(api, mid).await
}

#[cfg(test)]
mod tests {
    use super::*;

    const VIDEO_URL: &str = "https://www.bilibili.com/video/BV16x4y1W7pd/?spm_id_from=333.788.recommend_more_video.-1&trackid=web_related_0.router-related-2589621-7nw4b.1796778659685.963&vd_source=0f459b602123ffd18f29d0c0ce213d2e";

    #[test]
    fn bvid_is_extracted_from_full_share_url() {
        assert_eq!(extract_bvid(VIDEO_URL).as_deref(), Some("BV16x4y1W7pd"));
        assert_eq!(extract_bvid("BV16x4y1W7pd").as_deref(), Some("BV16x4y1W7pd"));
    }

    #[test]
    fn aid_variants_are_recognized() {
        assert_eq!(extract_aid("av170001"), Some(170001));
        assert_eq!(extract_aid("https://www.bilibili.com/video/av170001/"), Some(170001));
        assert_eq!(extract_aid("https://api.bilibili.com/x/view?aid=170001"), Some(170001));
    }

    #[test]
    fn mobile_space_link_extracts_mid() {
        assert_eq!(space_mid("https://m.bilibili.com/space/39005111"), Some(39005111));
        assert_eq!(detect_kind("https://m.bilibili.com/space/39005111"), "user");
    }
}
