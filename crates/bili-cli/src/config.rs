use crate::paths::{config_file, ensure_layout};
use crate::types::Config;
use anyhow::{anyhow, Result};

pub fn load_config() -> Result<Config> {
    ensure_layout()?;
    let path = config_file();
    if !path.is_file() {
        save_config(&Config::default())?;
        return Ok(Config::default());
    }
    let text = std::fs::read_to_string(&path)?;
    let mut cfg = Config::default();
    if let Ok(value) = serde_json::from_str::<serde_json::Value>(&text) {
        // 逐字段覆盖，缺失字段沿用默认值。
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
    }
    Ok(cfg)
}

pub fn save_config(cfg: &Config) -> Result<()> {
    ensure_layout()?;
    let text = serde_json::to_string_pretty(cfg)?;
    std::fs::write(config_file(), format!("{text}\n"))?;
    Ok(())
}

pub fn set_config(key: &str, values: &[String]) -> Result<Config> {
    let mut cfg = load_config()?;
    let first = values.first().map(String::as_str).unwrap_or("");
    match key {
        "concurrency" => {
            let n: i64 = first.parse()?;
            if n < 1 {
                return Err(anyhow!("并发数必须是正整数"));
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
        _ => return Err(anyhow!("未知配置项: {key}")),
    }
    save_config(&cfg)?;
    Ok(cfg)
}

pub fn config_json(cfg: &Config) -> Result<String> {
    Ok(serde_json::to_string_pretty(cfg)?)
}
