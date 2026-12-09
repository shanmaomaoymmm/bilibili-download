use crate::i18n::{tr, trf};
use crate::types::CookieJar;
use anyhow::{anyhow, Result};
use reqwest::header::{HeaderMap, HeaderName, HeaderValue, COOKIE, REFERER, USER_AGENT};
use std::sync::{Arc, Mutex};
use std::time::Duration;

pub const UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36";

/// 把 reqwest 超时映射成可识别的业务错误；GUI 据此显示「网络超时」。
pub fn map_reqwest_error(e: reqwest::Error) -> anyhow::Error {
    if e.is_timeout() {
        anyhow!(tr("网络超时"))
    } else {
        anyhow!(e)
    }
}

#[derive(Clone)]
pub struct Http {
    client: reqwest::Client,
    pub jar: Arc<Mutex<CookieJar>>,
}

impl Http {
    pub fn new() -> Result<Self> {
        let client = reqwest::Client::builder()
            .no_proxy()
            .timeout(Duration::from_secs(25))
            .user_agent(UA)
            .default_headers({
                let mut h = HeaderMap::new();
                h.insert(
                    HeaderName::from_static("accept"),
                    HeaderValue::from_static("application/json, text/plain, */*"),
                );
                h.insert(
                    HeaderName::from_static("accept-language"),
                    HeaderValue::from_static("zh-CN,zh;q=0.9"),
                );
                h
            })
            .build()?;
        Ok(Self {
            client,
            jar: Arc::new(Mutex::new(CookieJar::new())),
        })
    }

    pub fn set_cookies(&self, cookies: &CookieJar) {
        if let Ok(mut jar) = self.jar.lock() {
            *jar = cookies.clone();
        }
    }

    pub fn cookie_string(&self) -> String {
        self.jar
            .lock()
            .map(|jar| jar.iter().map(|(k, v)| format!("{k}={v}")).collect::<Vec<_>>().join("; "))
            .unwrap_or_default()
    }

    fn collect_cookies(&self, headers: &HeaderMap) {
        let mut jar = match self.jar.lock() {
            Ok(j) => j,
            Err(_) => return,
        };
        for value in headers.get_all("set-cookie").iter() {
            if let Ok(text) = value.to_str() {
                if let Some(first) = text.split(';').next() {
                    if let Some((k, v)) = first.split_once('=') {
                        jar.insert(k.trim().to_string(), v.trim().to_string());
                    }
                }
            }
        }
    }

    async fn request(&self, url: &str, headers: &[(&str, &str)], retries: u32) -> Result<(u16, HeaderMap, Vec<u8>)> {
        let mut last = String::new();
        for attempt in 0..=retries {
            let mut req = self.client.get(url);
            for (k, v) in headers {
                req = req.header(*k, *v);
            }
            match req.send().await {
                Ok(res) => {
                    let status = res.status().as_u16();
                    let hs = res.headers().clone();
                    self.collect_cookies(&hs);
                    let body = res.bytes().await.map_err(map_reqwest_error)?.to_vec();
                    if (status == 412 || status >= 500) && attempt < retries {
                        tokio::time::sleep(Duration::from_millis(1500 * (attempt as u64 + 1))).await;
                        last = format!("HTTP {status}");
                        continue;
                    }
                    return Ok((status, hs, body));
                }
                Err(e) => {
                    // 网络超时直接报明确错误，不再退避重试；大合集进度由 progress 事件另行上报。
                    if e.is_timeout() {
                        return Err(map_reqwest_error(e));
                    }
                    last = e.to_string();
                    if attempt < retries {
                        tokio::time::sleep(Duration::from_millis(1000 * (attempt as u64 + 1))).await;
                    }
                }
            }
        }
        Err(anyhow!(trf("请求失败: {last}", &[("last", (last).to_string())])))
    }

    /// 返回 B站 JSON 包，风控码自动退避重试。
    pub async fn get_json(&self, url: &str, headers: &[(&str, &str)]) -> Result<serde_json::Value> {
        let mut last = serde_json::Value::Null;
        for attempt in 0..=3u32 {
            let (status, _, body) = self.request(url, headers, 0).await?;
            let text = String::from_utf8_lossy(&body);
            if !(200..300).contains(&status) {
                if (status == 412 || status >= 500) && attempt < 3 {
                    tokio::time::sleep(Duration::from_millis(1500 * (attempt as u64 + 1))).await;
                    continue;
                }
                return Err(anyhow!("HTTP {status}: {}", &text[..text.len().min(200)]));
            }
            let parsed: serde_json::Value = serde_json::from_str(&text)
                .map_err(|_| anyhow!(trf("非 JSON 响应: {}", &[("__0", (&text[..text.len().min(200)]).to_string())])))?;
            let code = parsed.get("code").and_then(|v| v.as_i64()).unwrap_or(0);
            if matches!(code, -412 | -352 | -403 | -509) && attempt < 3 {
                last = parsed;
                tokio::time::sleep(Duration::from_millis(2000 * (attempt as u64 + 1))).await;
                continue;
            }
            return Ok(parsed);
        }
        Ok(last)
    }

    pub async fn get_bytes(&self, url: &str, headers: &[(&str, &str)]) -> Result<(u16, HeaderMap, Vec<u8>)> {
        self.request(url, headers, 2).await
    }

    /// 跟随重定向，返回最终 URL。b23.tv 短链要拿跳转后的地址才能提取 BV / av 号。
    pub async fn final_url(&self, url: &str) -> Result<String> {
        let resp = self.client.get(url).send().await.map_err(map_reqwest_error)?;
        Ok(resp.url().to_string())
    }

    pub fn auth_headers(&self, cookies: &CookieJar, referer: Option<&str>) -> Vec<(String, String)> {
        let mut all = self.jar.lock().map(|j| j.clone()).unwrap_or_default();
        for (k, v) in cookies {
            all.insert(k.clone(), v.clone());
        }
        let cookie = all.iter().map(|(k, v)| format!("{k}={v}")).collect::<Vec<_>>().join("; ");
        let mut out = vec![(USER_AGENT.as_str().to_string(), UA.to_string())];
        if !cookie.is_empty() {
            out.push((COOKIE.as_str().to_string(), cookie));
        }
        if let Some(r) = referer {
            out.push((REFERER.as_str().to_string(), r.to_string()));
        }
        out
    }
}

pub fn header_pairs(headers: &[(String, String)]) -> Vec<(&str, &str)> {
    headers.iter().map(|(k, v)| (k.as_str(), v.as_str())).collect()
}

pub fn header_pairs_owned(headers: &[(String, String)]) -> Vec<(&str, &str)> {
    header_pairs(headers)
}
