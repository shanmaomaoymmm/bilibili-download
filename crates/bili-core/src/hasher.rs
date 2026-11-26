use anyhow::Result;
use sha2::{Digest, Sha256};
use std::fs::File;
use std::io::{self, Read};

/// 计算文件的 SHA-256（流式，避免大文件占用内存）。
pub fn sha256_file(path: &str) -> Result<String> {
    let mut file = File::open(path)?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 1024 * 1024];
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 { break; }
        hasher.update(&buf[..n]);
    }
    Ok(hex::encode(hasher.finalize()))
}

/// 校验文件存在且大小合理。
pub fn validate_file(path: &str, min_bytes: u64) -> io::Result<u64> {
    let meta = std::fs::metadata(path)?;
    if meta.len() < min_bytes {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            format!("文件过小: {} bytes", meta.len()),
        ));
    }
    Ok(meta.len())
}
