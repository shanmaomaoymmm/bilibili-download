use crate::i18n::{tr, trf};
use crate::paths::{config_file, ensure_layout};
use crate::types::Config;
use anyhow::{anyhow, Result};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

pub const DEFAULT_WEB_PORT: u16 = 2636;
static SALT_SEQ: AtomicU64 = AtomicU64::new(0);

/// 已知字段：读取配置时它们进入结构体，其余字段原样保留到 extra，避免 GUI 外观偏好被 CLI 写盘丢掉。
const KNOWN_KEYS: &[&str] = &[
    "downloadDir", "namingTemplate", "multiPageDirTemplate", "collectionDirTemplate",
    "concurrency", "quality", "codec", "downloadCacheMB", "allPages",
    "autoQualityFallback", "ffmpegPath", "webRemote", "webPort", "webUsername",
    "webPasswordHash", "language",
];

/// 生成 `salt$sha256(salt:password)`，不落明文密码。
pub fn hash_password(password: &str) -> String {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    let seq = SALT_SEQ.fetch_add(1, Ordering::Relaxed);
    let salt = format!("{}-{nanos}-{seq}", std::process::id());
    let mut hasher = Sha256::new();
    hasher.update(salt.as_bytes());
    hasher.update(b":");
    hasher.update(password.as_bytes());
    format!("{salt}${}", hex::encode(hasher.finalize()))
}

pub fn verify_password(password: &str, stored: &str) -> bool {
    let Some((salt, expected)) = stored.split_once('$') else {
        return false;
    };
    let mut hasher = Sha256::new();
    hasher.update(salt.as_bytes());
    hasher.update(b":");
    hasher.update(password.as_bytes());
    let actual = hex::encode(hasher.finalize());
    actual == expected
}

/// 是否已完成 Web 远程账户初始化：用户名与密码哈希必须同时存在。
pub fn has_web_credentials(cfg: &Config) -> bool {
    !cfg.web_username.trim().is_empty() && !cfg.web_password_hash.is_empty()
}

/// 清空 Web 登录账户，恢复到首次访问时由浏览器设置用户名密码的状态。
/// 不改动端口等其它配置；关闭开关避免下次启动 GUI 时自动拉起未初始化的服务。
pub fn reset_web_credentials() -> Result<()> {
    let mut cfg = load_config()?;
    cfg.web_username.clear();
    cfg.web_password_hash.clear();
    cfg.web_remote = false;
    save_config(&cfg)
}

pub fn load_config() -> Result<Config> {
    ensure_layout()?;
    let path = config_file();
    if !path.is_file() {
        let cfg = Config::default();
        save_config(&cfg)?;
        return Ok(cfg);
    }
    let text = std::fs::read_to_string(&path)?;
    let mut cfg = Config::default();
    if let Ok(value) = serde_json::from_str::<Value>(&text) {
        if let Some(v) = value.get("downloadDir").and_then(|v| v.as_str()) {
            cfg.download_dir = v.into();
        }
        if let Some(v) = value.get("namingTemplate").and_then(|v| v.as_str()) {
            cfg.naming_template = v.into();
        }
        if let Some(v) = value.get("multiPageDirTemplate").and_then(|v| v.as_str()) {
            cfg.multi_page_dir_template = v.into();
        }
        if let Some(v) = value.get("collectionDirTemplate").and_then(|v| v.as_str()) {
            cfg.collection_dir_template = v.into();
        }
        if let Some(v) = value.get("concurrency").and_then(|v| v.as_i64()) {
            cfg.concurrency = v;
        }
        if let Some(v) = value.get("downloadCacheMB").and_then(|v| v.as_i64()) {
            cfg.download_cache_mb = v;
        }
        if let Some(v) = value.get("allPages").and_then(|v| v.as_bool()) {
            cfg.all_pages = v;
        }
        if let Some(v) = value.get("autoQualityFallback").and_then(|v| v.as_bool()) {
            cfg.auto_quality_fallback = v;
        }
        if let Some(v) = value.get("ffmpegPath").and_then(|v| v.as_str()) {
            cfg.ffmpeg_path = v.into();
        }
        if let Some(v) = value.get("quality") {
            cfg.quality = v.clone();
        }
        if let Some(v) = value.get("codec") {
            cfg.codec = v.clone();
        }
        if let Some(v) = value.get("webRemote").and_then(|v| v.as_bool()) {
            cfg.web_remote = v;
        }
        if let Some(v) = value.get("webPort").and_then(|v| v.as_u64()) {
            cfg.web_port = v as u16;
        }
        if let Some(v) = value.get("webUsername").and_then(|v| v.as_str()) {
            // 空字符串是有效的「未设置」状态，不能被默认值覆盖回 admin。
            cfg.web_username = v.trim().into();
        }
        if let Some(v) = value.get("webPasswordHash").and_then(|v| v.as_str()) {
            cfg.web_password_hash = v.into();
        }
        if let Some(v) = value.get("language").and_then(|v| v.as_str()) {
            cfg.language = v.into();
        }
        // 其它未知字段原样保留，避免 CLI 写回配置时把外部偏好抹掉。
        let mut extra = BTreeMap::new();
        if let Value::Object(map) = value {
            for (k, v) in map {
                if !KNOWN_KEYS.contains(&k.as_str()) {
                    extra.insert(k, v);
                }
            }
        }
        cfg.extra = extra;
    }
    Ok(cfg)
}

pub fn save_config(cfg: &Config) -> Result<()> {
    ensure_layout()?;
    let text = serde_json::to_string_pretty(cfg)?;
    std::fs::write(config_file(), format!("{text}\n"))?;
    Ok(())
}

/// 远程密码规则：至少 6 位，且不能全是数字。
/// Web 首次设置、Web 设置页与 Tauri 设置页共用，避免三处规则漂移。
pub fn validate_password(password: &str) -> Result<(), String> {
    if password.chars().count() < 6 {
        return Err(tr("密码至少 6 位，且不能全是数字").to_string());
    }
    if !password.chars().any(|c| !c.is_numeric()) {
        return Err(tr("密码不能全是数字").to_string());
    }
    Ok(())
}

pub fn set_config(key: &str, values: &[String]) -> Result<Config> {
    let mut cfg = load_config()?;
    let first = values.first().map(String::as_str).unwrap_or("");
    match key {
        "concurrency" => {
            let n: i64 = first.parse()?;
            if n < 1 {
                return Err(anyhow!(tr("并发数必须是正整数")));
            }
            cfg.concurrency = n;
        }
        "quality" => cfg.quality = serde_json::json!(first),
        "codec" => {
            let list: Vec<String> = values.iter().map(|s| s.to_lowercase()).collect();
            cfg.codec = if list.len() == 1 {
                serde_json::json!(list[0])
            } else {
                serde_json::json!(list)
            };
        }
        "downloadCacheMB" => cfg.download_cache_mb = first.parse::<i64>().unwrap_or(0).max(0),
        "downloadDir" => cfg.download_dir = first.into(),
        "namingTemplate" => cfg.naming_template = first.into(),
        "multiPageDirTemplate" => cfg.multi_page_dir_template = first.into(),
        "collectionDirTemplate" => cfg.collection_dir_template = first.into(),
        "allPages" => cfg.all_pages = first == "true",
        "ffmpegPath" => cfg.ffmpeg_path = first.into(),
        "webRemote" => cfg.web_remote = first == "true" || first == "1",
        "webPort" => cfg.web_port = first.parse::<u16>().unwrap_or(DEFAULT_WEB_PORT),
        "webUsername" => {
            if first.trim().is_empty() {
                return Err(anyhow!(tr("远程用户名不能为空")));
            }
            cfg.web_username = first.into();
        }
        "webPassword" => {
            if let Err(msg) = validate_password(first) {
                return Err(anyhow!(msg));
            }
            cfg.web_password_hash = hash_password(first);
        }
        "language" => {
            let value = first.to_ascii_lowercase();
            cfg.language = match value.as_str() {
                "auto" | "zh" | "zh-cn" | "en" => value,
                _ => "auto".into(),
            };
        }
        _ => return Err(anyhow!(trf("未知配置项: {key}", &[("key", (key).to_string())]))),
    }
    save_config(&cfg)?;
    Ok(cfg)
}

pub fn config_json(cfg: &Config) -> Result<String> {
    Ok(serde_json::to_string_pretty(cfg)?)
}
