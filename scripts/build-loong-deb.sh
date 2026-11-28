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
STAGE="$REL/.loong-deb-stage"
TGZ="$REL/bili-dl_${VERSION}_linux_${ARCH}_portable.tar.gz"
APPDIR="Bilibili Downloader"

[ -f "$TGZ" ] || { echo "找不到便携版: $TGZ；请先运行 package-linux.mjs loongarch64 tgz"; exit 1; }

echo "=== 解压便携版 ==="
rm -rf "$STAGE" && mkdir -p "$STAGE"
tar -xzf "$TGZ" -C "$STAGE"
PAYLOAD="$STAGE/bili-dl_${VERSION}_linux_${ARCH}"

echo "=== 组装 deb 目录树 ==="
DEBROOT="$STAGE/root"
mkdir -p "$DEBROOT/DEBIAN" "$DEBROOT/usr/bin" "$DEBROOT/usr/lib/$APPDIR" "$DEBROOT/usr/share/applications"
install -m755 "$PAYLOAD/bili-desktop" "$DEBROOT/usr/bin/bili-desktop"
cp "$PAYLOAD/bili-dl" "$PAYLOAD/bili-dl.json" "$PAYLOAD/CLI-USAGE.md" "$DEBROOT/usr/lib/$APPDIR/"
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
DEBOUT="$REL/bili-dl_${VERSION}_linux_${ARCH}_setup.deb"
dpkg-deb --root-owner-group -b "$DEBROOT" "$DEBOUT"
rm -rf "$STAGE"
echo "完成: $DEBOUT ($(dpkg-deb -f "$DEBOUT" Architecture))"
