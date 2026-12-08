//! GUI 专属偏好：与 CLI 的 config.json 分开存放，避免两边互相覆盖。
//! 目前包含界面语言（7 语言 + auto）与外观偏好。

use crate::paths::{ensure_layout, gui_config_file};
use anyhow::Result;
use serde_json::{json, Value};

pub fn default_gui_config() -> Value {
    json!({
        "language": "auto",
        "themeMode": "system",
        "accentMode": "system",
        "accentColor": "#0f6cbd",
        "recentAccents": []
    })
}

fn merge_defaults(stored: Value) -> Value {
    let mut merged = default_gui_config();
    if let (Some(dst), Some(src)) = (merged.as_object_mut(), stored.as_object()) {
        for (k, v) in src {
            dst.insert(k.clone(), v.clone());
        }
    }
    merged
}

pub fn read_gui_config() -> Result<Value> {
    ensure_layout()?;
    let path = gui_config_file();
    if !path.is_file() {
        let value = default_gui_config();
        std::fs::write(&path, format!("{}\n", serde_json::to_string_pretty(&value)?))?;
        return Ok(value);
    }
    let text = std::fs::read_to_string(&path)?;
    let value = serde_json::from_str::<Value>(&text).unwrap_or_else(|_| json!({}));
    Ok(merge_defaults(value))
}

pub fn save_gui_config(value: Value) -> Result<()> {
    ensure_layout()?;
    std::fs::write(
        gui_config_file(),
        format!("{}\n", serde_json::to_string_pretty(&value)?),
    )?;
    Ok(())
}
