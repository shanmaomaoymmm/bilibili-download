use anyhow::{anyhow, Result};
use bili_cli::api::BiliApi;
use bili_cli::auth::{authenticate, clear_cookies, create_qr_login, get_login_state, load_cookies, poll_qr_login};
use bili_cli::codec::{codecs_from_value, parse_codecs};
use bili_cli::config::{config_json, load_config, reset_web_credentials, set_config};
use bili_cli::download::run_download;
use bili_cli::inspect::{cover_display, inspect, inspect_items};
use bili_cli::paths::{resolve_path, tmp_dir};
use bili_cli::quality::parse_quality;
use bili_cli::reporter::Reporter;
use bili_cli::resolver::{detect_kind, resolve};
use bili_cli::types::Config;
use clap::{Parser, Subcommand};
use serde_json::{json, Value};

#[derive(Parser, Debug)]
#[command(name = "bili-dl", version = "0.1.0", about = "Portable Bilibili downloader")]
struct Cli {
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
    #[arg(long, global = true, value_parser = ["video", "user", "season", "series"])]
    kind: Option<String>,
    /// 启动 Web 远程服务（可复用桌面端界面，手机同局域网访问）。
    #[arg(short = 's', long, global = true)]
    serve: bool,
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
}

fn apply_overrides(mut cfg: Config, cli: &Cli) -> Result<Config> {
    if let Some(dir) = &cli.dir {
        cfg.download_dir = dir.clone();
    }
    if let Some(n) = cli.concurrency {
        if n < 1 {
            return Err(anyhow!("并发数必须是正整数"));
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
            serde_json::json!(list)
        };
    }
    if cli.all_pages {
        cfg.all_pages = true;
    }
    // 提前校验，避免每个任务都失败一次。
    parse_quality(Some(&value_as_text(&cfg.quality)))?;
    codecs_from_value(&cfg.codec)?;
    if cfg.concurrency < 1 {
        return Err(anyhow!("并发数必须是正整数"));
    }
    Ok(cfg)
}

fn value_as_text(v: &Value) -> String {
    match v {
        Value::String(s) => s.clone(),
        Value::Number(n) => n.to_string(),
        _ => "0".into(),
    }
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
            let key = arg.ok_or_else(|| anyhow!("缺少二维码 key：auth qr-poll <key>"))?;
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
            reporter.success("已退出登录，本地 Cookie 已清除");
        }
        _ => return Err(anyhow!("未知 auth 操作：{action}")),
    }
    Ok(())
}

async fn run() -> Result<()> {
    // 兼容 GUI 传入的多字符短选项 -dc（clap 原生只支持单字符 short）。
    let raw_args: Vec<std::ffi::OsString> = std::env::args_os()
        .map(|a| if a == "-dc" { "--codec".into() } else { a })
        .collect();
    let cli = Cli::parse_from(raw_args);

    if cli.serve {
        return bili_cli::web::serve(cli.port).await;
    }

    let command = cli
        .command
        .as_ref()
        .ok_or_else(|| anyhow!("请提供子命令，或使用 -s 启动 Web 远程服务"))?;
    let reporter = Reporter::new(cli.json);
    let cfg = apply_overrides(load_config()?, &cli)?;
    let api = BiliApi::new(load_cookies())?;

    match command {
        Commands::Config { key, values } => {
            if let Some(key) = key {
                let updated = set_config(key, values)?;
                reporter.success(format!("已设置 {key} = {}", value_as_text(&serde_json::to_value(&updated)?)));
            } else {
                reporter.info(config_json(&cfg)?);
            }
        }
        Commands::Auth { action, arg } => {
            handle_auth(action, arg.as_deref(), &reporter).await?;
        }
        Commands::Webauthn { action, arg } => {
            let list = bili_cli::webauthn::list_credentials()?;
            match action.as_str() {
                "list" => {
                    let items: Vec<serde_json::Value> = list.iter().map(|c| serde_json::json!({
                        "id": c.id,
                        "label": c.label,
                        "createdAt": c.created_at,
                    })).collect();
                    if cli.json {
                        reporter.emit(serde_json::json!({ "type": "webauthn-list", "credentials": items }));
                    } else if items.is_empty() {
                        reporter.info("尚未注册通行密钥");
                    } else {
                        for c in &list {
                            reporter.info(format!("{}  {}  ({})", &c.id[..c.id.len().min(16)], c.label, c.created_at));
                        }
                    }
                }
                "revoke" => {
                    let prefix = arg.as_deref().ok_or_else(|| anyhow!("用法：webauthn revoke <id前缀>"))?;
                    let removed = bili_cli::webauthn::revoke_credential(prefix)?;
                    if cli.json {
                        reporter.emit(serde_json::json!({ "type": "webauthn-revoked", "id": removed.id }));
                    } else {
                        reporter.success(format!("已撤销通行密钥：{}", removed.id));
                    }
                }
                _ => return Err(anyhow!("用法：webauthn list | webauthn revoke <id前缀>")),
            }
        }
        Commands::WebRemote { action } => {
            match action.as_str() {
                "reset" => {
                    let removed = bili_cli::webauthn::clear_credentials()?;
                    reset_web_credentials()?;
                    if cli.json {
                        reporter.emit(json!({ "type": "web-remote-reset", "credentialsRemoved": removed }));
                    } else {
                        reporter.success(format!("已重置 Web 远程账户，清除 {removed} 个通行密钥"));
                    }
                }
                _ => return Err(anyhow!("用法：web-remote reset")),
            }
        }
        Commands::Cover { url, dest } => {
            let http = bili_cli::http::Http::new()?;
            let headers = vec![
                ("User-Agent".to_string(), bili_cli::http::UA.to_string()),
                ("Referer".to_string(), "https://www.bilibili.com/".to_string()),
            ];
            let (_, _, bytes) = http.get_bytes(url, &bili_cli::http::header_pairs_owned(&headers)).await?;
            if bytes.len() < 64 {
                return Err(anyhow!("封面图过小"));
            }
            if let Some(parent) = std::path::Path::new(dest).parent() {
                std::fs::create_dir_all(parent)?;
            }
            std::fs::write(dest, bytes)?;
        }
        Commands::Login => {
            authenticate(&reporter, cli.guest, true).await?;
        }
        Commands::Info { target } => {
            let kind = cli.kind.as_deref();
            let mut result = inspect(target, &api, cli.max_pages, kind).await?;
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
                return Err(anyhow!("请提供输入: {command} <目标>"));
            }
            if !cli.dry_run {
                let _ = authenticate(&reporter, cli.guest, true).await?;
            }
            let mut refs = Vec::new();
            for input in targets {
                reporter.info(format!("解析 {command}: {input}"));
                let kind = if cli.kind.is_some() {
                    cli.kind.as_deref().unwrap()
                } else {
                    detect_kind(input)
                };
                refs.extend(resolve(&api, input, cli.max_pages, kind).await?);
            }
            if refs.is_empty() {
                return Err(anyhow!("没有解析到任何视频"));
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
    }
    let _ = tmp_dir();
    Ok(())
}

#[tokio::main]
async fn main() {
    if let Err(e) = run().await {
        let msg = format!("{e:#}");
        // 尽量沿用 --json 输出协议；解析失败时仍输出 error 事件。
        let json_mode = std::env::args().any(|a| a == "--json");
        if json_mode {
            let mut out = std::io::stdout().lock();
            let _ = serde_json::to_writer(&mut out, &json!({ "type": "error", "message": msg }));
            let _ = std::io::Write::write_all(&mut out, b"\n");
        } else {
            eprintln!("[error] {msg}");
        }
        std::process::exit(1);
    }
}
