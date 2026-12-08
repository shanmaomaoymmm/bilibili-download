use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Config {
    pub download_dir: String,
    pub naming_template: String,
    pub multi_page_dir_template: String,
    pub collection_dir_template: String,
    pub concurrency: i64,
    pub quality: serde_json::Value,
    pub codec: serde_json::Value,
    #[serde(rename = "downloadCacheMB")]
    pub download_cache_mb: i64,
    pub all_pages: bool,
    pub auto_quality_fallback: bool,
    pub ffmpeg_path: String,
    /// 桌面端是否自动启动 Web 远程服务。
    pub web_remote: bool,
    pub web_port: u16,
    pub web_username: String,
    /// `salt$sha256(salt:password)`，不存明文。
    pub web_password_hash: String,
    /// CLI 输出语言：auto / zh-CN / en。GUI 的 7 语言偏好在 config.gui.json。
    pub language: String,
    /// 其它未知字段写回配置时原样保留。
    #[serde(flatten)]
    pub extra: BTreeMap<String, serde_json::Value>,
}

/// 系统默认下载目录：Windows 跟随 OneDrive 重定向，拿不到时回退相对目录。
pub fn default_download_dir() -> String {
    dirs::download_dir()
        .map(|p| p.to_string_lossy().into_owned())
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "./download".into())
}

impl Default for Config {
    fn default() -> Self {
        Self {
            download_dir: default_download_dir(),
            naming_template: "{title}_{bvid}_{owner}_{page}.mp4".into(),
            multi_page_dir_template: "{title}_{bvid}_{owner}".into(),
            collection_dir_template: "{name}_{id}".into(),
            concurrency: 2,
            quality: serde_json::json!(0),
            codec: serde_json::json!("avc"),
            download_cache_mb: 256,
            all_pages: false,
            auto_quality_fallback: true,
            ffmpeg_path: String::new(),
            web_remote: false,
            web_port: 2636,
            web_username: String::new(),
            web_password_hash: String::new(),
            language: "auto".into(),
            extra: BTreeMap::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct CollectionMeta {
    pub kind: String,
    pub name: String,
    pub id: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct VideoRef {
    pub bvid: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub aid: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cid: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub page: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub part: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub owner: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub owner_mid: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pic: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub collection: Option<CollectionMeta>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub index: Option<usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct LoginState {
    pub is_login: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub uname: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mid: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub face: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub has_credentials: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QrLoginTicket {
    pub key: String,
    pub url: String,
    pub qr_data_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct PageInspection {
    pub page: u32,
    pub cid: u64,
    pub part: String,
    pub duration: u64,
    pub qualities: Vec<String>,
    pub codecs: Vec<String>,
    #[serde(rename = "sizeMB")]
    pub size_mb: i64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub frame_rate: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InspectVideo {
    pub kind: String,
    pub bvid: String,
    pub title: String,
    pub owner: String,
    pub owner_mid: u64,
    pub pic: String,
    pub pages: Vec<PageInspection>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InspectItem {
    pub bvid: String,
    pub title: String,
    pub owner: String,
    pub index: usize,
    pub pic: String,
    pub duration: u64,
    #[serde(rename = "sizeMB")]
    pub size_mb: i64,
    pub pages: Vec<PageInspection>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub collection: Option<CollectionMeta>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InspectList {
    pub kind: String,
    pub source: String,
    pub name: String,
    pub cover: String,
    pub owner_mid: u64,
    pub owner: String,
    pub items: Vec<InspectItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InspectItemDetail {
    pub bvid: String,
    pub pic: String,
    pub duration: u64,
    #[serde(rename = "sizeMB")]
    pub size_mb: i64,
    pub pages: Vec<PageInspection>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadPlanItem {
    pub bvid: String,
    pub page: u32,
    pub title: String,
    /// 视频主标题（多 P 时 title 为「主标题 · 分 P 标题」），供 GUI 按视频折叠。
    pub video_title: String,
    /// 分 P 标题（单 P 为空或与主标题相同），供 GUI 折叠内展示。
    pub part: String,
    pub pic: String,
    pub file: String,
    pub rel_path: String,
    pub owner: String,
    pub source: String,
    pub collection_name: String,
    pub collection_kind: String,
    pub index: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadItemEvent {
    pub bvid: String,
    pub page: u32,
    pub file: String,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadProgressEvent {
    pub bvid: String,
    pub page: u32,
    pub file: String,
    pub percent: u32,
    pub stage: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct TaskState {
    pub key: String,
    pub bvid: String,
    pub page: u32,
    pub target: String,
    pub status: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub quality: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub codec: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    pub updated_at: u64,
}

pub type CookieJar = BTreeMap<String, String>;
