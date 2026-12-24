use crate::i18n::{tr, trf};
use anyhow::{anyhow, Result};

pub const TOKENS: [&str; 7] = ["360", "480", "720", "1080", "1080+", "4k", "8k"];
const MAIN_QN: [u64; 7] = [16, 32, 64, 80, 112, 120, 127];
const VARIANTS: [&[u64]; 7] = [
    &[16],
    &[32],
    &[74, 64],
    &[116, 80],
    &[116, 112],
    &[120, 125, 126],
    &[127],
];

#[derive(Debug, Clone)]
pub enum QualityChoice {
    Auto,
    Fixed(String),
}

pub fn parse_quality(input: Option<&str>) -> Result<QualityChoice> {
    let raw = input.unwrap_or("").trim().to_lowercase();
    if raw.is_empty() || raw == "0" || raw == "auto" {
        return Ok(QualityChoice::Auto);
    }
    let token = raw.trim_end_matches('p').replace(' ', "");
    if TOKENS.contains(&token.as_str()) {
        return Ok(QualityChoice::Fixed(token));
    }
    if let Ok(n) = token.parse::<u64>() {
        if let Some(i) = MAIN_QN.iter().position(|q| *q == n) {
            return Ok(QualityChoice::Fixed(TOKENS[i].into()));
        }
        if let Some(i) = MAIN_QN.iter().position(|q| *q >= n) {
            return Ok(QualityChoice::Fixed(TOKENS[i].into()));
        }
        return Ok(QualityChoice::Fixed("8k".into()));
    }
    Err(anyhow!(trf("无效清晰度 \"{}\"，可选：{}（不填=自动最高）", &[("__0", (input.unwrap_or("")).to_string()), ("__1", (TOKENS.join(" / ")).to_string())])))
}

pub fn quality_from_value(value: &serde_json::Value) -> Result<QualityChoice> {
    match value {
        serde_json::Value::String(s) => parse_quality(Some(s)),
        serde_json::Value::Number(n) => parse_quality(Some(&n.to_string())),
        _ => Ok(QualityChoice::Auto),
    }
}

pub fn candidates(choice: &QualityChoice) -> Vec<u64> {
    match choice {
        QualityChoice::Auto => Vec::new(),
        QualityChoice::Fixed(token) => {
            let start = TOKENS.iter().position(|t| t == token).unwrap_or(0);
            let mut out = Vec::new();
            for group in VARIANTS.iter().skip(start) {
                out.extend_from_slice(group);
            }
            out
        }
    }
}

pub fn main_qn(token: &str) -> Option<u64> {
    TOKENS.iter().position(|t| *t == token).map(|i| MAIN_QN[i])
}

pub fn token_from_qn(qn: u64) -> Option<&'static str> {
    match qn {
        16 => Some("360"),
        32 => Some("480"),
        64 | 74 => Some("720"),
        80 => Some("1080"),
        112 | 116 => Some("1080+"),
        120 | 125 | 126 => Some("4k"),
        127 => Some("8k"),
        _ => None,
    }
}

pub fn label(choice: &QualityChoice) -> String {
    match choice {
        QualityChoice::Auto => tr("自动最高").into(),
        QualityChoice::Fixed(t) => match t.as_str() {
            "360" => "360P",
            "480" => "480P",
            "720" => "720P",
            "1080" => "1080P",
            "1080+" => "1080P+",
            "4k" => "4K",
            "8k" => "8K",
            _ => t,
        }
        .into(),
    }
}
