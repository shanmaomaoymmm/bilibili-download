//! 系统平台识别：为「关于」卡片提供稳定的平台 ID、显示名称与图标标识。
//!
//! Linux 发行版从 `/etc/os-release` 的 `ID` 字段读取；只识别明确列出的常见发行版，
//! 其余一律显示为 Linux（避免把派生版误标成上游发行版）。

use serde::{Deserialize, Serialize};

/// 平台信息：`icon` 是前端图标映射表的 key，不是字体图标类名。
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PlatformInfo {
    pub id: String,
    pub label: String,
    pub icon: String,
}

impl PlatformInfo {
    fn new(id: &str, label: &str, icon: &str) -> Self {
        Self { id: id.into(), label: label.into(), icon: icon.into() }
    }
}

#[cfg(target_os = "windows")]
pub fn detect() -> PlatformInfo {
    let product = current_windows_product().unwrap_or_default();
    let (id, label, icon) = windows_version_info(current_windows_build(), &product);
    PlatformInfo::new(id, label, icon)
}

/// 读取当前 Windows 的内部版本号；读取失败时返回 0，回退到通用 Windows。
#[cfg(target_os = "windows")]
pub(crate) fn current_windows_build() -> u32 {
    use winreg::enums::HKEY_LOCAL_MACHINE;
    use winreg::RegKey;

    let key = RegKey::predef(HKEY_LOCAL_MACHINE)
        .open_subkey(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion");
    let Ok(key) = key else { return 0 };
    for name in ["CurrentBuild", "CurrentBuildNumber"] {
        if let Ok(value) = key.get_value::<String, _>(name) {
            if let Ok(build) = value.parse::<u32>() {
                return build;
            }
        }
        if let Ok(build) = key.get_value::<u32, _>(name) {
            return build;
        }
    }
    0
}

/// 读取产品名称（如 "Windows 10 Pro"），用于解析内部版本号缺失的旧系统。
#[cfg(target_os = "windows")]
fn current_windows_product() -> Option<String> {
    use winreg::enums::HKEY_LOCAL_MACHINE;
    use winreg::RegKey;

    let key = RegKey::predef(HKEY_LOCAL_MACHINE)
        .open_subkey(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion")
        .ok()?;
    key.get_value::<String, _>("ProductName").ok()
}

/// Windows 内部版本号 → (平台 ID, 显示名, 图标 key)。
/// 顺序很重要：先判定 Server 和 Win11，避免高内部版本的 Server 被当成 Win11。
#[cfg_attr(not(target_os = "windows"), allow(dead_code))]
fn windows_version_info(build: u32, product: &str) -> (&'static str, &'static str, &'static str) {
    let product_lower = product.to_ascii_lowercase();
    if product_lower.contains("server") {
        return ("windows", "Windows Server", "windows");
    }
    if build >= 22000 || product_lower.contains("windows 11") {
        return ("windows11", "Windows 11", "windows11");
    }
    if build >= 10240 || product_lower.contains("windows 10") {
        return ("windows10", "Windows 10", "windows10");
    }
    if build >= 9600 || product_lower.contains("windows 8.1") {
        return ("windows81", "Windows 8.1", "windows8");
    }
    if build >= 9200 || product_lower.contains("windows 8") {
        return ("windows8", "Windows 8", "windows8");
    }
    if build >= 7600 || product_lower.contains("windows 7") {
        return ("windows7", "Windows 7", "windows7");
    }
    if build >= 6000 || product_lower.contains("windows vista") {
        return ("windows", "Windows Vista", "windows");
    }
    ("windows", "Windows", "windows")
}

#[cfg(target_os = "macos")]
pub fn detect() -> PlatformInfo {
    PlatformInfo::new("macos", "macOS", "macos")
}

#[cfg(target_os = "linux")]
pub fn detect() -> PlatformInfo {
    let release = std::fs::read_to_string("/etc/os-release").unwrap_or_default();
    let id = os_release_field(&release, "ID").to_ascii_lowercase();
    match distro(&id) {
        Some((label, icon)) => PlatformInfo::new(&id, label, icon),
        None => PlatformInfo::new("linux", "Linux", "linux"),
    }
}

#[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
pub fn detect() -> PlatformInfo {
    PlatformInfo::new("unknown", "Unknown", "linux")
}

/// 从 os-release 文本中读取简单 `KEY=value` 字段（去掉两侧引号）。
#[cfg_attr(not(target_os = "linux"), allow(dead_code))]
fn os_release_field<'a>(release: &'a str, key: &str) -> &'a str {
    let prefix = format!("{key}=");
    release.lines().find_map(|line| {
        line.trim().strip_prefix(&prefix).map(|v| v.trim().trim_matches('"').trim_matches('\''))
    }).unwrap_or("")
}

/// 已知发行版 → (显示名称, 图标 key)；未收录的发行版返回 None，统一显示 Linux。
#[cfg_attr(not(target_os = "linux"), allow(dead_code))]
fn distro(id: &str) -> Option<(&'static str, &'static str)> {
    Some(match id {
        "ubuntu" => ("Ubuntu Linux", "ubuntu"),
        "debian" | "raspbian" => ("Debian Linux", "debian"),
        "linuxmint" => ("Linux Mint", "linux"),
        "pop" => ("Pop!_OS", "linux"),
        "elementary" => ("elementary OS", "linux"),
        "zorin" => ("Zorin OS", "linux"),
        "fedora" => ("Fedora Linux", "fedora"),
        "arch" | "archlinux" => ("Arch Linux", "arch"),
        "manjaro" => ("Manjaro Linux", "arch"),
        "centos" => ("CentOS Linux", "centos"),
        "rhel" => ("Red Hat Linux", "redhat"),
        "rocky" => ("Rocky Linux", "redhat"),
        "almalinux" => ("AlmaLinux", "redhat"),
        "oraclelinux" => ("Oracle Linux", "redhat"),
        "opensuse" | "opensuse-leap" | "sles" => ("openSUSE Linux", "opensuse"),
        "suse" => ("SUSE Linux", "suse"),
        "kali" => ("Kali Linux", "linux"),
        "alpine" => ("Alpine Linux", "linux"),
        "void" => ("Void Linux", "linux"),
        "gentoo" => ("Gentoo Linux", "linux"),
        "nixos" => ("NixOS", "linux"),
        "deepin" | "uos" => ("deepin Linux", "linux"),
        _ => return None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_quoted_id() {
        let release = "NAME=\"Ubuntu\"\nID=ubuntu\nVERSION_ID=\"24.04\"\n";
        assert_eq!(os_release_field(release, "ID"), "ubuntu");
        assert_eq!(os_release_field(release, "NAME"), "Ubuntu");
        assert_eq!(os_release_field(release, "MISSING"), "");
    }

    #[test]
    fn known_and_unknown_distros() {
        assert_eq!(distro("ubuntu"), Some(("Ubuntu Linux", "ubuntu")));
        assert_eq!(distro("arch"), Some(("Arch Linux", "arch")));
        assert_eq!(distro("some-unknown"), None);
    }

    #[test]
    fn windows_versions() {
        let cases = [
            (22631, "", ("windows11", "Windows 11", "windows11")),
            (22000, "Windows 11 Pro", ("windows11", "Windows 11", "windows11")),
            (19045, "Windows 10 Pro", ("windows10", "Windows 10", "windows10")),
            (9600, "", ("windows81", "Windows 8.1", "windows8")),
            (9200, "", ("windows8", "Windows 8", "windows8")),
            (7601, "Windows 7 Ultimate", ("windows7", "Windows 7", "windows7")),
            (20348, "Windows Server 2022 Standard", ("windows", "Windows Server", "windows")),
            (0, "", ("windows", "Windows", "windows")),
        ];
        for (build, product, expected) in cases {
            assert_eq!(windows_version_info(build, product), expected, "build={build} product={product}");
        }
    }
}
