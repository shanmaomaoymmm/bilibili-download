//! XP/Vista 专用的同步 HTTPS 客户端（std::net::TcpStream + rustls）。
//!
//! 为什么不用 reqwest/tokio：hyper-util 的 connect 用 socket2::Socket::new(...)，
//! 在 XP/Vista 上通过 WSASocketW(WSA_FLAG_OVERLAPPED) 建 socket 会报
//! WSAEINVAL(10022)，导致所有出站 HTTPS（解析链接、下载 API）失败；
//! 而 std::net::TcpStream（内部走成熟的 Winsock 路径）在这些系统上可用
//! ——compat_http.rs 的 TcpListener 已证明。本模块只做下载器需要的最小 GET：
//! 明文 HTTP/1.1 + rustls TLS + webpki-roots 校验，支持重定向与 chunked。
//!
//! 只在 Windows build < 7600（XP/Vista）启用；Win7+ / Linux / macOS 仍走 reqwest。

use anyhow::{anyhow, Result};
use reqwest::header::{HeaderMap, HeaderName, HeaderValue};
use rustls::pki_types::ServerName;
use rustls::{ClientConfig, ClientConnection, RootCertStore};
use std::io::{Cursor, Read, Write};
use std::net::{TcpStream, ToSocketAddrs};
use std::sync::Arc;
use std::time::Duration;

use crate::http::UA;

/// 把一段（可能含多个 TLS 记录的）字节全部喂给 rustls。
/// 关键：ClientConnection::read_tls 每次只消费一个记录，必须循环直到输入耗尽，
/// 否则 TCP 一次 read 里的后续记录会被丢弃，导致响应体截断（XP 上 TCP 合并记录很常见）。
fn feed_tls(conn: &mut ClientConnection, data: &[u8]) -> Result<()> {
    let mut cursor = Cursor::new(data);
    while cursor.position() < data.len() as u64 {
        let n = conn.read_tls(&mut cursor)?;
        if n == 0 {
            break;
        }
        conn.process_new_packets()
            .map_err(|e| anyhow!("处理 TLS 记录失败: {e}"))?;
    }
    Ok(())
}

fn tls_config() -> Result<Arc<ClientConfig>> {
    let provider = Arc::new(rustls::crypto::ring::default_provider());
    let mut roots = RootCertStore::empty();
    roots.extend(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
    let cfg = ClientConfig::builder_with_provider(provider)
        .with_safe_default_protocol_versions()?
        .with_root_certificates(roots)
        .with_no_client_auth();
    Ok(Arc::new(cfg))
}

/// 把 rustls 连接与 TcpStream 泵数据的辅助：完成一次握手（conn 变 ready）。
fn handshake(conn: &mut ClientConnection, stream: &mut TcpStream) -> Result<()> {
    let mut tls_buf = vec![0u8; 16 * 1024];
    loop {
        if conn.is_handshaking() {
            if conn.wants_write() {
                let cap = tls_buf.len();
                let written = {
                    let mut out = tls_buf.as_mut_slice();
                    conn.write_tls(&mut out)?;
                    cap - out.len()
                };
                stream.write_all(&tls_buf[..written])?;
            }
            if conn.wants_read() {
                let n = stream.read(&mut tls_buf)?;
                if n == 0 {
                    return Err(anyhow!("TLS 握手期间连接被关闭"));
                }
                feed_tls(conn, &tls_buf[..n])
                    .map_err(|e| anyhow!("TLS 握手失败: {e}"))?;
            }
        } else {
            return Ok(());
        }
    }
}

/// 从 rustls 连接排空已解密的明文，泵 TLS 记录，直到拿到完整 HTTP 响应或 socket EOF。
fn read_plaintext(conn: &mut ClientConnection, stream: &mut TcpStream) -> Result<Vec<u8>> {
    let mut tls_buf = vec![0u8; 16 * 1024];
    let mut plain = Vec::new();
    let mut chunk = vec![0u8; 16 * 1024];
    fn drain(conn: &mut ClientConnection, chunk: &mut [u8], plain: &mut Vec<u8>) -> Result<()> {
        loop {
            let n = match conn.reader().read(chunk) {
                Ok(0) => break,
                Ok(n) => n,
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => break,
                Err(e) => return Err(anyhow!("读取 TLS 明文失败: {e}")),
            };
            plain.extend_from_slice(&chunk[..n]);
        }
        Ok(())
    }
    loop {
        drain(conn, &mut chunk, &mut plain)?;
        if conn.wants_write() {
            let cap = tls_buf.len();
            let written = {
                let mut out = tls_buf.as_mut_slice();
                conn.write_tls(&mut out)?;
                cap - out.len()
            };
            stream.write_all(&tls_buf[..written])?;
        }
        let n = stream.read(&mut tls_buf)?;
        if n == 0 {
            break;
        }
        feed_tls(conn, &tls_buf[..n])
            .map_err(|e| anyhow!("读取响应 TLS 记录失败: {e}"))?;
    }
    drain(conn, &mut chunk, &mut plain)?;
    Ok(plain)
}

/// 写明文请求体：交给 rustls 加密后写入 socket。
fn write_plaintext(conn: &mut ClientConnection, stream: &mut TcpStream, data: &[u8]) -> Result<()> {
    conn.writer().write_all(data)?;
    let mut tls_buf = vec![0u8; 16 * 1024];
    loop {
        let cap = tls_buf.len();
        let written = {
            let mut out = tls_buf.as_mut_slice();
            conn.write_tls(&mut out)?;
            cap - out.len()
        };
        if written == 0 {
            break;
        }
        stream.write_all(&tls_buf[..written])?;
    }
    Ok(())
}

/// 解析 chunked 编码。
fn dechunk(body: &[u8]) -> Result<Vec<u8>> {
    let mut out = Vec::new();
    let mut pos = 0;
    while pos < body.len() {
        // 找到行尾
        let line_end = body[pos..]
            .windows(2)
            .position(|w| w == b"\r\n")
            .map(|i| pos + i)
            .ok_or_else(|| anyhow!("chunked 格式错误：缺少行尾"))?;
        let size_str = std::str::from_utf8(&body[pos..line_end])
            .map_err(|_| anyhow!("chunked 大小非法"))?;
        let size = usize::from_str_radix(size_str.split(';').next().unwrap_or("").trim(), 16)
            .map_err(|_| anyhow!("chunked 大小非法: {size_str}"))?;
        pos = line_end + 2;
        if size == 0 {
            break;
        }
        if pos + size > body.len() {
            return Err(anyhow!("chunked 数据不完整"));
        }
        out.extend_from_slice(&body[pos..pos + size]);
        pos += size + 2; // 跳过数据后的 \r\n
    }
    Ok(out)
}

/// 连到 host:port 并完成 TLS 握手：遍历所有解析出的 IPv4，任一连通即返回。
/// XP 虚拟机上 DNS 常返回多个 CDN IP，部分不通（10060），必须逐个尝试。
fn connect_tls(host: &str, port: u16, timeout_secs: u64) -> Result<(TcpStream, ClientConnection)> {
    let addrs: Vec<std::net::SocketAddr> = (host, port)
        .to_socket_addrs()?
        .filter(|a| a.is_ipv4())
        .collect();
    if addrs.is_empty() {
        return Err(anyhow!("{host} 未解析出 IPv4 地址"));
    }
    // 单 IP 连接超时缩短：不通的 IP 快速跳过，避免整体 25s+ 挂起。
    let per_ip = Duration::from_secs(timeout_secs.min(8));
    let mut last_err = String::new();
    for addr in addrs {
        let stream = match TcpStream::connect_timeout(&addr, per_ip) {
            Ok(s) => s,
            Err(e) => {
                last_err = format!("{addr}: {e}");
                continue;
            }
        };
        let _ = stream.set_read_timeout(Some(Duration::from_secs(timeout_secs)));
        let _ = stream.set_write_timeout(Some(Duration::from_secs(timeout_secs)));
        let sn = match ServerName::try_from(host.to_string()) {
            Ok(s) => s,
            Err(_) => return Err(anyhow!("非法的 TLS 服务器名: {host}")),
        };
        let mut conn = ClientConnection::new(tls_config()?, sn)?;
        let mut stream = stream;
        match handshake(&mut conn, &mut stream) {
            Ok(_) => return Ok((stream, conn)),
            Err(e) => {
                last_err = format!("{addr} TLS: {e}");
                continue;
            }
        }
    }
    Err(anyhow!("连接 {host}:{port} 失败（已尝试所有 IPv4）: {last_err}"))
}

/// 单次同步 HTTPS GET。返回 (状态码, 响应头, 响应体)。
pub(crate) fn get(
    url: &str,
    headers: &[(String, String)],
    timeout_secs: u64,
) -> Result<(u16, HeaderMap, Vec<u8>)> {
    let parsed = url::Url::parse(url)?;
    let scheme = parsed.scheme();
    if scheme != "https" {
        return Err(anyhow!("legacy HTTP 仅支持 https，收到 {scheme}"));
    }
    let host = parsed
        .host_str()
        .ok_or_else(|| anyhow!("URL 缺少主机名"))?;
    let port = parsed.port_or_known_default().unwrap_or(443);

    // DNS + TCP connect + TLS（std::net 在 XP 可用），遍历所有 IPv4。
    let (mut stream, mut conn) = connect_tls(host, port, timeout_secs)?;

    // 组装请求。path 含 query。
    let mut path = parsed.path().to_string();
    if let Some(q) = parsed.query() {
        path.push('?');
        path.push_str(q);
    }
    let mut req = format!("GET {path} HTTP/1.1\r\nHost: {host}\r\n");
    for (k, v) in headers {
        req.push_str(k);
        req.push_str(": ");
        req.push_str(v);
        req.push_str("\r\n");
    }
    if !headers.iter().any(|(k, _)| k.eq_ignore_ascii_case("user-agent")) {
        req.push_str("User-Agent: ");
        req.push_str(UA);
        req.push_str("\r\n");
    }
    req.push_str("Connection: close\r\n\r\n");
    write_plaintext(&mut conn, &mut stream, req.as_bytes())?;

    let mut plain = read_plaintext(&mut conn, &mut stream)?;

    // 拆分头部与响应体
    let sep = plain
        .windows(4)
        .position(|w| w == b"\r\n\r\n")
        .ok_or_else(|| {
            let preview = String::from_utf8_lossy(&plain[..plain.len().min(160)]);
            anyhow!("HTTP 响应缺少头部分隔符(len={}, head={:?})", plain.len(), preview)
        })?;
    let head = String::from_utf8_lossy(&plain[..sep]).to_string();
    let body_start = sep + 4;
    let mut status = 0u16;
    let mut resp_headers = HeaderMap::new();
    let mut is_chunked = false;
    for (i, line) in head.split("\r\n").enumerate() {
        if i == 0 {
            let mut parts = line.split_whitespace();
            parts.next();
            status = parts
                .next()
                .and_then(|s| s.parse().ok())
                .ok_or_else(|| anyhow!("HTTP 状态行非法: {line}"))?;
            continue;
        }
        if let Some((k, v)) = line.split_once(':') {
            if k.eq_ignore_ascii_case("transfer-encoding") && v.to_ascii_lowercase().contains("chunked") {
                is_chunked = true;
            }
            if let (Ok(name), Ok(value)) = (
                HeaderName::from_bytes(k.trim().as_bytes()),
                HeaderValue::from_str(v.trim()),
            ) {
                resp_headers.append(name, value);
            }
        }
    }

    let raw_body = plain.split_off(body_start.min(plain.len()));
    let body = if is_chunked { dechunk(&raw_body)? } else { raw_body };
    // 可选诊断：老系统网络排障时设置 BILI_LEGACY_HTTP_DEBUG=1 即可看到每次 GET 概要。
    if std::env::var_os("BILI_LEGACY_HTTP_DEBUG").is_some() {
        eprintln!("[legacy-http] status={status} url={url} body_len={}", body.len());
    }
    Ok((status, resp_headers, body))
}

/// 跟随重定向，返回最终 URL（b23.tv 短链解析用）。同步，最多跳 10 次。
pub(crate) fn final_url(url: &str, timeout_secs: u64) -> Result<String> {
    let mut current = url.to_string();
    for _ in 0..10 {
        let parsed = url::Url::parse(&current)?;
        let host = parsed.host_str().ok_or_else(|| anyhow!("URL 缺少主机名"))?.to_string();
        let port = parsed.port_or_known_default().unwrap_or(443);
        let mut path = parsed.path().to_string();
        if let Some(q) = parsed.query() {
            path.push('?');
            path.push_str(q);
        }
        let (mut stream, mut conn) = connect_tls(&host, port, timeout_secs)?;
        let req = format!(
            "GET {path} HTTP/1.1\r\nHost: {host}\r\nUser-Agent: {UA}\r\nAccept: */*\r\nConnection: close\r\n\r\n"
        );
        write_plaintext(&mut conn, &mut stream, req.as_bytes())?;
        let plain = read_plaintext(&mut conn, &mut stream)?;
        let text = String::from_utf8_lossy(&plain);
        let head_end = text.find("\r\n\r\n").unwrap_or(text.len());
        let head = &text[..head_end];
        let status_line = head.lines().next().unwrap_or("");
        let code: u16 = status_line
            .split_whitespace()
            .nth(1)
            .and_then(|s| s.parse().ok())
            .unwrap_or(0);
        if matches!(code, 301 | 302 | 303 | 307 | 308) {
            if let Some(loc) = head.lines().find_map(|l| {
                let l = l.trim_end_matches('\r');
                l.strip_prefix("location:").or_else(|| l.strip_prefix("Location:"))
            }) {
                let loc = loc.trim();
                current = if loc.starts_with("http") {
                    loc.to_string()
                } else {
                    let base = url::Url::parse(&current)?;
                    base.join(loc)?.to_string()
                };
                continue;
            }
        }
        return Ok(current);
    }
    Err(anyhow!("重定向次数过多: {url}"))
}
