use std::path::{Path, PathBuf};

/// 定位项目根：开发期以 pnpm-workspace.yaml 为标记，发布包以 bili-dl.json 为标记，
/// 兜底查找带 [workspace] 的 Cargo.toml。
pub fn project_root() -> PathBuf {
    let mut starts = Vec::new();
    // 优先按 exe 所在目录定位：从任意 cwd 启动（例如 tauri dev 的 cargo run，
    // 或带 bili-dl.json 的临时发布目录）都不能把数据根目录带偏。
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            starts.push(dir.to_path_buf());
        }
    }
    // exe 目录找不到标记时再退回 cwd，兼容直接在项目子目录里跑 CLI。
    if let Ok(cwd) = std::env::current_dir() {
        starts.push(cwd);
    }
    for start in starts {
        let mut dir = start;
        for _ in 0..10 {
            if dir.join("bili-dl.json").is_file()
                || dir.join("pnpm-workspace.yaml").is_file()
                || is_workspace_manifest(&dir.join("Cargo.toml"))
            {
                return dir;
            }
            if !dir.pop() {
                break;
            }
        }
    }
    std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."))
}

fn is_workspace_manifest(path: &Path) -> bool {
    std::fs::read_to_string(path)
        .map(|s| s.contains("[workspace]"))
        .unwrap_or(false)
}

pub fn data_dir() -> PathBuf {
    project_root().join("data")
}

pub fn config_file() -> PathBuf {
    data_dir().join("config.json")
}

pub fn cookie_file() -> PathBuf {
    data_dir().join("cookies.json")
}

pub fn state_file() -> PathBuf {
    data_dir().join("state.json")
}

/// WebAuthn 凭据库：公钥凭据独立存放，CLI 与桌面端共用同一份，便于撤销令牌。
pub fn webauthn_file() -> PathBuf {
    data_dir().join("webauthn.json")
}

pub fn tmp_dir() -> PathBuf {
    data_dir().join("tmp")
}

/// Web 远程前端目录：发布包在根目录 web/，开发期直接复用 apps/desktop/dist。
pub fn web_dir() -> PathBuf {
    let root = project_root();
    let candidates = [root.join("web"), root.join("apps").join("desktop").join("dist")];
    for p in &candidates {
        if p.join("index.html").is_file() {
            return p.clone();
        }
    }
    candidates[0].clone()
}

pub fn ensure_layout() -> std::io::Result<()> {
    std::fs::create_dir_all(data_dir())?;
    std::fs::create_dir_all(tmp_dir())
}

pub fn resolve_path(input: &str) -> PathBuf {
    let p = Path::new(input);
    if p.is_absolute() {
        p.to_path_buf()
    } else {
        project_root().join(p)
    }
}
