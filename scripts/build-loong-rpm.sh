#!/usr/bin/env bash
# 手动构造 loongarch64 的 rpm 安装包。
# tauri-bundler 不认识 loongarch64 triple（Unexpected target triple），
# 故 rpm 用 rpmbuild 从便携版 tar.gz 的内容手工组装，BuildArch 为 loongarch64。
set -uo pipefail

VERSION="$(node -p "require('./package.json').version" 2>/dev/null || echo 0.1.0)"
ARCH=loongarch64
PKG_ARCH=loong64
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT" || exit 1
REL="$ROOT/releases"
# 与 build-loong-deb.sh 相同：暂存目录必须放在真正的 Linux 文件系统上，
# /work 若为 Windows/NTFS 挂载时权限恒为 777，rpmbuild 的目录约定会出问题。
STAGE="${BUILD_STAGE:-/tmp}/.loong-rpm-stage"
# 产物文件名用 Debian 平台架构名 loong64（ARCH=loongarch64 仅用于内部工具链标识）。
TGZ="$REL/bili-dl_${VERSION}_linux_${PKG_ARCH}_portable.tar.gz"

[ -f "$TGZ" ] || { echo "找不到便携版: $TGZ；请先运行 package-linux.mjs loongarch64 tgz" >&2; exit 1; }
command -v rpmbuild >/dev/null 2>&1 || { echo "缺少 rpmbuild：请在 builder 镜像中安装 Debian 的 rpm 包" >&2; exit 1; }

echo "=== 解压便携版 ==="
rm -rf "$STAGE"
mkdir -p "$STAGE/rpm"/{BUILD,BUILDROOT,RPMS,SOURCES,SPECS,SRPMS} "$STAGE/extract"
tar -xzf "$TGZ" -C "$STAGE/extract"
# 便携包顶层固定为 bilidler；对外入口是脚本，安装版要用 *.bin 真实 ELF。
PAYLOAD="$STAGE/extract/bilidler"
[ -x "$PAYLOAD/bili-desktop.bin" ] || { echo "便携版缺少 bili-desktop.bin" >&2; exit 1; }

echo "=== 写入 rpm spec（BuildArch: loongarch64）==="
SPEC="$STAGE/rpm/SPECS/bilibili-downloader.spec"
cat > "$SPEC" <<EOF
Name:           bilibili-downloader
Version:        $VERSION
Release:        1
Summary:        Bilibili Downloader - Rust GUI/CLI with Web remote
License:        MIT
URL:            https://github.com/
BuildArch:      loongarch64
AutoReqProv:    no
Requires:       webkit2gtk4.1, gtk3

%description
Portable Bilibili downloader with a Rust CLI, Tauri GUI and Web remote UI.
Build for loongarch64; dependencies are intentionally manual because the
package is cross-built outside a native rpm distribution.

%install
set -e
mkdir -p %{buildroot}/usr/bin
mkdir -p "%{buildroot}/usr/lib/bilidler"
mkdir -p %{buildroot}/usr/share/applications
install -m755 "$PAYLOAD/bili-desktop.bin" %{buildroot}/usr/bin/bili-desktop
install -m755 "$PAYLOAD/bili-dl.bin" "%{buildroot}/usr/lib/bilidler/bili-dl"
cp -a "$PAYLOAD/bili-dl.json" "$PAYLOAD/CLI-USAGE.md" "$PAYLOAD/web" \
  "%{buildroot}/usr/lib/bilidler/"
for notice in LICENSE-MPL-2.0.txt THIRD_PARTY_NOTICES.md FFMPEG-LICENSE.txt; do
  [ -f "$PAYLOAD/\$notice" ] && cp -a "$PAYLOAD/\$notice" "%{buildroot}/usr/lib/bilidler/"
done
cat > %{buildroot}/usr/share/applications/Bilibili-Downloader.desktop <<'DESKTOP'
[Desktop Entry]
Type=Application
Name=Bilibili Downloader
Exec=bili-desktop
Terminal=false
DESKTOP

%files
/usr/bin/bili-desktop
/usr/lib/bilidler
/usr/share/applications/Bilibili-Downloader.desktop

%changelog
* Mon Nov 30 2026 bilidler - $VERSION-1
- Manual loongarch64 rpm build from portable tarball.
EOF

echo "=== 构建 rpm ==="
RPMOUT="$REL/bili-dl_${VERSION}_linux_${PKG_ARCH}_setup.rpm"
# Debian 的 rpm 默认只认为 x86_64 兼容 noarch/i386；交叉构建 loong64
# 需要显式声明宿主架构可构建该目标，否则报 No compatible architectures。
RPMRC="$STAGE/rpmrc"
cp /usr/lib/rpm/rpmrc "$RPMRC"
printf 'buildarch_compat: x86_64: loongarch64\n' >> "$RPMRC"
if ! rpmbuild --rcfile "$RPMRC" -bb --nodeps --target loongarch64 \
  --define "_topdir $STAGE/rpm" \
  "$SPEC"; then
  echo "rpmbuild 构建失败" >&2
  exit 1
fi

BUILT="$(find "$STAGE/rpm/RPMS" -name '*.rpm' -type f | head -n 1)"
[ -n "$BUILT" ] || { echo "rpmbuild 未产出 rpm 文件" >&2; exit 1; }
if [ -f "$RPMOUT" ]; then
  echo "覆盖已有产物: $(basename "$RPMOUT")"
  rm -f "$RPMOUT"
fi
cp "$BUILT" "$RPMOUT"
rm -rf "$STAGE"
echo "完成: $RPMOUT ($(rpm -qp --qf '%{ARCH}' "$RPMOUT" 2>/dev/null || echo loongarch64))"
