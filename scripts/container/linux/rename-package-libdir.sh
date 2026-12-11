#!/usr/bin/env bash
# 将 deb/rpm 内 Tauri 默认生成的 /usr/lib/<productName> 资源目录改名为 /usr/lib/bilidler。
# 包名、版本、依赖、ARCH 等元数据保持不变（Tauri 用同一个 productName 推导目录名与
# 包名，直接改 productName 会连包名一起改掉，因此这里在打包后做目录级修正）。
#
# rpm 不能走「解包 + rpmbuild 重打包」：构建容器固定 x86_64，rpmbuild 对
# i386/aarch64 等 BuildArch 报 “No compatible architectures found for build”。
# 因此 rpm 走 patch-rpm-libdir.py 原位改写头与 cpio，并同步重算摘要。
#
# 用法（在装有 dpkg-deb / python3 的 Linux 环境执行）：
#   rename-package-libdir.sh <package-file> <deb|rpm>
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd -P)"
PKG="$(readlink -f "${1:?缺少包文件路径}")"
FORMAT="${2:?缺少包类型 deb|rpm}"
OLD_DIR="Bilibili Downloader"
NEW_DIR="bilidler"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

case "$FORMAT" in
  deb)
    command -v dpkg-deb >/dev/null || { echo "缺少 dpkg-deb" >&2; exit 1; }
    dpkg-deb -R "$PKG" "$WORK/root"
    if [ -d "$WORK/root/usr/lib/$NEW_DIR" ]; then
      echo "[rename-libdir] deb 已是 $NEW_DIR，跳过"
      exit 0
    fi
    if [ ! -d "$WORK/root/usr/lib/$OLD_DIR" ]; then
      echo "[rename-libdir] deb 中找不到资源目录 usr/lib/$OLD_DIR" >&2
      exit 1
    fi
    mv "$WORK/root/usr/lib/$OLD_DIR" "$WORK/root/usr/lib/$NEW_DIR"
    # 文件被移动后原 md5sums 全部失效，按 Debian 格式（相对根目录、无 ./）重建。
    (
      cd "$WORK/root"
      find . -type f ! -path './DEBIAN/*' -printf '%P\0' | LC_ALL=C sort -z \
        | xargs -0 -r md5sum > DEBIAN/md5sums
    )
    dpkg-deb -b "$WORK/root" "$PKG" >/dev/null
    echo "[rename-libdir] deb 资源目录已改为 usr/lib/$NEW_DIR"
    ;;
  rpm)
    command -v python3 >/dev/null || { echo "缺少 python3" >&2; exit 1; }
    [ -f "$HERE/patch-rpm-libdir.py" ] || { echo "缺少 patch-rpm-libdir.py" >&2; exit 1; }
    python3 "$HERE/patch-rpm-libdir.py" "$PKG"
    ;;
  *)
    echo "不支持的包类型: $FORMAT（仅 deb/rpm）" >&2
    exit 1
    ;;
esac
