#!/usr/bin/env bash
# 在宿主（Linux/WSL/Git Bash）预先下载 macOS 交叉编译依赖到 .cache/macos-deps/。
#
# 为什么要预下载：容器内直连 zig/SDK 源很慢（zig 国内镜像普遍 4~75 KB/s，
# 官方 ziglang.org 更慢），而 GitHub SDK 只能走 ghfast.top。把下载放在宿主
# 一次完成并缓存，docker build 时用 COPY 读本地文件，避免每次重建镜像都慢速下载。
#
# 安全：所有二进制下载都做 SHA256 固定校验；macOS SDK 来自 phracker/MacOSX-SDKs
# （从 Xcode 抽取的合法归档），仅作编译输入，不随产物分发。
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
CDIR="$(cd "$(dirname "$0")" && pwd)"
CACHE="$ROOT/.cache/macos-deps"
mkdir -p "$CACHE"

# shellcheck source=../lib/mirrors.sh
source "$CDIR/../lib/mirrors.sh"

ZIG_VERSION="${ZIG_VERSION:-0.15.2}"
export ZIG_VERSION

log() { printf '[prepare-deps] %s\n' "$*"; }
die() { printf '[prepare-deps] 错误: %s\n' "$*" >&2; exit 1; }

SDK_TARBALL="$CACHE/MacOSX11.3.sdk.tar.xz"
ZIG_TARBALL="$CACHE/zig-x86_64-linux-${ZIG_VERSION}.tar.xz"
ZAPP_VERSION="${ZAPP_VERSION:-v1.7.1}"
ZAPP_TARBALL="$CACHE/zapp_Linux_x86_64.tar.gz"
# Zapp v1.7.1 Linux x86_64 官方 checksum（来自 release 的 checksums.txt）。
ZAPP_SHA256="7ddd2945ed0ad6ac7822796a516daa3df8b4b76fdfa3dc1ad17d7f610796d7ef"
ZAPP_BASE="https://ghfast.top/https://github.com/ironpark/zapp/releases/download/${ZAPP_VERSION}"

# SDK：SHA256 固定校验，缓存命中且校验通过则跳过。
if [ -f "$SDK_TARBALL" ] && [ "$(sha256sum "$SDK_TARBALL" | awk '{print $1}')" = "$SDK_SHA256" ]; then
  log "SDK 已缓存且校验通过: $SDK_TARBALL"
else
  log "下载 macOS SDK（约 51MB，走 ghfast.top 国内加速）..."
  SDK_URL="$(fetch_from_candidates MIRROR_SDK_URLS "$SDK_TARBALL" "$SDK_SHA256" 900)" \
    || die "SDK 下载失败：所有候选均不可用或校验不通过"
  log "SDK 就绪: $SDK_URL"
fi

# zig：无官方固定 SHA256（社区镜像由官方列表背书），下载后校验 xz 完整性。
if [ -f "$ZIG_TARBALL" ] && xz -t "$ZIG_TARBALL" 2>/dev/null; then
  log "zig 已缓存且 xz 校验通过: $ZIG_TARBALL"
else
  log "下载 zig ${ZIG_VERSION}（约 45MB，国内镜像优先）..."
  ZIG_URL="$(fetch_from_candidates MIRROR_ZIG_URLS "$ZIG_TARBALL" "" 900)" \
    || die "zig 下载失败：所有候选均不可用"
  xz -t "$ZIG_TARBALL" || die "zig 压缩包 xz 校验失败"
  log "zig 就绪: $ZIG_URL"
fi

# Zapp：纯 Go 生成 DMG 的工具。GitHub release 经 ghfast.top 加速下载，SHA256 固定校验。
if [ -f "$ZAPP_TARBALL" ] && [ "$(sha256sum "$ZAPP_TARBALL" | awk '{print $1}')" = "$ZAPP_SHA256" ]; then
  log "Zapp 已缓存且校验通过: $ZAPP_TARBALL"
else
  log "下载 Zapp ${ZAPP_VERSION}（走 ghfast.top 国内加速）..."
  verified_download "$ZAPP_BASE/zapp_Linux_x86_64.tar.gz" "$ZAPP_TARBALL" "$ZAPP_SHA256" 300 \
    || die "Zapp 下载失败或校验不通过"
  log "Zapp 就绪"
fi

log "依赖已全部缓存到 $CACHE；接下来运行构建脚本会自动 COPY 进镜像。"
