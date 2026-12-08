use crate::i18n::trf;
use anyhow::{anyhow, Result};
use std::collections::BTreeMap;
use std::time::{SystemTime, UNIX_EPOCH};
use url::form_urlencoded;

const MIXIN_KEY_ENC_TAB: [usize; 64] = [
    46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
    27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
    37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
    22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52,
];

pub fn file_name_from_url(url: &str) -> String {
    let name = url.rsplit('/').next().unwrap_or("");
    name.rsplit_once('.').map(|(a, _)| a).unwrap_or(name).to_string()
}

pub fn get_mixin_key(img_key: &str, sub_key: &str) -> Result<String> {
    let raw = format!("{img_key}{sub_key}");
    let chars: Vec<char> = raw.chars().collect();
    if chars.len() < 64 {
        return Err(anyhow!(trf("WBI key 长度不足: {} < 64", &[("__0", (chars.len()).to_string())])));
    }
    let key: String = MIXIN_KEY_ENC_TAB
        .iter()
        .take(32)
        .filter_map(|i| chars.get(*i))
        .collect();
    Ok(key)
}

pub type WbiParams = BTreeMap<String, String>;

pub fn sign(mut params: WbiParams, mixin_key: &str) -> String {
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    params.insert("wts".into(), ts.to_string());

    let mut pairs: Vec<(String, String)> = params
        .into_iter()
        .map(|(k, v)| {
            let cleaned: String = v
                .chars()
                .filter(|c| !matches!(c, '!' | '\'' | '(' | ')' | '*'))
                .collect();
            (k, cleaned)
        })
        .collect();
    pairs.sort_by(|a, b| a.0.cmp(&b.0));

    let mut encoder = form_urlencoded::Serializer::new(String::new());
    for (k, v) in pairs {
        encoder.append_pair(&k, &v);
    }
    let query = encoder.finish();
    let rid = format!("{:x}", md5::compute(format!("{query}{mixin_key}")));
    format!("{query}&w_rid={rid}")
}

pub fn sign_url(base: &str, params: WbiParams, mixin_key: &str) -> String {
    format!("{base}?{}", sign(params, mixin_key))
}
