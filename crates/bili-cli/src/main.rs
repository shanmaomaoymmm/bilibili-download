use anyhow::Result;
use serde_json::json;

/// Linux tar.gz 绿色版：exe 同级的 lib/ 存在时，把包内依赖前置到环境变量。
/// deb/rpm 与开发构建没有 lib/，此函数直接返回，行为完全不变。
#[cfg(target_os = "linux")]
fn setup_portable_env() {
    use std::path::{Path, PathBuf};

    fn prepend_path_env(key: &str, dir: &Path) {
        let mut values = vec![dir.to_path_buf()];
        if let Some(old) = std::env::var_os(key) {
            values.extend(std::env::split_paths(&old));
        }
        if let Ok(joined) = std::env::join_paths(values) {
            std::env::set_var(key, joined);
        }
    }

    if std::env::var_os("BILI_PORTABLE_ENV").is_some() {
        return;
    }
    let exe = match std::env::current_exe() {
        Ok(p) => p,
        Err(_) => return,
    };
    let root = match exe.parent() {
        Some(p) => p.to_path_buf(),
        None => return,
    };
    if !root.join("lib").is_dir() {
        return;
    }

    prepend_path_env("LD_LIBRARY_PATH", &root.join("lib"));
    prepend_path_env("GST_PLUGIN_PATH", &root.join("lib/gstreamer-1.0"));
    // 未设置时补回 GLib 默认数据目录，再前置包内 share，避免丢掉系统数据。
    if std::env::var_os("XDG_DATA_DIRS").is_none() {
        std::env::set_var("XDG_DATA_DIRS", "/usr/local/share:/usr/share");
    }
    prepend_path_env("XDG_DATA_DIRS", &root.join("share"));
    std::env::set_var("GSETTINGS_SCHEMA_DIR", root.join("share/glib-2.0/schemas"));
    std::env::set_var("SSL_CERT_FILE", root.join("etc/ssl/certs/ca-certificates.crt"));

    let cache_home = std::env::var_os("HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|| root.clone());
    let registry = cache_home.join(".cache/bili-dl/gstreamer-registry");
    if let Some(parent) = registry.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    std::env::set_var("GST_REGISTRY", &registry);
    std::env::set_var("BILI_PORTABLE_ENV", "1");
}

#[tokio::main]
async fn main() {
    #[cfg(target_os = "linux")]
    setup_portable_env();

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
