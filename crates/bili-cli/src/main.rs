use anyhow::Result;
use serde_json::json;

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

async fn run() -> Result<()> {
    // 兼容 GUI 传入的多字符短选项 -dc（clap 原生只支持单字符 short）。
    let raw_args: Vec<String> = std::env::args_os()
        .map(|a| {
            if a == "-dc" {
                "--codec".to_string()
            } else {
                a.to_string_lossy().into_owned()
            }
        })
        .collect();
    bili_cli::runtime::run_with_args(raw_args, None).await
}
