#!/usr/bin/env bash
# 为目标架构准备 Debian multiarch 交叉编译环境。
# 用法：在 WSL（Debian trixie）里执行  bash scripts/setup-cross.sh <arch>
#   arch: x64 | i386 | arm64 | armhf | riscv64 | loongarch64
set -uo pipefail

ARCH="${1:-}"
export PATH="$HOME/.cargo/bin:$HOME/.npm-global/bin:/usr/local/bin:/usr/bin:/bin"

case "$ARCH" in
  i386)        DEB_ARCH=i386;       GCC=gcc-i686-linux-gnu;          GXX=g++-i686-linux-gnu;          RUST=i686-unknown-linux-gnu;             PKGDIR=/usr/lib/i386-linux-gnu/pkgconfig ;;
  arm64)       DEB_ARCH=arm64;      GCC=gcc-aarch64-linux-gnu;       GXX=g++-aarch64-linux-gnu;       RUST=aarch64-unknown-linux-gnu;          PKGDIR=/usr/lib/aarch64-linux-gnu/pkgconfig ;;
  armhf)       DEB_ARCH=armhf;      GCC=gcc-arm-linux-gnueabihf;     GXX=g++-arm-linux-gnueabihf;     RUST=armv7-unknown-linux-gnueabihf;      PKGDIR=/usr/lib/arm-linux-gnueabihf/pkgconfig ;;
  riscv64)     DEB_ARCH=riscv64;    GCC=gcc-riscv64-linux-gnu;       GXX=g++-riscv64-linux-gnu;       RUST=riscv64gc-unknown-linux-gnu;        PKGDIR=/usr/lib/riscv64-linux-gnu/pkgconfig ;;
  loongarch64) DEB_ARCH=loong64;    GCC=gcc-loongarch64-linux-gnu;   GXX=g++-loongarch64-linux-gnu;   RUST=loongarch64-unknown-linux-gnu;      PKGDIR=/usr/lib/loongarch64-linux-gnu/pkgconfig ;;
  *) echo "用法: bash setup-cross.sh <x64|i386|arm64|armhf|riscv64|loongarch64>"; exit 1 ;;
esac

echo "=== [$ARCH] 添加 foreign 架构 $DEB_ARCH ==="
sudo dpkg --add-architecture "$DEB_ARCH"

# loong64 由 loong64.github.io 的 Debian 移植源提供（trixie 官方源尚未纳入）
if [ "$ARCH" = loongarch64 ]; then
  KEYRING=/usr/share/keyrings/debian-loong64-archive-keyring.gpg
  if [ ! -f "$KEYRING" ]; then
    curl -fsSL "https://mirrors.loong64.com/debian-loong64-archive-keyring.gpg" | sudo tee "$KEYRING" >/dev/null || \
    curl -fsSL "https://loong64.github.io/repo/debian/debian-loong64-archive-keyring.gpg" | sudo tee "$KEYRING" >/dev/null
    sudo chmod a+r "$KEYRING"
  fi
  echo "deb [arch=loong64 signed-by=$KEYRING] https://loong64.github.io/repo/debian trixie main" | \
    sudo tee "/etc/apt/sources.list.d/cross-${DEB_ARCH}.list" >/dev/null
else
  # USTC 只镜像 amd64 索引，foreign 架构走官方源
  echo "deb [arch=$DEB_ARCH] https://deb.debian.org/debian trixie main" | \
    sudo tee "/etc/apt/sources.list.d/cross-${DEB_ARCH}.list" >/dev/null
fi

echo "=== [$ARCH] apt update ==="
sudo apt-get update -o Acquire::Retries=5 -o Acquire::http::Timeout=120 || true

echo "=== [$ARCH] 安装交叉编译器 ==="
sudo apt-get install -y "$GCC" "$GXX" -o Dpkg::Options::="--force-overwrite" || true

echo "=== [$ARCH] 安装目标架构 GUI 依赖 ==="
sudo apt-get install -y \
  "libwebkit2gtk-4.1-dev:$DEB_ARCH" \
  "libayatana-appindicator3-dev:$DEB_ARCH" \
  "librsvg2-dev:$DEB_ARCH" \
  -o Dpkg::Options::="--force-overwrite" || true

# multiarch 常因 man page 共享文件导致 dpkg 半配置，统一修复
sudo dpkg --configure -a || true
sudo apt-get install -f -y -o Dpkg::Options::="--force-overwrite" || true

echo "=== [$ARCH] 安装 Rust target ==="
rustup target add "$RUST"

echo "=== [$ARCH] 校验 ==="
PKG_CONFIG_ALLOW_CROSS=1 PKG_CONFIG_PATH="$PKGDIR" pkg-config --modversion webkit2gtk-4.1 2>&1 || echo "pkg-config FAILED"
command -v "$GCC" || echo "compiler FAILED"
echo "=== [$ARCH] 环境准备结束 ==="
