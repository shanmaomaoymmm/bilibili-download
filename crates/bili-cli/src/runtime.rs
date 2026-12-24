//! 可被 CLI 二进制与进程内宿主（NAPI / Web 模式）共用的命令运行时。
//!
//! 桌面 Tauri 走独立子进程，鸿蒙端走 NAPI 在 App 进程内调用同一个 `run_with_args`，
//! 两边共用完全相同的解析、下载、登录与错误语义。

use crate::i18n::{tr, trf};
use anyhow::{anyhow, Result};
use clap::{Parser, Subcommand};
use serde_json::{json, Value};
use std::sync::Arc;

use crate::api::BiliApi;
use crate::auth::{authenticate, clear_cookies, create_qr_login, get_login_state, load_cookies, poll_qr_login};
use crate::codec::{codecs_from_value, parse_codecs};
use crate::config::{config_json, load_config, reset_web_credentials, set_config};
use crate::download::run_download;
use crate::inspect::{cover_display, inspect_items};
use crate::paths::{resolve_path, tmp_dir};
use crate::quality::parse_quality;
use crate::reporter::Reporter;
use crate::resolver::{detect_kind, resolve};
use crate::types::Config;

#[derive(Parser, Debug)]
#[command(name = "bili-dl", version = "0.1.1", about = "Portable Bilibili downloader")]
pub struct Cli {
    #[arg(long, global = true)]
    json: bool,
    #[arg(short = 'd', long, global = true)]
    dir: Option<String>,
    #[arg(long, global = true)]
    concurrency: Option<i64>,
    #[arg(short = 'q', long, global = true)]
    quality: Option<String>,
    #[arg(long = "codec", global = true, num_args = 1..)]
    codec: Vec<String>,
    #[arg(short = 'p', long = "pages", global = true)]
    pages: Option<String>,
    #[arg(long, global = true)]
    all_pages: bool,
    #[arg(long, global = true)]
    dry_run: bool,
    #[arg(short = 'f', long, global = true)]
    force: bool,
    #[arg(long, global = true)]
    guest: bool,
    #[arg(long, global = true)]
    max_pages: Option<usize>,
    #[arg(long, global = true, value_parser = ["video", "user", "season", "series", "collection"])]
    kind: Option<String>,
    /// 启动 Web 远程服务（可复用桌面端界面，手机同局域网访问）。
    #[arg(short = 's', long, global = true)]
    serve: bool,
    /// 启动兼容版本机服务：只绑 127.0.0.1、端口 0 由系统分配真随机端口、无鉴权。
    /// 供 Supermium 以 --app= 加载同一份 Vue dist 使用，与 --serve 互斥。
    #[arg(long, global = true, conflicts_with = "serve")]
    serve_local: bool,
    /// 兼容版把实际监听端口写入该文件，供 launcher 轮询。
    #[arg(long, global = true)]
    port_file: Option<String>,
    /// Web 远程端口，默认 2636。
    #[arg(long, global = true, default_value_t = 2636)]
    port: u16,
    #[command(subcommand)]
    command: Option<Commands>,
}

#[derive(Subcommand, Debug)]
enum Commands {
    Video { targets: Vec<String> },
    User { targets: Vec<String> },
    Season { targets: Vec<String> },
    Series { targets: Vec<String> },
    /// 下载B站数字收藏集（装扮收藏集）的图片与动画。
    /// 目标可以是分享链接、二维码图片路径或 act_id:lottery_id。
    Collection {
        targets: Vec<String>,
        #[arg(long, default_value = "image,video")]
        assets: String,
        /// 只下载前 N 个资产，便于预览/测试。
        #[arg(long)]
        limit: Option<usize>,
    },
    Info { target: String },
    Items { bvids: Vec<String> },
    Login,
    Auth { action: String, arg: Option<String> },
    Config { key: Option<String>, values: Vec<String> },
    /// 管理 WebAuthn 通行密钥：webauthn list / webauthn revoke <id前缀>。
    Webauthn { action: String, arg: Option<String> },
    /// 重置 Web 远程账户：web-remote reset（清空用户名、密码与全部通行密钥）。
    WebRemote { action: String },
    /// 内部命令：给 Tauri 下载封面图到本地缓存。
    Cover { url: String, dest: String },
    /// 内部命令：解码本地二维码图片，输出其中的链接供 GUI 直接发起解析。
    QrDecode { path: String },
}

fn apply_overrides(mut cfg: Config, cli: &Cli) -> Result<Config> {
    if let Some(dir) = &cli.dir {
        cfg.download_dir = dir.clone();
    }
    if let Some(n) = cli.concurrency {
        if n < 1 {
            return Err(anyhow!(tr("并发数必须是正整数")));
        }
        cfg.concurrency = n;
    }
    if let Some(q) = &cli.quality {
        cfg.quality = Value::String(q.clone());
    }
    if !cli.codec.is_empty() {
        let list = parse_codecs(&cli.codec)?;
        cfg.codec = if list.len() == 1 {
            Value::String(list[0].clone())
        } else {
            json!(list)
        };
    }
    if cli.all_pages {
        cfg.all_pages = true;
    }
    // 提前校验，避免每个任务都失败一次。
    parse_quality(Some(&value_as_text(&cfg.quality)))?;
    codecs_from_value(&cfg.codec)?;
    if cfg.concurrency < 1 {
        return Err(anyhow!(tr("并发数必须是正整数")));
    }
    Ok(cfg)
}

fn value_as_text(v: &Value) -> String {
    match v {
        Value::String(s) => s.clone(),
        Value::Number(n) => n.to_string(),
        Value::Bool(b) => b.to_string(),
        Value::Array(items) => items
            .iter()
            .map(value_as_text)
            .collect::<Vec<_>>()
            .join(","),
        Value::Object(_) => serde_json::to_string(v).unwrap_or_default(),
        Value::Null => String::new(),
    }
}

fn config_value_as_text(cfg: &Value, key: &str) -> String {
    if key == "webPassword" {
        return "******".into();
    }
    cfg.get(key).map(value_as_text).unwrap_or_default()
}

async fn handle_auth(action: &str, arg: Option<&str>, reporter: &Reporter) -> Result<()> {
    match action {
        "status" => {
            let state = get_login_state().await;
            reporter.data(json!({ "type": "auth-status", "state": state }));
        }
        "qr-start" => {
            let ticket = create_qr_login().await?;
            reporter.data(json!({
                "type": "auth-qr",
                "key": ticket.key,
                "url": ticket.url,
                "qrDataUrl": ticket.qr_data_url,
            }));
        }
        "qr-poll" => {
            let key = arg.ok_or_else(|| anyhow!(tr("缺少二维码 key：auth qr-poll <key>")))?;
            let (status, state) = poll_qr_login(key).await?;
            let mut payload = json!({ "type": "auth-poll", "status": status });
            if let Some(s) = state {
                payload["state"] = serde_json::to_value(s)?;
            }
            reporter.data(payload);
        }
        "logout" => {
            clear_cookies();
            reporter.data(json!({ "type": "auth-logout", "state": { "isLogin": false } }));
            reporter.success(tr("已退出登录，本地 Cookie 已清除"));
        }
        _ => return Err(anyhow!(trf("未知 auth 操作：{action}", &[("action", (action).to_string())]))),
    }
    Ok(())
}

/// 进程内运行 CLI 命令。`sink` 为 None 时事件写 stdout（二进制模式）；
/// 进程内宿主传入 sink 后，所有 NDJSON 事件都交给宿主转发给前端。
pub async fn run_with_args(
    raw_args: Vec<String>,
    sink: Option<Arc<dyn Fn(Value) + Send + Sync>>,
) -> Result<()> {
    // GUI 约定用 -dc 传多个编码；clap 原生只认单字符 short，这里统一展开。
    let raw_args = raw_args
        .into_iter()
        .map(|a| if a == "-dc" { "--codec".to_string() } else { a })
        .collect::<Vec<String>>();
    let cli = Cli::parse_from(raw_args);

    // CLI 语言只支持中英：默认 auto 跟随系统，值持久化在 config.json。
    let base_cfg = load_config()?;
    crate::i18n::init(&base_cfg.language);

    if cli.serve {
        return crate::web::serve(cli.port).await;
    }
    if cli.serve_local {
        return crate::web::serve_local(cli.port, cli.port_file.as_deref()).await;
    }

    let command = cli
        .command
        .as_ref()
        .ok_or_else(|| anyhow!(tr("请提供子命令，或使用 -s 启动 Web 远程服务")))?;
    let reporter = match sink {
        Some(s) => Reporter::with_sink(cli.json, s),
        None => Reporter::new(cli.json),
    };
    let cfg = apply_overrides(base_cfg, &cli)?;
    let api = BiliApi::new(load_cookies())?;

    match command {
        Commands::Config { key, values } => {
            if let Some(key) = key {
                let updated = set_config(key, values)?;
                let updated_value = serde_json::to_value(&updated)?;
                let shown = config_value_as_text(&updated_value, key);
                reporter.success(trf("已设置 {key} = {}", &[("key", (key).to_string()), ("__0", shown)]));
            } else {
                reporter.info(config_json(&cfg)?);
            }
        }
        Commands::Auth { action, arg } => {
            handle_auth(action, arg.as_deref(), &reporter).await?;
        }
        Commands::Webauthn { action, arg } => {
            let list = crate::webauthn::list_credentials()?;
            match action.as_str() {
                "list" => {
                    let items: Vec<Value> = list.iter().map(|c| json!({
                        "id": c.id,
                        "label": c.label,
                        "createdAt": c.created_at,
                    })).collect();
                    if cli.json {
                        reporter.emit(json!({ "type": "webauthn-list", "credentials": items }));
                    } else if items.is_empty() {
                        reporter.info(tr("尚未注册通行密钥"));
                    } else {
                        for c in &list {
                            reporter.info(format!("{}  {}  ({})", &c.id[..c.id.len().min(16)], c.label, c.created_at));
                        }
                    }
                }
                "revoke" => {
                    let prefix = arg.as_deref().ok_or_else(|| anyhow!(tr("用法：webauthn revoke <id前缀>")))?;
                    let removed = crate::webauthn::revoke_credential(prefix)?;
                    if cli.json {
                        reporter.emit(json!({ "type": "webauthn-revoked", "id": removed.id }));
                    } else {
                        reporter.success(trf("已撤销通行密钥：{}", &[("__0", (removed.id).to_string())]));
                    }
                }
                _ => return Err(anyhow!(tr("用法：webauthn list | webauthn revoke <id前缀>"))),
            }
        }
        Commands::WebRemote { action } => {
            match action.as_str() {
                "reset" => {
                    let removed = crate::webauthn::clear_credentials()?;
                    reset_web_credentials()?;
                    if cli.json {
                        reporter.emit(json!({ "type": "web-remote-reset", "credentialsRemoved": removed }));
                    } else {
                        reporter.success(trf("已重置 Web 远程账户，清除 {removed} 个通行密钥", &[("removed", (removed).to_string())]));
                    }
                }
                _ => return Err(anyhow!(tr("用法：web-remote reset"))),
            }
        }
        Commands::Cover { url, dest } => {
            let http = crate::http::Http::new()?;
            let headers = vec![
                ("User-Agent".to_string(), crate::http::UA.to_string()),
                ("Referer".to_string(), "https://www.bilibili.com/".to_string()),
            ];
            let (_, _, bytes) = http.get_bytes(url, &crate::http::header_pairs_owned(&headers)).await?;
            if bytes.len() < 64 {
                return Err(anyhow!(tr("封面图过小")));
            }
            if let Some(parent) = std::path::Path::new(dest).parent() {
                std::fs::create_dir_all(parent)?;
            }
            std::fs::write(dest, bytes)?;
        }
        Commands::Login => {
            authenticate(&reporter, cli.guest, true).await?;
        }
        Commands::QrDecode { path } => {
            let text = crate::collection::decode_qr(std::path::Path::new(path))?;
            reporter.data(json!({ "type": "qr-decode", "text": text }));
        }
        Commands::Info { target } => {
            let kind = cli.kind.as_deref();
            if kind == Some("collection") {
                let info = crate::collection::inspect(target).await?;
                reporter.data(json!({ "type": "info", "result": serde_json::to_value(info)? }));
            } else {
                let mut result = crate::inspect::inspect_with_reporter(
                    target, &api, cli.max_pages, kind, Some(&reporter),
                ).await?;
                if !cli.json {
                    if let Some(obj) = result.as_object_mut() {
                        if let Some(pic) = obj.get("pic").and_then(Value::as_str) {
                            let display = cover_display(pic);
                            obj.insert("pic".into(), Value::String(display));
                        }
                    }
                }
                reporter.data(json!({ "type": "info", "result": result }));
            }
        }
        Commands::Items { bvids } => {
            let items = inspect_items(&api, bvids.clone()).await;
            reporter.data(json!({ "type": "items", "items": items }));
        }
        Commands::Video { targets }
        | Commands::User { targets }
        | Commands::Season { targets }
        | Commands::Series { targets } => {
            let command = match command {
                Commands::Video { .. } => "video",
                Commands::User { .. } => "user",
                Commands::Season { .. } => "season",
                _ => "series",
            };
            if targets.is_empty() {
                return Err(anyhow!(trf("请提供输入: {command} <目标>", &[("command", (command).to_string())])));
            }
            if !cli.dry_run {
                let _ = authenticate(&reporter, cli.guest, true).await?;
            }
            let mut refs = Vec::new();
            for input in targets {
                reporter.info(trf("解析 {command}: {input}", &[("command", (command).to_string()), ("input", (input).to_string())]));
                let kind = if cli.kind.is_some() {
                    cli.kind.as_deref().unwrap()
                } else {
                    detect_kind(input)
                };
                refs.extend(resolve(&api, input, cli.max_pages, kind).await?);
            }
            if refs.is_empty() {
                return Err(anyhow!(tr("没有解析到任何视频")));
            }
            let dir = resolve_path(&cfg.download_dir);
            let outcome = run_download(
                &api,
                &cfg,
                &reporter,
                &refs,
                &dir,
                cli.pages.as_deref(),
                cli.dry_run,
                cli.force,
            )
            .await?;
            reporter.data(json!({
                "type": "done",
                "command": command,
                "files": outcome.files,
                "dir": outcome.dir,
            }));
        }
        Commands::Collection { targets, assets, limit } => {
            if targets.is_empty() {
                return Err(anyhow!(tr("请提供输入: collection <分享链接|二维码图片|act_id:lottery_id>")));
            }
            let dir = resolve_path(&cfg.download_dir);
            let mut files = Vec::new();
            for input in targets {
                reporter.info(trf("解析装扮收藏集: {input}", &[("input", (input).to_string())]));
                let info = crate::collection::inspect(input).await?;
                reporter.info(trf("收藏集「{}」：{} 个可下载资产", &[("__0", (info.name).to_string()), ("__1", (info.assets.len()).to_string())]));
                let outcome = crate::collection::download(
                    &info, assets, *limit, &cfg, &reporter, &dir, cli.force, cli.dry_run,
                )
                .await?;
                reporter.info(trf("完成：{} 个下载，{} 个跳过，{} 个失败", &[("__0", (outcome.ok).to_string()), ("__1", (outcome.skipped).to_string()), ("__2", (outcome.failed).to_string())]));
                files.extend(outcome.files);
            }
            reporter.data(json!({
                "type": "done",
                "command": "collection",
                "files": files,
                "dir": dir.to_string_lossy(),
            }));
        }
    }
    let _ = tmp_dir();
    Ok(())
}
