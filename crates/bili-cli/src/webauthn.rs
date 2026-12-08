//! WebAuthn（通行密钥）支持：凭据持久化、challenge 状态与 rpId/origin 推导。
//!
//! 凭据独立存于 `data/webauthn.json`，CLI、Web 与 Tauri 三端共用，
//! 因此 `bili-dl webauthn revoke` 与桌面设置页可撤销任意已注册令牌。

use crate::i18n::tr;
use crate::paths::{ensure_layout, webauthn_file};
use anyhow::{anyhow, Result};
use axum::http::HeaderMap;
use serde::{Deserialize, Serialize};
use std::time::Duration;
use url::Url;
use webauthn_rs_core::proto::Credential;
use webauthn_rs_core::WebauthnCore as Webauthn;

/// 单个已注册凭据，带可读元数据便于撤销时识别。
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StoredCredential {
    /// base64url 编码的 credential id，同时作为撤销用的短标识。
    pub id: String,
    pub credential: Credential,
    pub label: String,
    pub created_at: i64,
}

#[derive(Debug, Default, Serialize, Deserialize)]
struct CredentialStore {
    credentials: Vec<StoredCredential>,
}

fn now_secs() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}

fn load_store() -> Result<CredentialStore> {
    let path = webauthn_file();
    if !path.is_file() {
        return Ok(CredentialStore::default());
    }
    let text = std::fs::read_to_string(&path)?;
    if text.trim().is_empty() {
        return Ok(CredentialStore::default());
    }
    Ok(serde_json::from_str(&text)?)
}

fn save_store(store: &CredentialStore) -> Result<()> {
    ensure_layout()?;
    let text = serde_json::to_string_pretty(store)?;
    std::fs::write(webauthn_file(), format!("{text}\n"))?;
    Ok(())
}

/// 列出全部凭据（前端设置页与 CLI/Tauri 撤销共用）。
pub fn list_credentials() -> Result<Vec<StoredCredential>> {
    Ok(load_store()?.credentials)
}

/// 按 id 前缀撤销凭据，返回被撤销的条目。
pub fn revoke_credential(prefix: &str) -> Result<StoredCredential> {
    let mut store = load_store()?;
    let pos = store
        .credentials
        .iter()
        .position(|c| c.id.starts_with(prefix))
        .ok_or_else(|| anyhow!(tr("未找到匹配的 WebAuthn 凭据")))?;
    let removed = store.credentials.remove(pos);
    save_store(&store)?;
    Ok(removed)
}

/// 删除全部已注册通行密钥（重置 Web 登录账户时一并调用）。
/// 直接移除凭据文件，避免留下空文件或残留条目。
pub fn clear_credentials() -> Result<usize> {
    let count = load_store()?.credentials.len();
    let path = webauthn_file();
    if path.is_file() {
        std::fs::remove_file(path)?;
    }
    Ok(count)
}

/// 保存新凭据；相同 credential id 会覆盖，避免重复注册。
pub fn add_credential(credential: Credential, label: String) -> Result<StoredCredential> {
    let id = base64::Engine::encode(
        &base64::engine::general_purpose::URL_SAFE_NO_PAD,
        &credential.cred_id,
    );
    let entry = StoredCredential {
        id,
        credential,
        label,
        created_at: now_secs(),
    };
    let mut store = load_store()?;
    store.credentials.retain(|c| c.id != entry.id);
    store.credentials.push(entry.clone());
    save_store(&store)?;
    Ok(entry)
}

/// 同步凭据计数器（WebAuthn 克隆防护要求）。
pub fn update_counter(id: &str, counter: u32) -> Result<()> {
    let mut store = load_store()?;
    if let Some(entry) = store.credentials.iter_mut().find(|c| c.id == id) {
        if entry.credential.counter < counter {
            entry.credential.counter = counter;
            save_store(&store)?;
        }
    }
    Ok(())
}

/// 从请求 Host 推导 WebAuthn 的 rpId / origin。
///
/// 注意：WebAuthn 要求安全上下文，`localhost` 或 HTTPS 域名可用；
/// 通过 `http://<局域网IP>:2636` 访问时浏览器会禁用 `navigator.credentials`，
/// 前端需检测并提示，不能在此静默放宽校验。
pub fn webauthn_for_request(headers: &HeaderMap) -> Result<Webauthn> {
    let host = headers
        .get(axum::http::header::HOST)
        .and_then(|v| v.to_str().ok())
        .ok_or_else(|| anyhow!(tr("缺少 Host 请求头")))?;
    let rp_id = host
        .split(':')
        .next()
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow!(tr("无法从 Host 推导 rpId")))?;

    // 反向代理场景可通过 X-Forwarded-Proto 声明外部协议，默认 http。
    let scheme = headers
        .get("x-forwarded-proto")
        .and_then(|v| v.to_str().ok())
        .map(|s| s.split(',').next().unwrap_or("http").trim().to_string())
        .unwrap_or_else(|| "http".to_string());
    let origin = Url::parse(&format!("{scheme}://{host}"))?;

    Ok(Webauthn::new_unsafe_experts_only(
        "Bili Downloader",
        rp_id,
        vec![origin],
        Duration::from_secs(120),
        None,
        Some(true), // 允许任意端口：远程端口可自定义
    ))
}

/// 该 Host 是否可作为 WebAuthn 的 rpId（IP 地址无效，仅 localhost/域名可用）。
pub fn rp_id_usable(rp_id: &str) -> bool {
    if rp_id.eq_ignore_ascii_case("localhost") {
        return true;
    }
    // IPv4 / 裸 IPv6 不能作为 rpId
    if rp_id.parse::<std::net::IpAddr>().is_ok() {
        return false;
    }
    rp_id.contains('.') || rp_id.contains('-')
}
