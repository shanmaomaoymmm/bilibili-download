//! compat 专用本机 HTTP 服务（std::net 阻塞后端）。
//!
//! 为什么不用 axum/tokio 监听：XP 上 tokio/mio 的 Winsock 路径在 bind/from_std
//! 分别触发 WSAEPROTONOSUPPORT(10041) / WSAEINVAL(10022)，而 std::net 可用。
//! 这里只实现 compat 前端实际需要的四个端点，命令仍交给 NativeRuntime 执行，
//! 事件仍来自 WebState 的广播通道，协议与 axum 版完全一致。

use anyhow::{Context, Result};
use serde_json::{json, Value};
use std::io::{self, BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Component, Path as FsPath};
use std::sync::Arc;
use std::time::Duration;
use tokio::runtime::Handle;
use tokio::sync::broadcast::{self, Sender};

use crate::config::load_config;
use crate::paths::{resolve_path, web_dir};
use crate::web::{mime_for, NativeRuntime};

struct Request {
    method: String,
    target: String,
    body: String,
}

/// 服务线程：每条连接一个线程；SSE 连接会一直保持，浏览器关闭后自然退出。
pub(crate) fn serve_std(
    listener: TcpListener,
    events: Sender<String>,
    runtime: Arc<NativeRuntime>,
    handle: Handle,
) -> Result<()> {
    for stream in listener.incoming() {
        match stream {
            Ok(stream) => {
                let events = events.clone();
                let runtime = runtime.clone();
                let handle = handle.clone();
                std::thread::Builder::new()
                    .name("bili-compat-http".into())
                    .spawn(move || {
                        let _ = handle_connection(stream, events, runtime, handle);
                    })
                    .ok();
            }
            Err(err) => {
                // 单条 accept 失败不应终止服务；短暂等待避免忙循环。
                if cfg!(debug_assertions) {
                    eprintln!("[compat-http] accept failed: {err}");
                }
                std::thread::sleep(Duration::from_millis(50));
            }
        }
    }
    Ok(())
}

fn handle_connection(
    mut stream: TcpStream,
    events: Sender<String>,
    runtime: Arc<NativeRuntime>,
    handle: Handle,
) -> Result<()> {
    let req = match read_request(&mut stream) {
        Ok(Some(req)) => req,
        Ok(None) => return Ok(()),
        Err(err) => return Err(err).context("解析 compat HTTP 请求失败"),
    };
    let path = path_only(&req.target);

    if path == "/api/events" && req.method == "GET" {
        return serve_events(&mut stream, events.subscribe());
    }

    if path == "/api/session" && req.method == "GET" {
        let body = json!({
            "firstRun": false,
            "authenticated": true,
            "local": true,
            "expiresAt": null,
            "webAuthnAvailable": false,
        })
        .to_string();
        return write_response(&mut stream, "200 OK", "application/json; charset=utf-8", body.as_bytes());
    }

    if path == "/api/compat/invoke" && req.method == "POST" {
        return serve_invoke(&mut stream, &req.body, runtime, handle);
    }

    if let Some(rel) = path.strip_prefix("/files/") {
        return serve_download(&mut stream, rel);
    }

    serve_static(&mut stream, path)
}

fn read_request(stream: &mut TcpStream) -> io::Result<Option<Request>> {
    stream.set_read_timeout(Some(Duration::from_secs(15)))?;
    let mut reader = BufReader::new(stream.try_clone()?);
    let mut first = String::new();
    if reader.read_line(&mut first)? == 0 {
        return Ok(None);
    }
    let mut parts = first.split_whitespace();
    let method = parts.next().unwrap_or("").to_string();
    let target = parts.next().unwrap_or("/").to_string();
    if method.is_empty() || target.is_empty() {
        return Err(io::Error::new(io::ErrorKind::InvalidData, "bad request line"));
    }

    let mut content_length = 0usize;
    loop {
        let mut line = String::new();
        if reader.read_line(&mut line)? == 0 {
            break;
        }
        if line == "\r\n" || line == "\n" {
            break;
        }
        if let Some((name, value)) = line.split_once(':') {
            if name.eq_ignore_ascii_case("content-length") {
                content_length = value.trim().parse().unwrap_or(0);
            }
        }
    }

    let mut body = String::new();
    if content_length > 0 {
        let mut buf = vec![0u8; content_length.min(16 * 1024 * 1024)];
        reader.read_exact(&mut buf)?;
        body = String::from_utf8_lossy(&buf).into_owned();
    }
    Ok(Some(Request { method, target, body }))
}

fn path_only(target: &str) -> &str {
    target.split('?').next().unwrap_or("/")
}

fn percent_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(h), Some(l)) = (hex(bytes[i + 1]), hex(bytes[i + 2])) {
                out.push(h * 16 + l);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn hex(c: u8) -> Option<u8> {
    match c {
        b'0'..=b'9' => Some(c - b'0'),
        b'a'..=b'f' => Some(c - b'a' + 10),
        b'A'..=b'F' => Some(c - b'A' + 10),
        _ => None,
    }
}

fn serve_static(stream: &mut TcpStream, path: &str) -> Result<()> {
    let root = web_dir();
    let rel = percent_decode(path.trim_start_matches('/'));
    let mut file = if rel.is_empty() {
        root.join("index.html")
    } else {
        root.join(rel)
    };
    if !file.is_file() {
        file = root.join("index.html");
    }
    if !file.is_file() {
        return write_response(
            stream,
            "404 Not Found",
            "text/plain; charset=utf-8",
            "Web 前端资源缺失，请先构建桌面前端".as_bytes(),
        );
    }
    let mime = mime_for(&file);
    let bytes = std::fs::read(&file).context("读取前端静态资源失败")?;
    write_response(stream, "200 OK", mime, &bytes)
}

fn serve_download(stream: &mut TcpStream, rel: &str) -> Result<()> {
    let rel = percent_decode(rel);
    let rel_path = FsPath::new(&rel);
    if rel_path.is_absolute()
        || rel_path.components().any(|c| {
            matches!(c, Component::ParentDir | Component::RootDir | Component::Prefix(_))
        })
    {
        return write_response(stream, "400 Bad Request", "text/plain; charset=utf-8", "非法路径".as_bytes());
    }
    let cfg = load_config().context("读取下载配置失败")?;
    let full = resolve_path(&cfg.download_dir).join(rel_path);
    if !full.is_file() {
        return write_response(stream, "404 Not Found", "text/plain; charset=utf-8", "文件不存在".as_bytes());
    }
    let mime = mime_for(&full);
    let bytes = std::fs::read(&full).context("读取下载文件失败")?;
    write_response(stream, "200 OK", mime, &bytes)
}

fn serve_invoke(
    stream: &mut TcpStream,
    body: &str,
    runtime: Arc<NativeRuntime>,
    handle: Handle,
) -> Result<()> {
    let payload: Value = match serde_json::from_str(body) {
        Ok(v) => v,
        Err(err) => {
            let text = json!({ "ok": false, "error": format!("非法请求 JSON: {err}") }).to_string();
            return write_response(stream, "400 Bad Request", "application/json; charset=utf-8", text.as_bytes());
        }
    };
    let cmd = payload.get("cmd").and_then(Value::as_str).unwrap_or("");
    let args = payload.get("args").cloned().unwrap_or_else(|| json!({}));
    let result = handle.block_on(runtime.invoke(cmd, &args));
    let text = match result {
        Ok(data) => json!({ "ok": true, "data": data }).to_string(),
        Err(err) => json!({ "ok": false, "error": format!("{err:#}") }).to_string(),
    };
    write_response(stream, "200 OK", "application/json; charset=utf-8", text.as_bytes())
}

fn serve_events(stream: &mut TcpStream, mut rx: broadcast::Receiver<String>) -> Result<()> {
    stream.write_all(
        b"HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-cache\r\nConnection: keep-alive\r\n\r\n: connected\r\n\r\n",
    )?;
    stream.flush()?;
    loop {
        match rx.try_recv() {
            Ok(msg) => {
                stream.write_all(format!("data: {msg}\n\n").as_bytes())?;
                stream.flush()?;
            }
            Err(broadcast::error::TryRecvError::Empty) => {
                std::thread::sleep(Duration::from_millis(50));
            }
            Err(broadcast::error::TryRecvError::Lagged(_)) => continue,
            Err(broadcast::error::TryRecvError::Closed) => break,
        }
    }
    Ok(())
}

fn write_response(stream: &mut TcpStream, status: &str, content_type: &str, body: &[u8]) -> Result<()> {
    let head = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
        body.len()
    );
    stream.write_all(head.as_bytes())?;
    stream.write_all(body)?;
    stream.flush()?;
    Ok(())
}
