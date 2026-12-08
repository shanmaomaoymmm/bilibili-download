use std::path::{Path, PathBuf};

/// macOS .app 内的 CLI：数据根目录放在 ~/Library/Application Support，
/// 不写进已签名的 bundle；开发期仍沿用仓库根目录。
#[cfg(target_os = "macos")]
fn macos_data_root() -> PathBuf {
    let home = std::env::var_os("HOME")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("/tmp"));
    let root = home
        .join("Library")
        .join("Application Support")
        .join("com.bilidler.qisato");
    let _ = std::fs::create_dir_all(&root);
    root
}

#[cfg(target_os = "macos")]
fn in_app_bundle() -> bool {
    std::env::current_exe()
        .ok()
        .and_then(|exe| exe.parent().map(Path::to_path_buf))
        .map(|dir| {
            dir.file_name().and_then(|s| s.to_str()) == Some("MacOS")
                && dir
                    .parent()
                    .and_then(|p| p.file_name())
                    .and_then(|s| s.to_str())
                    == Some("Contents")
        })
        .unwrap_or(false)
}

/// 定位项目根：开发期以 pnpm-workspace.yaml 为标记，发布包以 bili-dl.json 为标记，
/// 兜底查找带 [workspace] 的 Cargo.toml。
pub fn project_root() -> PathBuf {
    // 进程内宿主（鸿蒙 NAPI）把应用私有 filesDir 注入到这里，
    // 避免沙箱里找不到 bili-dl.json / pnpm-workspace.yaml 后回退到不可写目录。
    if let Ok(dir) = std::env::var("BILI_DATA_DIR") {
        let root = PathBuf::from(dir);
        let _ = std::fs::create_dir_all(&root);
        return root;
    }

    #[cfg(target_os = "macos")]
    if in_app_bundle() {
        return macos_data_root();
    }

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

/// GUI 专属偏好（界面语言、主题、主题色等）单独存放，避免与 CLI 配置互相覆盖。
pub fn gui_config_file() -> PathBuf {
    data_dir().join("config.gui.json")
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
    #[cfg(target_os = "macos")]
    let candidates: Vec<PathBuf> = {
        // .app 内 CLI 位于 Contents/MacOS/bili-dl，前端放在 Contents/Resources/web。
        let bundle_web = std::env::current_exe()
            .ok()
            .and_then(|exe| exe.parent().and_then(|d| d.parent()).map(|d| d.to_path_buf()))
            .map(|contents| contents.join("Resources").join("web"));
        let mut list = Vec::new();
        if let Some(p) = bundle_web {
            list.push(p);
        }
        list.push(root.join("web"));
        list.push(root.join("apps").join("desktop").join("dist"));
        list
    };
    #[cfg(not(target_os = "macos"))]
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
