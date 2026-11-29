#!/usr/bin/env bash
# 构建 loongarch64 交叉编译 sysroot（供 tauri/cargo 交叉编译 bili-desktop）。
#
# Debian trixie 的 amd64 源没有 loong64 的 Packages 索引，但 sid 源有
# （dists/sid/main/binary-loong64/Packages）。本脚本：
#   1) 用 sid loong64 源 + apt-get download 拉取 webkit2gtk 的整棵依赖树（含 .pc 和 .so）；
#   2) 全部 dpkg-deb -x 解压到独立 sysroot（不污染宿主 multiarch）；
#   3) 补 flite（webkit 的 TTS 依赖，apt 依赖树未列出）与 ALSA（flite 依赖）；
#   4) 修复 flite 的 SONAME 链接（Debian 包实体为 .so.2.2，webkit 引用 .so.1）
#      以及 libc.so 链接脚本为相对路径。
#
# 全程不安装任何 loong64 包到宿主 dpkg 数据库，规避 multiarch 的 Breaks 冲突。
# 用法：在镜像构建阶段（有网络）执行  bash /opt/setup-loong-sysroot.sh
set -uo pipefail

SYSROOT="$HOME/loong64-sysroot"
CACHE="$HOME/loong-debs-sid"
D="$SYSROOT/usr/lib/loongarch64-linux-gnu"
SID="https://mirrors.ustc.edu.cn/debian"
POOL="$SID/pool/main"

mkdir -p "$SYSROOT" "$CACHE"

echo "=== 1. 配置 sid loong64 源 ==="
echo "deb [arch=loong64] $SID sid main" > /etc/apt/sources.list.d/loong64-sid.list
dpkg --add-architecture loong64
apt-get update -o Acquire::Retries=5

echo "=== 2. 解析 webkit2gtk 依赖闭包 ==="
apt-cache depends --recurse --no-recommends --no-suggests --no-conflicts \
  --no-breaks --no-replaces --no-enhances \
  libwebkit2gtk-4.1-0:loong64 libjavascriptcoregtk-4.1-0:loong64 \
  libwebkit2gtk-4.1-dev:loong64 libjavascriptcoregtk-4.1-dev:loong64 \
  2>/dev/null | grep -E '^\w' | sed 's/:loong64//' | sort -u > /tmp/loong-pkglist.txt
echo "候选包数: $(wc -l < /tmp/loong-pkglist.txt)"

echo "=== 3. 逐个下载 loong64 .deb（跳过冲突/架构无关包）==="
cd "$CACHE"
n=0
while read -r pkg; do
  [ -z "$pkg" ] && continue
  # 这些由交叉工具链 sysroot 提供；从 Debian 下载会与宿主 multiarch 冲突或无用。
  case "$pkg" in
    libc6|libc6-dev|libgcc-s1|libstdc++6|libatomic1|libssl3*|libgnutls*) continue ;;
  esac
  apt-get download "${pkg}:loong64" >/dev/null 2>&1 && n=$((n+1))
done < /tmp/loong-pkglist.txt
echo "下载成功: $n 个"

echo "=== 4. 补 flite 与 ALSA（webkit DT_NEEDED 需要，但不在 apt 依赖树中）==="
# flite：webkit 的语音合成后端；ALSA：flite.so 依赖 libasound.so.2。
# soname 为 .so.2.2，而 webkit 引用 .so.1，第 6 步统一修复。
fetch_pool() {
  local path="$1" name html
  html=$(curl -sL --max-time 60 "$POOL/$path/")
  for name in $(echo "$html" | grep -oE "href=\"[^\"]+_loong64\.deb\"" \
      | sed 's/href="//;s/"//' | grep -E "(libflite1|flite1-dev|libasound2t64|libasound2-dev|libatopology2t64)" | sort -u); do
    [ -s "$CACHE/$name" ] || curl -sL --max-time 300 --retry 3 -o "$CACHE/$name" "$POOL/$path/$name"
  done
}
fetch_pool f/flite
fetch_pool a/alsa-lib

echo "=== 5. 全部解压到 sysroot ==="
u=0
for deb in "$CACHE"/*_loong64.deb; do
  [ -f "$deb" ] || continue
  dpkg-deb -x "$deb" "$SYSROOT" 2>/dev/null && u=$((u+1))
done
echo "解压: $u 个"

echo "=== 6. 修复 SONAME 链接与 libc.so ==="
(cd "$D"
# flite 实体为 libflite*.so.2.2，webkit 引用 .so.1，链接器 -l 需要 .so。
for f in libflite*.so.2.2; do
  [ -f "$f" ] || continue
  ln -sfn "$f" "${f%.2.2}.1"
  ln -sfn "$f" "${f%.so.2.2}.so"
done)
cat > "$D/libc.so" <<'EOF'
/* GNU ld script */
OUTPUT_FORMAT(elf64-loongarch)
GROUP ( libc.so.6 libc_nonshared.a AS_NEEDED ( ld-linux-loongarch-lp64d.so.1 ) )
EOF

echo "=== 7. 校验 ==="
export PKG_CONFIG_ALLOW_CROSS=1
export PKG_CONFIG_PATH="$D/pkgconfig:$SYSROOT/usr/share/pkgconfig"
export PKG_CONFIG_SYSROOT_DIR="$SYSROOT"
pkg-config --modversion webkit2gtk-4.1 2>&1 || echo "pkg-config FAILED"
miss=0
for lib in $(loongarch64-linux-gnu-readelf -d "$D/libwebkit2gtk-4.1.so.0" 2>/dev/null \
    | grep NEEDED | sed 's/.*\[\(.*\)\]/\1/'); do
  found=0
  for dd in "$D" /usr/lib/loongarch64-linux-gnu /usr/loongarch64-linux-gnu/lib; do
    for f in "$dd/$lib" "$dd/$lib."*; do [ -e "$f" ] && found=1 && break 2; done
  done
  [ "$found" -eq 0 ] && { echo "MISSING: $lib"; miss=$((miss+1)); }
done
echo "DT_NEEDED 缺失数: $miss（libstdc++/libgcc_s 由工具链提供，可忽略）"
echo "=== sysroot 就绪：$SYSROOT ==="
