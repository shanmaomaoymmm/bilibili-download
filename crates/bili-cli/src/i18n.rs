//! CLI 中英双语：语言来自 config.json 的 `language`，默认 auto 跟随系统。
//! 译文以 JSON 形式内嵌进二进制，不需要运行时额外文件。

use serde_json::Value;
use std::collections::HashMap;
use std::sync::atomic::{AtomicU8, Ordering};
use std::sync::OnceLock;

const EN_JSON: &str = include_str!("i18n/en.json");
const ZH_JSON: &str = include_str!("i18n/zh-CN.json");

const LANG_EN: u8 = 0;
const LANG_ZH: u8 = 1;

static LANGUAGE: AtomicU8 = AtomicU8::new(LANG_EN);
static EN: OnceLock<HashMap<String, String>> = OnceLock::new();
static ZH: OnceLock<HashMap<String, String>> = OnceLock::new();

fn parse_map(raw: &str) -> HashMap<String, String> {
    let value: Value = serde_json::from_str(raw).unwrap_or_else(|_| serde_json::json!({}));
    value
        .as_object()
        .map(|obj| {
            obj.iter()
                .filter_map(|(k, v)| v.as_str().map(|s| (k.clone(), s.to_string())))
                .collect()
        })
        .unwrap_or_default()
}

fn map_for(lang: u8) -> &'static HashMap<String, String> {
    if lang == LANG_ZH {
        ZH.get_or_init(|| parse_map(ZH_JSON))
    } else {
        EN.get_or_init(|| parse_map(EN_JSON))
    }
}

fn system_is_zh() -> bool {
    ["LANG", "LC_ALL", "LC_MESSAGES", "LANGUAGE"]
        .iter()
        .filter_map(|k| std::env::var(k).ok())
        .any(|v| {
            let v = v.to_ascii_lowercase();
            v.starts_with("zh") || v.starts_with("cmn")
        })
}

/// 在 CLI 启动早期调用；未调用时默认英文。
pub fn init(preference: &str) {
    let pref = preference.trim().to_ascii_lowercase();
    let lang = if pref == "auto" {
        if system_is_zh() { LANG_ZH } else { LANG_EN }
    } else if pref.starts_with("zh") {
        LANG_ZH
    } else {
        LANG_EN
    };
    LANGUAGE.store(lang, Ordering::Relaxed);
}

/// 翻译一条文案；未收录时回退英文表，仍缺则返回原文。
pub fn tr(key: &str) -> String {
    let current = map_for(LANGUAGE.load(Ordering::Relaxed)).get(key);
    if let Some(value) = current {
        return value.clone();
    }
    map_for(LANG_EN)
        .get(key)
        .cloned()
        .unwrap_or_else(|| key.to_string())
}

/// 带占位符的翻译：`{name}` 按名字替换，`{}` 按 `__0`、`__1` 的顺序替换。
/// 用于替代 `format!(tr(...))`，因为 Rust 的 format! 首参必须是字面量。
pub fn trf(key: &str, params: &[(&str, String)]) -> String {
    let mut text = tr(key);
    let mut unnamed = 0usize;
    while let Some(pos) = text.find("{}") {
        let value = params
            .iter()
            .find(|(k, _)| *k == format!("__{unnamed}"))
            .map(|(_, v)| v.as_str())
            .unwrap_or("");
        text.replace_range(pos..pos + 2, value);
        unnamed += 1;
    }
    for (name, value) in params {
        if name.starts_with("__") { continue; }
        text = text.replace(&format!("{{{name}}}"), value);
    }
    text
}
