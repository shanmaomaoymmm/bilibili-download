use crate::i18n::{tr, trf};
use crate::http::{header_pairs, header_pairs_owned, Http, UA};
use crate::quality::{token_from_qn, QualityChoice};
use crate::types::{CookieJar, LoginState, PageInspection, VideoRef};
use crate::wbi::{file_name_from_url, get_mixin_key, sign_url, WbiParams};
use anyhow::{anyhow, Result};
use serde_json::Value;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VideoPage {
    pub page: u32,
    pub cid: u64,
    pub part: String,
    pub duration: u64,
}

#[derive(Debug, Clone)]
pub struct VideoInfo {
    pub bvid: String,
    pub aid: u64,
    pub title: String,
    pub owner: String,
    pub owner_mid: u64,
    pub pic: String,
    pub pages: Vec<VideoPage>,
}

#[derive(Debug, Clone, Default)]
pub struct PlayUrlInfo {
    pub quality: u64,
    pub support_formats: Vec<Value>,
    pub video_url: Option<String>,
    pub audio_url: Option<String>,
    pub video_backups: Vec<String>,
    pub audio_backups: Vec<String>,
    pub video_size: u64,
    pub audio_size: u64,
    pub width: Option<u64>,
    pub height: Option<u64>,
    pub frame_rate: Option<String>,
    pub codec: Option<String>,
    pub codec_fallback: bool,
    pub dash: bool,
}

#[derive(Clone)]
pub struct BiliApi {
    pub http: Http,
    pub cookies: CookieJar,
    mixin: Arc<Mutex<Option<(String, Instant)>>>,
}

impl BiliApi {
    pub fn new(cookies: CookieJar) -> Result<Self> {
        let http = Http::new()?;
        http.set_cookies(&cookies);
        Ok(Self {
            http,
            cookies,
            mixin: Arc::new(Mutex::new(None)),
        })
    }

    async fn nav(&self) -> Result<Value> {
        let headers = self.http.auth_headers(&self.cookies, Some("https://www.bilibili.com/"));
        self.http.get_json("https://api.bilibili.com/x/web-interface/nav", &header_pairs(&headers)).await
    }

    pub async fn login_state(&self) -> LoginState {
        let mut state = LoginState::default();
        if let Ok(r) = self.nav().await {
            if let Some(d) = r.get("data") {
                state.is_login = d.get("isLogin").and_then(Value::as_bool).unwrap_or(false);
                state.uname = d.get("uname").and_then(Value::as_str).map(String::from);
                state.mid = d.get("mid").and_then(Value::as_u64);
                state.face = d.get("face").and_then(Value::as_str).map(String::from);
            }
        }
        state
    }

    async fn mixin_key(&self, force: bool) -> Result<String> {
        if !force {
            if let Ok(guard) = self.mixin.lock() {
                if let Some((key, at)) = guard.as_ref() {
                    if at.elapsed() < Duration::from_secs(1800) {
                        return Ok(key.clone());
                    }
                }
            }
        }
        let r = self.nav().await?;
        let img = r.get("data").and_then(|d| d.get("wbi_img"));
        let img_url = img.and_then(|i| i.get("img_url")).and_then(Value::as_str).unwrap_or("");
        let sub_url = img.and_then(|i| i.get("sub_url")).and_then(Value::as_str).unwrap_or("");
        if img_url.is_empty() || sub_url.is_empty() {
            return Err(anyhow!(tr("无法获取 WBI key")));
        }
        let key = get_mixin_key(&file_name_from_url(img_url), &file_name_from_url(sub_url))?;
        if let Ok(mut guard) = self.mixin.lock() {
            *guard = Some((key.clone(), Instant::now()));
        }
        Ok(key)
    }

    pub async fn signed_get(&self, base: &str, params: WbiParams, referer: Option<&str>) -> Result<Value> {
        for attempt in 0..2 {
            let key = self.mixin_key(attempt > 0).await?;
            let url = sign_url(base, params.clone(), &key);
            let cookie = self.cookies.iter().map(|(k, v)| format!("{k}={v}")).collect::<Vec<_>>().join("; ");
            let mut owned = vec![("User-Agent".to_string(), UA.to_string())];
            if !cookie.is_empty() {
                owned.push(("Cookie".to_string(), cookie));
            }
            if let Some(r) = referer {
                owned.push(("Referer".to_string(), r.to_string()));
            }
            let r = self.http.get_json(&url, &header_pairs_owned(&owned)).await?;
            let code = r.get("code").and_then(Value::as_i64).unwrap_or(0);
            if code == 0 {
                return Ok(r.get("data").cloned().unwrap_or(Value::Null));
            }
            if matches!(code, -352 | -403 | -412 | -799) && attempt == 0 {
                if let Ok(mut guard) = self.mixin.lock() {
                    *guard = None;
                }
                continue;
            }
            return Err(anyhow!(trf("B站接口错误 {base}: code={code} {}", &[("base", (base).to_string()), ("code", (code).to_string()), ("__0", (r.get("message").and_then(Value::as_str).unwrap_or("")).to_string())])));
        }
        Err(anyhow!(trf("B站接口风控重试失败: {base}", &[("base", (base).to_string())])))
    }

    /// av 号（aid）换 BV 号：b23.tv 短链可能跳到 /video/av<aid>，下载链路统一用 BV。
    pub async fn bvid_from_aid(&self, aid: u64) -> Result<String> {
        let url = format!("https://api.bilibili.com/x/web-interface/view?aid={aid}");
        let headers = self.http.auth_headers(&self.cookies, Some("https://www.bilibili.com/"));
        let r = self.http.get_json(&url, &header_pairs(&headers)).await?;
        if r.get("code").and_then(Value::as_i64) != Some(0) {
            return Err(anyhow!(trf("av{} 解析失败: {}", &[("__0", (aid).to_string()), ("__1", (r.get("message").and_then(Value::as_str).unwrap_or("")).to_string())])));
        }
        r.get("data").and_then(|d| d.get("bvid")).and_then(Value::as_str)
            .map(String::from)
            .ok_or_else(|| anyhow!(trf("av{aid} 没有对应的 BV 号", &[("aid", (aid).to_string())])))
    }

    pub async fn video_info(&self, bvid: &str) -> Result<VideoInfo> {
        let url = format!("https://api.bilibili.com/x/web-interface/view?bvid={bvid}");
        let headers = self.http.auth_headers(&self.cookies, Some(&format!("https://www.bilibili.com/video/{bvid}/")));
        let r = self.http.get_json(&url, &header_pairs(&headers)).await?;
        if r.get("code").and_then(Value::as_i64) != Some(0) {
            return Err(anyhow!(trf("视频详情失败 {bvid}: {}", &[("bvid", (bvid).to_string()), ("__0", (r.get("message").and_then(Value::as_str).unwrap_or("")).to_string())])));
        }
        let d = r.get("data").ok_or_else(|| anyhow!(tr("视频详情为空")))?;
        let pages = d
            .get("pages")
            .and_then(Value::as_array)
            .map(|arr| {
                arr.iter()
                    .map(|p| VideoPage {
                        page: p.get("page").and_then(Value::as_u64).unwrap_or(1) as u32,
                        cid: p.get("cid").and_then(Value::as_u64).unwrap_or(0),
                        part: p.get("part").and_then(Value::as_str).unwrap_or("").to_string(),
                        duration: p.get("duration").and_then(Value::as_u64).unwrap_or(0),
                    })
                    .collect()
            })
            .unwrap_or_default();
        Ok(VideoInfo {
            bvid: d.get("bvid").and_then(Value::as_str).unwrap_or(bvid).to_string(),
            aid: d.get("aid").and_then(Value::as_u64).unwrap_or(0),
            title: d.get("title").and_then(Value::as_str).unwrap_or("").to_string(),
            owner: d.get("owner").and_then(|o| o.get("name")).and_then(Value::as_str).unwrap_or(&tr("未知作者")).to_string(),
            owner_mid: d.get("owner").and_then(|o| o.get("mid")).and_then(Value::as_u64).unwrap_or(0),
            pic: d.get("pic").and_then(Value::as_str).unwrap_or("").to_string(),
            pages,
        })
    }

    pub async fn inspect_page(&self, bvid: &str, page: &VideoPage) -> Result<PageInspection> {
        let url = format!(
            "https://api.bilibili.com/x/player/playurl?bvid={bvid}&cid={}&qn=127&fnval=4048&fnver=0&fourk=1",
            page.cid
        );
        let headers = self.http.auth_headers(&self.cookies, Some(&format!("https://www.bilibili.com/video/{bvid}/")));
        let r = self.http.get_json(&url, &header_pairs(&headers)).await?;
        if r.get("code").and_then(Value::as_i64) != Some(0) {
            return Err(anyhow!(trf("分 P 探测失败 {bvid} p{}", &[("bvid", (bvid).to_string()), ("__0", (page.page).to_string())])));
        }
        let d = &r["data"];
        let vids: Vec<&Value> = d
            .get("dash").and_then(|x| x.get("video")).and_then(Value::as_array)
            .map(|a| a.iter().filter(|v| v.get("id").and_then(Value::as_u64).unwrap_or(0) > 0 && (v.get("baseUrl").or_else(|| v.get("base_url"))).is_some()).collect())
            .unwrap_or_default();
        let auds = d.get("dash").and_then(|x| x.get("audio")).and_then(Value::as_array).cloned().unwrap_or_default();
        let order = ["360", "480", "720", "1080", "1080+", "4k", "8k"];
        let mut qset: Vec<String> = Vec::new();
        let mut cset: Vec<String> = Vec::new();
        for v in &vids {
            if let Some(t) = v.get("id").and_then(Value::as_u64).and_then(token_from_qn) {
                if !qset.contains(&t.to_string()) {
                    qset.push(t.to_string());
                }
            }
            if let Some(c) = stream_codec(v) {
                if !cset.contains(&c) {
                    cset.push(c);
                }
            }
        }
        let qualities = order.iter().filter(|t| qset.contains(&t.to_string())).map(|t| t.to_string()).collect();
        let codecs = ["avc", "hevc", "av1"].iter().filter(|c| cset.contains(&c.to_string())).map(|c| c.to_string()).collect();
        let rank = |v: &&Value| -> u64 {
            let q = v.get("id").and_then(Value::as_u64).unwrap_or(0);
            let idx = match token_from_qn(q) {
                Some("360") => 1,
                Some("480") => 2,
                Some("720") => 3,
                Some("1080") => 4,
                Some("1080+") => 5,
                Some("4k") => 6,
                Some("8k") => 7,
                _ => 0,
            };
            idx * 1_000_000_000 + v.get("bandwidth").and_then(Value::as_u64).unwrap_or(0)
        };
        let best = vids.iter().max_by_key(|v| rank(v)).copied();
        let audio_bps = auds.iter().filter_map(|a| a.get("bandwidth").and_then(Value::as_u64)).max().unwrap_or(0);
        let video_bps = best.and_then(|v| v.get("bandwidth").and_then(Value::as_u64)).unwrap_or(0);
        let size_mb = ((video_bps + audio_bps) * page.duration / 8 / 1024 / 1024) as i64;
        Ok(PageInspection {
            page: page.page,
            cid: page.cid,
            part: page.part.clone(),
            duration: page.duration,
            qualities,
            codecs,
            size_mb,
            width: best.and_then(|v| v.get("width").and_then(Value::as_u64)),
            height: best.and_then(|v| v.get("height").and_then(Value::as_u64)),
            frame_rate: best.and_then(|v| v.get("frameRate").or_else(|| v.get("frame_rate"))).and_then(Value::as_str).map(String::from),
        })
    }

    pub async fn play_url(&self, bvid: &str, cid: u64, choice: &QualityChoice, codecs: &[String]) -> Result<PlayUrlInfo> {
        let wanted = crate::quality::candidates(choice);
        let req_qn = if wanted.is_empty() { 127 } else { wanted.iter().copied().max().unwrap_or(120).max(120) };
        // BILI_FORCE_MERGED_MP4=1 时强制走B站合流 MP4（fnval=0 只返回 durl，
        // 不返回 dash）；默认走 DASH + 本地合流。鸿蒙端现已随包 FFmpeg，
        // packages/native 的 set_data_dir 将其设为 0，走 DASH + 进程内 remux。
        let force_merged = std::env::var("BILI_FORCE_MERGED_MP4")
            .map(|v| v == "1" || v.eq_ignore_ascii_case("true"))
            .unwrap_or(false);
        let fnval = if force_merged { 0 } else { 4048 };
        let url = format!(
            "https://api.bilibili.com/x/player/playurl?bvid={bvid}&cid={cid}&qn={req_qn}&fnval={fnval}&fnver=0&fourk=1"
        );
        let headers = self.http.auth_headers(&self.cookies, Some(&format!("https://www.bilibili.com/video/{bvid}/")));
        let r = self.http.get_json(&url, &header_pairs(&headers)).await?;
        if r.get("code").and_then(Value::as_i64) != Some(0) {
            return Err(anyhow!(trf("播放地址失败 {bvid} p{cid}", &[("bvid", (bvid).to_string()), ("cid", (cid).to_string())])));
        }
        let d = &r["data"];
        let support_formats = d.get("support_formats").and_then(Value::as_array).cloned().unwrap_or_default();
        let dash = d.get("dash");
        if dash.is_none() {
            let durl = d.get("durl").and_then(Value::as_array).and_then(|a| a.first());
            return Ok(PlayUrlInfo {
                quality: d.get("quality").and_then(Value::as_u64).unwrap_or(120),
                support_formats,
                video_url: durl.and_then(|x| x.get("url")).and_then(Value::as_str).map(String::from),
                video_size: durl.and_then(|x| x.get("size")).and_then(Value::as_u64).unwrap_or(0),
                dash: false,
                ..Default::default()
            });
        }
        let dash = dash.unwrap();
        let vids: Vec<&Value> = dash
            .get("video").and_then(Value::as_array)
            .map(|a| a.iter().filter(|v| v.get("id").and_then(Value::as_u64).unwrap_or(0) > 0 && (v.get("baseUrl").or_else(|| v.get("base_url"))).is_some()).collect())
            .unwrap_or_default();
        let pool_for = |q: u64| -> Option<Vec<&Value>> {
            let group: Vec<&Value> = vids.iter().copied().filter(|v| v.get("id").and_then(Value::as_u64) == Some(q)).collect();
            if group.is_empty() {
                return None;
            }
            for c in codecs {
                let exact: Vec<&Value> = group.iter().copied().filter(|v| stream_codec(v).as_deref() == Some(c.as_str())).collect();
                if !exact.is_empty() {
                    return Some(exact);
                }
            }
            Some(group)
        };
        let mut best = None;
        for q in &wanted {
            if let Some(pool) = pool_for(*q) {
                best = pick_best(pool);
                if best.is_some() { break; }
            }
        }
        if best.is_none() {
            let max_q = vids.iter().filter_map(|v| v.get("id").and_then(Value::as_u64)).max().unwrap_or(0);
            if let Some(pool) = pool_for(max_q) {
                best = pick_best(pool);
            }
        }
        let b = best.ok_or_else(|| anyhow!(trf("未获取到 DASH 视频流 {bvid} p{cid}", &[("bvid", (bvid).to_string()), ("cid", (cid).to_string())])))?;
        let mut auds: Vec<&Value> = dash.get("audio").and_then(Value::as_array).map(|a| a.iter().collect()).unwrap_or_default();
        auds.sort_by(|a, b| {
            let aa = a.get("codecs").and_then(Value::as_str).unwrap_or("").to_lowercase().starts_with("mp4a");
            let ba = b.get("codecs").and_then(Value::as_str).unwrap_or("").to_lowercase().starts_with("mp4a");
            ba.cmp(&aa).then_with(|| b.get("bandwidth").and_then(Value::as_u64).unwrap_or(0).cmp(&a.get("bandwidth").and_then(Value::as_u64).unwrap_or(0)))
        });
        let a = auds.first().copied();
        let actual_codec = stream_codec(b);
        let pref = codecs.first().map(String::as_str).unwrap_or("avc");
        Ok(PlayUrlInfo {
            quality: b.get("id").and_then(Value::as_u64).unwrap_or(120),
            support_formats,
            video_url: base_url(b),
            audio_url: a.and_then(base_url),
            video_backups: backup_urls(b),
            audio_backups: a.map(backup_urls).unwrap_or_default(),
            video_size: b.get("bandwidth").and_then(Value::as_u64).unwrap_or(0),
            audio_size: a.and_then(|x| x.get("bandwidth").and_then(Value::as_u64)).unwrap_or(0),
            width: b.get("width").and_then(Value::as_u64),
            height: b.get("height").and_then(Value::as_u64),
            frame_rate: b.get("frameRate").or_else(|| b.get("frame_rate")).and_then(Value::as_str).map(String::from),
            codec: actual_codec.clone(),
            codec_fallback: actual_codec.as_deref().unwrap_or("") != pref,
            dash: true,
        })
    }
}

fn pick_best<'a>(mut group: Vec<&'a Value>) -> Option<&'a Value> {
    group.sort_by(|a, b| {
        let fa = a.get("frameRate").or_else(|| a.get("frame_rate")).and_then(Value::as_str).and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
        let fb = b.get("frameRate").or_else(|| b.get("frame_rate")).and_then(Value::as_str).and_then(|s| s.parse::<f64>().ok()).unwrap_or(0.0);
        fb.partial_cmp(&fa).unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| codec_rank(b).cmp(&codec_rank(a)))
            .then_with(|| b.get("bandwidth").and_then(Value::as_u64).unwrap_or(0).cmp(&a.get("bandwidth").and_then(Value::as_u64).unwrap_or(0)))
    });
    group.into_iter().next()
}

fn stream_codec(v: &Value) -> Option<String> {
    match v.get("codecid").and_then(Value::as_u64) {
        Some(7) => return Some("avc".into()),
        Some(12) => return Some("hevc".into()),
        Some(13) => return Some("av1".into()),
        _ => {}
    }
    let c = v.get("codecs").and_then(Value::as_str).unwrap_or("").to_lowercase();
    if c.starts_with("avc1") { Some("avc".into()) }
    else if c.starts_with("hvc1") || c.starts_with("hev1") { Some("hevc".into()) }
    else if c.starts_with("av01") { Some("av1".into()) }
    else { None }
}

fn codec_rank(v: &Value) -> u64 {
    let c = v.get("codecs").and_then(Value::as_str).unwrap_or("").to_lowercase();
    if c.starts_with("avc1") { 2 } else if c.starts_with("hvc1") || c.starts_with("hev1") { 1 } else { 0 }
}

fn base_url(v: &Value) -> Option<String> {
    v.get("baseUrl").or_else(|| v.get("base_url")).and_then(Value::as_str).map(String::from)
}

fn backup_urls(v: &Value) -> Vec<String> {
    v.get("backupUrl").or_else(|| v.get("backup_url"))
        .and_then(Value::as_array)
        .map(|a| a.iter().filter_map(Value::as_str).map(String::from).collect())
        .unwrap_or_default()
}

pub fn parse_duration(value: Option<&Value>) -> u64 {
    match value {
        Some(Value::Number(n)) => n.as_u64().unwrap_or(0),
        Some(Value::String(s)) => {
            let mut total = 0u64;
            for part in s.trim().split(':') {
                if let Ok(n) = part.parse::<u64>() {
                    total = total * 60 + n;
                }
            }
            total
        }
        _ => 0,
    }
}

pub async fn fetch_user_profile(api: &BiliApi, mid: u64) -> (String, String) {
    let url = format!("https://api.bilibili.com/x/web-interface/card?mid={mid}");
    let headers = vec![("Referer".to_string(), format!("https://space.bilibili.com/{mid}"))];
    if let Ok(r) = api.http.get_json(&url, &header_pairs_owned(&headers)).await {
        if let Some(card) = r.get("data").and_then(|d| d.get("card")) {
            let face = card.get("face").and_then(Value::as_str).unwrap_or("").to_string();
            let name = card.get("name").and_then(Value::as_str).unwrap_or("").to_string();
            return (face, name);
        }
    }
    (String::new(), String::new())
}

pub fn refs_to_json(refs: &[VideoRef]) -> Vec<serde_json::Value> {
    refs.iter().filter_map(|r| serde_json::to_value(r).ok()).collect()
}
