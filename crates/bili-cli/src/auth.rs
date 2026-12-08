use crate::i18n::{tr, trf};
use crate::api::BiliApi;
use crate::http::{header_pairs_owned, Http, UA};
use crate::paths::{cookie_file, ensure_layout};
use crate::reporter::Reporter;
use crate::types::{CookieJar, LoginState, QrLoginTicket};
use anyhow::{anyhow, Result};
use base64::Engine;
use reqwest::header::HeaderMap;
use serde_json::Value;
use std::time::Duration;

const PASSPORT: &str = "https://passport.bilibili.com";

pub fn load_cookies() -> CookieJar {
    let _ = ensure_layout();
    let path = cookie_file();
    if !path.is_file() {
        return CookieJar::new();
    }
    let text = match std::fs::read_to_string(path) {
        Ok(t) => t,
        Err(_) => return CookieJar::new(),
    };
    let value: Value = match serde_json::from_str(&text) {
        Ok(v) => v,
        Err(_) => return CookieJar::new(),
    };
    value
        .get("cookies")
        .and_then(Value::as_object)
        .map(|m| {
            m.iter()
                .filter_map(|(k, v)| v.as_str().map(|s| (k.clone(), s.to_string())))
                .collect()
        })
        .unwrap_or_default()
}

pub fn save_cookies(cookies: &CookieJar) -> Result<()> {
    ensure_layout()?;
    let value = serde_json::json!({ "cookies": cookies });
    std::fs::write(cookie_file(), serde_json::to_string_pretty(&value)?)?;
    Ok(())
}

pub fn clear_cookies() {
    let _ = std::fs::remove_file(cookie_file());
}

pub fn has_credentials() -> bool {
    let c = load_cookies();
    c.contains_key("SESSDATA") || c.contains_key("bili_jct") || c.contains_key("DedeUserID")
}

pub async fn get_login_state() -> LoginState {
    let api = match BiliApi::new(load_cookies()) {
        Ok(a) => a,
        Err(_) => return LoginState::default(),
    };
    let mut state = api.login_state().await;
    state.has_credentials = Some(has_credentials());
    state
}

fn parse_set_cookie(headers: &HeaderMap) -> CookieJar {
    let mut out = CookieJar::new();
    for value in headers.get_all("set-cookie").iter() {
        if let Ok(text) = value.to_str() {
            if let Some(first) = text.split(';').next() {
                if let Some((k, v)) = first.split_once('=') {
                    out.insert(k.trim().to_string(), v.trim().to_string());
                }
            }
        }
    }
    out
}

fn cookies_from_url(url: &str) -> CookieJar {
    let mut out = CookieJar::new();
    if let Ok(parsed) = url::Url::parse(url) {
        for (k, v) in parsed.query_pairs() {
            if matches!(k.as_ref(), "SESSDATA" | "bili_jct" | "DedeUserID" | "DedeUserID__ckMd5" | "sid") {
                out.insert(k.to_string(), v.to_string());
            }
        }
    }
    out
}

pub async fn create_qr_login() -> Result<QrLoginTicket> {
    let http = Http::new()?;
    let headers = vec![
        ("Referer".to_string(), format!("{PASSPORT}/login")),
        ("Origin".to_string(), PASSPORT.to_string()),
        ("User-Agent".to_string(), UA.to_string()),
    ];
    let url = format!("{PASSPORT}/x/passport-login/web/qrcode/generate");
    let r = http.get_json(&url, &header_pairs_owned(&headers)).await?;
    if r.get("code").and_then(Value::as_i64) != Some(0) {
        return Err(anyhow!(tr("二维码生成失败")));
    }
    let d = r.get("data").ok_or_else(|| anyhow!(tr("二维码数据为空")))?;
    let key = d.get("qrcode_key").and_then(Value::as_str).unwrap_or("").to_string();
    let qr_url = d.get("url").and_then(Value::as_str).unwrap_or("").to_string();
    if key.is_empty() || qr_url.is_empty() {
        return Err(anyhow!(tr("二维码生成失败：字段缺失")));
    }
    let code = qrcode::QrCode::new(&qr_url)?;
    let svg = code
        .render::<qrcode::render::svg::Color>()
        .min_dimensions(240, 240)
        .build();
    let encoded = base64::engine::general_purpose::STANDARD.encode(svg.as_bytes());
    Ok(QrLoginTicket {
        key,
        url: qr_url,
        qr_data_url: format!("data:image/svg+xml;base64,{encoded}"),
    })
}

pub async fn poll_qr_login(key: &str) -> Result<(String, Option<LoginState>)> {
    let http = Http::new()?;
    let headers = vec![
        ("Referer".to_string(), format!("{PASSPORT}/login")),
        ("Origin".to_string(), PASSPORT.to_string()),
        ("User-Agent".to_string(), UA.to_string()),
    ];
    let url = format!("{PASSPORT}/x/passport-login/web/qrcode/poll?qrcode_key={key}");
    let (_, hs, body) = http.get_bytes(&url, &header_pairs_owned(&headers)).await?;
    let poll: Value = serde_json::from_slice(&body)?;
    let d = poll.get("data").cloned().unwrap_or(Value::Null);
    let code = d.get("code").and_then(Value::as_i64).unwrap_or(-1);
    if code == 0 {
        let mut cookies = parse_set_cookie(&hs);
        cookies.extend(cookies_from_url(d.get("url").and_then(Value::as_str).unwrap_or("")));
        if cookies.is_empty() {
            return Ok(("failed".into(), None));
        }
        save_cookies(&cookies)?;
        let api = BiliApi::new(cookies)?;
        return Ok(("success".into(), Some(api.login_state().await)));
    }
    if code == 86038 {
        return Ok(("expired".into(), None));
    }
    if code == 86090 {
        return Ok(("scanned".into(), None));
    }
    Ok(("pending".into(), None))
}

pub async fn qr_login(reporter: &Reporter) -> Result<bool> {
    reporter.info(tr("正在生成登录二维码…"));
    let ticket = create_qr_login().await?;
    if let Ok(code) = qrcode::QrCode::new(&ticket.url) {
        let ascii = code.render::<qrcode::render::unicode::Dense1x2>().build();
        reporter.qrcode(&ascii);
    } else {
        reporter.qrcode(&trf("请用 B 站 App 扫码: {}", &[("__0", (ticket.url).to_string())]));
    }
    reporter.info(tr("请用 B 站 App 扫码登录（在手机端确认）…"));
    for _ in 0..90 {
        tokio::time::sleep(Duration::from_secs(2)).await;
        match poll_qr_login(&ticket.key).await {
            Ok((status, state)) => match status.as_str() {
                "success" => {
                    reporter.success(tr("登录成功，Cookie 已保存到本地 data/cookies.json"));
                    let _ = state;
                    return Ok(true);
                }
                "failed" => {
                    reporter.warn(tr("扫码成功但未获取到 Cookie，请重试"));
                    return Ok(false);
                }
                "expired" => {
                    reporter.warn(tr("二维码已失效，请重新执行 login"));
                    return Ok(false);
                }
                "scanned" => reporter.info(tr("已扫描，请在手机上确认…")),
                _ => {}
            },
            Err(e) => reporter.warn(trf("轮询失败: {e}", &[("e", (e).to_string())])),
        }
    }
    reporter.warn(tr("登录超时"));
    Ok(false)
}

pub async fn authenticate(reporter: &Reporter, guest: bool, auto_prompt: bool) -> Result<LoginState> {
    let state = get_login_state().await;
    if state.is_login {
        return Ok(state);
    }
    if guest {
        reporter.warn(tr("游客模式：最高清晰度受限，部分视频不可下载"));
        return Ok(LoginState::default());
    }
    if !auto_prompt {
        return Ok(LoginState::default());
    }
    reporter.warn(tr("未检测到登录态。扫码登录可解锁更高清晰度与大会员内容。"));
    reporter.warn(tr("游客模式限制：最高约 480P，充电/大会员视频不可下载。"));
    let options = vec![
        tr("扫码登录（推荐）").to_string(),
        tr("游客模式继续").to_string(),
        tr("退出").to_string(),
    ];
    let choice = reporter.ask(&tr("请选择"), &options);
    if choice == 1 {
        if qr_login(reporter).await? {
            return Ok(get_login_state().await);
        }
        return Ok(LoginState::default());
    }
    if choice == 2 {
        return Ok(LoginState::default());
    }
    Err(anyhow!(tr("用户取消")))
}
