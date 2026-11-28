#!/usr/bin/env bash
# 构建 loongarch64 交叉编译 sysroot。
#
# Debian trixie 官方源没有 loong64 的 Packages 索引，apt 无法交叉安装 GUI 依赖；
# 而 mirrors.loong64.com 速度极慢。本脚本改为：从 deb.debian.org 官方 pool 直接
# 下载所需 .deb（速度快），dpkg-deb -x 解压到独立 sysroot，再用 pkg-config 的
# PKG_CONFIG_SYSROOT_DIR 指向它。
#
# 用法：在 WSL（Debian trixie）里执行  bash scripts/setup-loong-sysroot.sh
# 前置：sudo apt install gcc-loongarch64-linux-gnu g++-loongarch64-linux-gnu
#       rustup target add loongarch64-unknown-linux-gnu
set -uo pipefail

SYSROOT="$HOME/loong64-sysroot"
CACHE="$HOME/loong-debs"
POOL="https://deb.debian.org/debian/pool/main"
LOONG_POOL="https://mirrors.loong64.com/debian/pool/main"

mkdir -p "$SYSROOT" "$CACHE"

echo "=== 下载并解压源码包目录下的所有 loong64 .deb ==="
# 参数：pool 路径（如 libs/libsoup3）；用 $2 可指定备用源（官方 pool 无 loong64 包时）
fetch() {
  local path="$1" base="$POOL" html names name dst
  html=$(curl -sL --max-time 60 "$base/$path/" 2>/dev/null)
  names=$(echo "$html" | grep -oE 'href="[^"]+_loong64\.deb"' | sed 's/href="//;s/"//' | grep -vE 'dbgsym|-tests|_gir' | sort -u)
  if [ -z "$names" ]; then
    base="$LOONG_POOL"
    html=$(curl -sL --max-time 120 "$base/$path/" 2>/dev/null)
    names=$(echo "$html" | grep -oE 'href="[^"]+_loong64\.deb"' | sed 's/href="//;s/"//' | grep -vE 'dbgsym|-tests|_gir' | sort -u)
  fi
  [ -z "$names" ] && { echo "  [跳过] $path（无 loong64 包）"; return; }
  echo "$names" | while read -r name; do
    [ -z "$name" ] && continue
    dst="$CACHE/$name"
    [ -s "$dst" ] || curl -sL -C - --max-time 300 --retry 3 -o "$dst" "$base/$path/$name"
    dpkg-deb -x "$dst" "$SYSROOT" 2>/dev/null && echo "  $name"
  done
}

# GUI 依赖闭包（路径为 Debian pool 的 <段>/<源码包>）
for src in \
  libs/libwebkit2gtk libs/libayatana-appindicator3 libr/librsvg \
  g/glib2.0 a/atk1.0 a/at-spi2-core d/dbus g/gtk+3.0 p/pango1.0 f/fontconfig \
  f/freetype c/cairo g/gdk-pixbuf g/glycin l/libpng1.6 j/jpeg-xl l/libjpeg-turbo \
  l/libwebp l/libtiff l/libavif d/dav1d a/aom s/svt-av1 l/libgav1 \
  l/libx11 libx/libxcb libx/libxext libx/libxrender libx/libxft libx/libxi \
  libx/libxres libx/libxtst libx/libxrandr libx/libxcomposite libx/libxdamage \
  libx/libxfixes libx/libxcursor libx/libxinerama libx/libxscrnsaver \
  libx/libxxf86vm libx/libxv libx/libxkbcommon libx/libxshmfence libx/libxau \
  libx/libxdmcp w/wayland libe/libepoxy libc/libcloudproviders \
  l/libsecret libs/libseccomp libs/libselinux p/pcre2 f/fribidi g/graphite2 \
  i/icu l/libffi l/libidn2 l/libtasn1 l/libthai l/libunistring libd/libdatrie \
  l/libgcrypt20 libg/libgpg-error e/e2fsprogs m/mit-krb5 o/openssl \
  l/libxml2 libx/libxslt libd/libdrm l/libmount u/util-linux l/libnl-3.0 \
  l/libcap2 h/hidapi libi/libidn2 libe/libevdev e/enchant libm/libmanette \
  libu/libunistring n/nghttp2 g/glibc l/libseccomp l/libpsl; do
  fetch "$src"
done

# libsoup3 官方 pool 无 loong64 包，从 loong64 源单独取（包小，慢但可接受）
for deb in libsoup-3.0-0_3.6.5-3_loong64.deb libsoup-3.0-dev_3.6.5-3_loong64.deb; do
  dst="$CACHE/$deb"
  [ -s "$dst" ] || curl -sL -C - --max-time 300 --retry 3 -o "$dst" "$LOONG_POOL/libs/libsoup3/$deb"
  dpkg-deb -x "$dst" "$SYSROOT" 2>/dev/null && echo "  $deb"
done

echo "=== 统一 webkit 到 2.52.6（loong64 原生完整版，避免混用 2.54.3 残缺库）==="
D="$SYSROOT/usr/lib/loongarch64-linux-gnu"
for deb in libwebkit2gtk-4.1-dev_2.52.6-1_loong64.deb \
           libjavascriptcoregtk-4.1-dev_2.52.6-1_loong64.deb \
           libwebkit2gtk-4.1-0_2.52.6-1_loong64.deb \
           libjavascriptcoregtk-4.1-0_2.52.6-1_loong64.deb; do
  [ -f "$CACHE/$deb" ] && dpkg-deb -x "$CACHE/$deb" "$SYSROOT" 2>/dev/null
done
rm -f "$D/libwebkit2gtk-4.1.so.0.24.6" "$D/libjavascriptcoregtk-4.1.so.0.11.10"
ln -sfn libwebkit2gtk-4.1.so.0.21.10 "$D/libwebkit2gtk-4.1.so.0"
ln -sfn libjavascriptcoregtk-4.1.so.0.10.14 "$D/libjavascriptcoregtk-4.1.so.0"
ln -sfn libwebkit2gtk-4.1.so.0 "$D/libwebkit2gtk-4.1.so"
ln -sfn libjavascriptcoregtk-4.1.so.0 "$D/libjavascriptcoregtk-4.1.so"

echo "=== 修复 libc.so 链接脚本为相对路径（脚本内绝对路径会指向工具链旧 libc）==="
cat > "$D/libc.so" <<'EOF'
/* GNU ld script */
OUTPUT_FORMAT(elf64-loongarch)
GROUP ( libc.so.6 libc_nonshared.a AS_NEEDED ( ld-linux-loongarch-lp64d.so.1 ) )
EOF

echo "=== 修复 flite 符号链接（Debian 包 SONAME 与实际文件版本不一致）==="
(cd "$D"
for f in libflite*.so.2.2; do
  [ -f "$f" ] || continue
  ln -sfn "$f" "${f%.2.2}.1"
done)

echo "=== 校验 ==="
PKG_CONFIG_ALLOW_CROSS=1 \
PKG_CONFIG_PATH="$D/pkgconfig:$SYSROOT/usr/share/pkgconfig" \
PKG_CONFIG_SYSROOT_DIR="$SYSROOT" \
  pkg-config --modversion webkit2gtk-4.1 2>&1 || echo "pkg-config FAILED"
echo "=== sysroot 就绪：$SYSROOT ==="
