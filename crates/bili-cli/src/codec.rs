use crate::i18n::{tr, trf};
use anyhow::{anyhow, Result};

pub fn parse_codec(input: &str) -> Result<String> {
    let raw = input.trim().to_lowercase();
    match raw.as_str() {
        "" | "avc" | "h264" => Ok("avc".into()),
        "hevc" | "h265" => Ok("hevc".into()),
        "av1" => Ok("av1".into()),
        _ => Err(anyhow!(trf("无效编码 \"{input}\"，可选：avc / hevc / av1", &[("input", (input).to_string())]))),
    }
}

pub fn parse_codecs(input: &[String]) -> Result<Vec<String>> {
    let mut out = Vec::new();
    for token in input.iter().flat_map(|s| s.split([',', ' '])).filter(|s| !s.is_empty()) {
        let c = parse_codec(token)?;
        if !out.contains(&c) {
            out.push(c);
        }
    }
    if out.is_empty() {
        out.push("avc".into());
    }
    if !out.contains(&"avc".to_string()) {
        out.push("avc".into());
    }
    Ok(out)
}

pub fn codecs_from_value(value: &serde_json::Value) -> Result<Vec<String>> {
    match value {
        serde_json::Value::String(s) => parse_codecs(&[s.clone()]),
        serde_json::Value::Array(arr) => {
            let list: Vec<String> = arr.iter().filter_map(|v| v.as_str().map(String::from)).collect();
            parse_codecs(&list)
        }
        _ => Ok(vec!["avc".into()]),
    }
}

pub fn label(codec: Option<&str>) -> String {
    match codec {
        Some("avc") => "AVC".into(),
        Some("hevc") => "HEVC".into(),
        Some("av1") => "AV1".into(),
        _ => tr("未知"),
    }
}
