#!/usr/bin/env bash
# 手动构造 loongarch64 的 deb 安装包。
# tauri-bundler 不认识 loongarch64 triple（Unexpected target triple），
# 故 deb 用 dpkg-deb 从便携版 tar.gz 的内容手工组装；架构字段用 Debian 官方名 loong64。
set -uo pipefail

VERSION="$(node -p "require('./package.json').version" 2>/dev/null || echo 0.1.0)"
ARCH=loongarch64
DEB_ARCH=loong64
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT" || exit 1
REL="$ROOT/releases"
# 构建暂存目录必须放在真正的 Linux 文件系统上：/work 若为 Windows/NTFS 挂载，
# 目录权限恒为 777 且 chmod 无效，dpkg-deb 会拒绝（control dir bad permissions）。
# 用 /tmp（容器内 ext4）组装，最后把 deb 拷回 releases。
STAGE="${BUILD_STAGE:-/tmp}/.loong-deb-stage"
# 产物文件名用 Debian 平台架构名 loong64（ARCH=loongarch64 仅用于内部工具链标识）。
TGZ="$REL/bili-dl_${VERSION}_linux_${DEB_ARCH}_portable.tar.gz"
APPDIR="bilidler"

[ -f "$TGZ" ] || { echo "找不到便携版: $TGZ；请先运行 package-linux.mjs loongarch64 tgz"; exit 1; }

echo "=== 解压便携版 ==="
rm -rf "$STAGE" && mkdir -p "$STAGE"
tar -xzf "$TGZ" -C "$STAGE"
# 便携包顶层固定为 bilidler；对外入口是脚本，安装版要用 *.bin 真实 ELF。
PAYLOAD="$STAGE/bilidler"

echo "=== 组装 deb 目录树 ==="
DEBROOT="$STAGE/root"
mkdir -p "$DEBROOT/DEBIAN" "$DEBROOT/usr/bin" "$DEBROOT/usr/lib/$APPDIR" "$DEBROOT/usr/share/applications"
install -m755 "$PAYLOAD/bili-desktop.bin" "$DEBROOT/usr/bin/bili-desktop"
install -m755 "$PAYLOAD/bili-dl.bin" "$DEBROOT/usr/lib/$APPDIR/bili-dl"
cp "$PAYLOAD/bili-dl.json" "$PAYLOAD/CLI-USAGE.md" "$DEBROOT/usr/lib/$APPDIR/"
for notice in LICENSE-MPL-2.0.txt THIRD_PARTY_NOTICES.md FFMPEG-LICENSE.txt; do
  [ -f "$PAYLOAD/$notice" ] && cp "$PAYLOAD/$notice" "$DEBROOT/usr/lib/$APPDIR/"
done
cp -r "$PAYLOAD/web" "$DEBROOT/usr/lib/$APPDIR/"
cat > "$DEBROOT/usr/share/applications/Bilibili Downloader.desktop" <<'EOF'
[Desktop Entry]
Type=Application
Name=Bilibili Downloader
Exec=bili-desktop
Terminal=false
EOF

SIZE=$(du -sk "$DEBROOT" | cut -f1)
cat > "$DEBROOT/DEBIAN/control" <<EOF
Package: bilibili-downloader
Version: $VERSION
Architecture: $DEB_ARCH
Installed-Size: $SIZE
Maintainer: bilidler
Priority: optional
Depends: libwebkit2gtk-4.1-0, libgtk-3-0
Description: Bilibili Downloader - Rust GUI/CLI with Web remote
EOF
(cd "$DEBROOT" && find usr -type f -exec md5sum {} \; > DEBIAN/md5sums)

echo "=== 构建 deb ==="
# /work 从 Windows/NTFS 挂载时目录权限是 777，dpkg-deb 要求 DEBIAN 在 0755~0775。
chmod 755 "$DEBROOT" "$DEBROOT/DEBIAN"
DEBOUT="$REL/bili-dl_${VERSION}_linux_${DEB_ARCH}_setup.deb"
if [ -f "$DEBOUT" ]; then
  echo "覆盖已有产物: $(basename "$DEBOUT")"
  rm -f "$DEBOUT"
fi
if ! dpkg-deb --root-owner-group -b "$DEBROOT" "$DEBOUT"; then
  echo "dpkg-deb 构建失败" >&2
  exit 1
fi
rm -rf "$STAGE"
echo "完成: $DEBOUT ($(dpkg-deb -f "$DEBOUT" Architecture))"
