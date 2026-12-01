#!/usr/bin/env bash
# 收集 GUI/CLI 的运行依赖闭包，让 tar.gz 成为不依赖系统 GTK/WebKit/GStreamer 的绿色版。
# 用法: bash scripts/container/linux/collect-runtime-deps.sh <arch> <portable-dir>
#   arch: x64 / i386 / arm64 / armhf / riscv64 / loongarch64
#
# 关键约束：
#   - 绝不使用 ldd 分析交叉二进制（ldd 会调用宿主 x64 loader，对交叉 ELF 误判）。
#   - 依赖闭包统一用 readelf -d 的 DT_NEEDED 递归，从目标架构的 multiarch 库目录解析。
#   - 每个复制进来的 ELF 都用 <triplet>-readelf -h 校验 Machine，防止混入 x64 库。
set -euo pipefail

ARCH="${1:-}"
PORTABLE="${2:-}"

log() { printf '[collect-deps] %s\n' "$*"; }
die() { printf '[collect-deps] 错误: %s\n' "$*" >&2; exit 1; }

[ -n "$ARCH" ] && [ -n "$PORTABLE" ] || die "用法: bash $0 <arch> <portable-dir>"
[ -d "$PORTABLE" ] || die "portable 目录不存在: $PORTABLE"

# ---- 1. 架构映射：deb 架构 / multiarch 库目录 / 交叉 binutils 前缀 / readelf Machine ----
case "$ARCH" in
  x64)
    DEB_ARCH=amd64
    LIBDIR=/usr/lib/x86_64-linux-gnu
    TRIPLET=x86_64-linux-gnu
    MACHINE_PATTERN='*X86-64*'
    ;;
  i386)
    DEB_ARCH=i386
    LIBDIR=/usr/lib/i386-linux-gnu
    TRIPLET=i686-linux-gnu
    MACHINE_PATTERN='Intel 80386'
    ;;
  arm64)
    DEB_ARCH=arm64
    LIBDIR=/usr/lib/aarch64-linux-gnu
    TRIPLET=aarch64-linux-gnu
    MACHINE_PATTERN='AArch64'
    ;;
  armhf)
    DEB_ARCH=armhf
    LIBDIR=/usr/lib/arm-linux-gnueabihf
    TRIPLET=arm-linux-gnueabihf
    MACHINE_PATTERN='ARM'
    ;;
  riscv64)
    DEB_ARCH=riscv64
    LIBDIR=/usr/lib/riscv64-linux-gnu
    TRIPLET=riscv64-linux-gnu
    MACHINE_PATTERN='RISC-V*'
    ;;
  loongarch64)
    DEB_ARCH=loong64
    LIBDIR="${HOME}/loong64-sysroot/usr/lib/loongarch64-linux-gnu"
    TRIPLET=loongarch64-linux-gnu
    MACHINE_PATTERN='LoongArch*'
    ;;
  *)
    die "未知架构: $ARCH（可用 x64/i386/arm64/armhf/riscv64/loongarch64）"
    ;;
esac

# readelf -d 与架构无关（宿主 readelf 即可解析所有 ELF 的动态段）；
# 架构校验优先用 <triplet>-readelf，缺失时回退宿主 readelf（同样能读 Machine 字段）。
READELF_D=readelf
READELF_H="${TRIPLET}-readelf"
if ! command -v "$READELF_H" >/dev/null 2>&1; then
  log "警告: 找不到 ${READELF_H}，架构校验回退到宿主 readelf"
  READELF_H=readelf
fi
command -v patchelf >/dev/null 2>&1 || die "缺少 patchelf"
command -v dpkg-deb >/dev/null 2>&1 || die "缺少 dpkg-deb"

LIB_OUT="$PORTABLE/lib"
mkdir -p "$LIB_OUT"

# ---- 2. loongarch64：运行时包从 /opt 留存的 .deb 解包；其余架构直接用 multiarch 目录 ----
LIB_DIRS=()
GST_DIR=""
SHARE_ROOT=""
CERT_SRC=""
LOONG_RUNTIME_ROOT=""

if [ "$ARCH" = "loongarch64" ]; then
  LOONG_DEBS=/opt/loong64-runtime-debs
  LOONG_PKGS=/opt/loong64-runtime-pkgs.txt
  [ -d "$LOONG_DEBS" ] || die "缺少运行时包目录: $LOONG_DEBS"
  [ -f "$LOONG_PKGS" ] || die "缺少运行时包列表: $LOONG_PKGS"
  LOONG_RUNTIME_ROOT="$(mktemp -d)"
  # 不在这里递归删除：打包容器以 --rm 运行，临时目录随容器一起销毁；
  # 同时避免安全 hook 拦截对大量文件执行的 rm -rf。

  while IFS= read -r name || [ -n "$name" ]; do
    name="$(printf '%s' "$name" | tr -d '\r')"
    [ -n "$name" ] || continue
    # 这几个由交叉工具链（libc6-dev-loong64-cross / libstdc++6-loong64-cross）提供，
    # 不在 .deb 缓存里；从 sysroot 补齐即可。
    case "$name" in
      libc6|libc6-dev|libgcc-s1|libstdc++6|libatomic1) continue ;;
    esac
    deb="$(find "$LOONG_DEBS" -maxdepth 1 -type f -name "${name}_*.deb" -print -quit)"
    if [ -z "$deb" ]; then
      log "警告: 运行时包列表中的 $name 无对应 .deb，跳过"
      continue
    fi
    dpkg-deb -x "$deb" "$LOONG_RUNTIME_ROOT"
  done < "$LOONG_PKGS"

  # 优先用解包出的纯运行时包；sysroot 只补工具链提供的 libc/libstdc++/libgcc_s。
  # libc/libm/libgcc_s/libatomic/libstdc++ 与 ld-linux 由交叉工具链提供，
  # 不在运行时 .deb 里；补进搜索路径，避免误把宿主 x86_64 库混进绿色版。
  LIB_DIRS=(
    "$LOONG_RUNTIME_ROOT/usr/lib/loongarch64-linux-gnu"
    "$LIBDIR"
    /usr/loongarch64-linux-gnu/lib
    /usr/loongarch64-linux-gnu/lib64
  )
  GST_DIR="$LOONG_RUNTIME_ROOT/usr/lib/loongarch64-linux-gnu/gstreamer-1.0"
  # sysroot 的 .so 在精简后仍完整，运行时包若未带插件可从这里兜底。
  if [ ! -d "$GST_DIR" ] && [ -d "$LIBDIR/gstreamer-1.0" ]; then
    log "警告: 运行时包无 GStreamer 插件，回退到 loong64 sysroot"
    GST_DIR="$LIBDIR/gstreamer-1.0"
  fi
  SHARE_ROOT="$LOONG_RUNTIME_ROOT/usr/share"
  CERT_SRC="$LOONG_RUNTIME_ROOT/etc/ssl/certs/ca-certificates.crt"
  # CA 证书是纯数据（无架构），解包结果缺失时可用宿主证书链兜底。
  if [ ! -f "$CERT_SRC" ] && [ -f /etc/ssl/certs/ca-certificates.crt ]; then
    log "警告: 解包结果无 CA 证书，使用宿主 /etc/ssl/certs/ca-certificates.crt"
    CERT_SRC=/etc/ssl/certs/ca-certificates.crt
  fi
  # 运行时 .deb 只带 schema 源文件，没有编译产物；共享数据改用宿主 /usr/share。
  if [ ! -f "$SHARE_ROOT/glib-2.0/schemas/gschemas.compiled" ] \
      && [ -f /usr/share/glib-2.0/schemas/gschemas.compiled ]; then
    log "警告: 解包结果无 gschemas.compiled，运行时数据使用宿主 /usr/share"
    SHARE_ROOT=/usr/share
  fi
else
  LIB_DIRS=( "$LIBDIR" )
  GST_DIR="$LIBDIR/gstreamer-1.0"
  SHARE_ROOT=/usr/share
  CERT_SRC=/etc/ssl/certs/ca-certificates.crt
fi

# ---- 3. 架构校验 ----
validate_arch() {
  local f="$1" machine
  machine="$("$READELF_H" -h "$f" 2>/dev/null \
    | awk -F: '/Machine:/ {gsub(/^[ \t]+/, "", $2); print $2; exit}')"
  [ -n "$machine" ] || die "不是 ELF 或无法读取 Machine: $f"
  # shellcheck disable=SC2053
  [[ "$machine" == $MACHINE_PATTERN ]] \
    || die "ELF 架构不匹配（期望 $MACHINE_PATTERN，实际 $machine）: $f"
}

# ---- 4. DT_NEEDED 闭包收集 ----
QUEUE=()
declare -A SEEN_LIBS=()

# 把 ELF 复制进包并校验架构，随后加入待扫描队列。
add_elf() {
  local src="$1" dst="$2"
  cp -fL "$src" "$dst"
  chmod 755 "$dst"
  validate_arch "$dst"
  QUEUE+=("$dst")
}

# 解析一个 SONAME：从目标架构库目录找实体，复制实体到 lib/ 并建立 SONAME 链接。
resolve_and_copy() {
  local soname="$1" dir src="" real real_name
  for dir in "${LIB_DIRS[@]}"; do
    if [ -e "$dir/$soname" ]; then src="$dir/$soname"; break; fi
  done
  # 少数库（如 libpulsecommon-*.so）放在 multiarch 目录的子目录（pulseaudio/）中，
  # 顶层直查会漏掉；仅在直查失败时按 SONAME 递归找一次，避免误混入无关架构。
  if [ -z "$src" ]; then
    src="$(find "${LIB_DIRS[@]}" -name "$soname" -print -quit 2>/dev/null || true)"
  fi
  [ -n "$src" ] || return 1
  real="$(readlink -f "$src")"
  [ -f "$real" ] || return 1
  real_name="$(basename "$real")"

  if [ ! -e "$LIB_OUT/$real_name" ]; then
    cp -fL "$real" "$LIB_OUT/$real_name"
    chmod 755 "$LIB_OUT/$real_name"
    validate_arch "$LIB_OUT/$real_name"
    QUEUE+=("$LIB_OUT/$real_name")
  fi
  if [ "$real_name" != "$soname" ] && [ ! -e "$LIB_OUT/$soname" ]; then
    ln -s "$real_name" "$LIB_OUT/$soname"
  fi
  return 0
}

# 三个主程序：保持顶层文件名不变（find_ffmpeg / project_root 依赖 exe 同级）。
for bin in bili-desktop bili-dl ffmpeg; do
  [ -f "$PORTABLE/$bin" ] || die "缺少主程序: $PORTABLE/$bin"
  validate_arch "$PORTABLE/$bin"
  QUEUE+=("$PORTABLE/$bin")
done

# 动态加载器：ldd 不会列出，但运行时必须有。
for dir in "${LIB_DIRS[@]}"; do
  for ld in "$dir"/ld-linux* "$dir"/ld.so; do
    [ -f "$ld" ] || continue
    if ! "$READELF_H" -h "$ld" >/dev/null 2>&1; then continue; fi
    name="$(basename "$ld")"
    if [ ! -e "$LIB_OUT/$name" ]; then
      cp -fL "$ld" "$LIB_OUT/$name"
      chmod 755 "$LIB_OUT/$name"
      validate_arch "$LIB_OUT/$name"
      log "复制动态加载器: $name"
    fi
  done
done

# GStreamer 插件：全部复制并纳入 DT_NEEDED 扫描（插件自身依赖也必须闭包）。
mkdir -p "$LIB_OUT/gstreamer-1.0"
shopt -s nullglob
gst_count=0
for f in "$GST_DIR"/*.so "$GST_DIR"/*.so.*; do
  [ -f "$f" ] || continue
  name="$(basename "$f")"
  [ -e "$LIB_OUT/gstreamer-1.0/$name" ] && continue
  cp -fL "$f" "$LIB_OUT/gstreamer-1.0/$name"
  chmod 755 "$LIB_OUT/gstreamer-1.0/$name"
  validate_arch "$LIB_OUT/gstreamer-1.0/$name"
  QUEUE+=("$LIB_OUT/gstreamer-1.0/$name")
  gst_count=$((gst_count + 1))
done
shopt -u nullglob
log "复制 GStreamer 插件: $gst_count 个"

# 递归处理 DT_NEEDED。
MISSING=()
while [ "${#QUEUE[@]}" -gt 0 ]; do
  f="${QUEUE[0]}"
  QUEUE=("${QUEUE[@]:1}")
  while IFS= read -r soname; do
    [ -n "$soname" ] || continue
    [ "$soname" = "linux-vdso.so.1" ] && continue
    if [ -n "${SEEN_LIBS[$soname]:-}" ] || [ -e "$LIB_OUT/$soname" ]; then
      SEEN_LIBS[$soname]=1
      continue
    fi
    if resolve_and_copy "$soname"; then
      SEEN_LIBS[$soname]=1
    else
      MISSING+=("$soname（来自 $(basename "$f")）")
    fi
  done < <("$READELF_D" -d "$f" 2>/dev/null | grep NEEDED | sed 's/.*\[\(.*\)\]/\1/')
done
if [ "${#MISSING[@]}" -gt 0 ]; then
  printf '%s\n' "${MISSING[@]}" | sort -u >&2
  die "以下 DT_NEEDED 无法在目标架构库目录解析"
fi
log "DT_NEEDED 闭包: $(find "$LIB_OUT" -maxdepth 1 \( -type f -o -type l \) | wc -l) 项"

# ---- 5. 运行时数据 ----
copy_tree() {
  local src="$1" rel="$2" required="${3:-0}"
  if [ ! -e "$src" ]; then
    if [ "$required" = "1" ]; then die "缺少运行时数据: $src"; fi
    log "警告: 跳过缺失的可选数据: $src"
    return 0
  fi
  mkdir -p "$PORTABLE/$(dirname "$rel")"
  cp -aL "$src" "$PORTABLE/$rel"
}

copy_tree "$SHARE_ROOT/glib-2.0/schemas" share/glib-2.0/schemas 1
copy_tree "$SHARE_ROOT/icons/hicolor"    share/icons/hicolor
copy_tree "$SHARE_ROOT/icons/Adwaita"    share/icons/Adwaita
copy_tree "$SHARE_ROOT/themes"           share/themes
copy_tree "$SHARE_ROOT/mime"             share/mime
copy_tree "$SHARE_ROOT/fonts/truetype/dejavu" share/fonts/truetype/dejavu
[ -f "$CERT_SRC" ] || die "缺少 CA 证书: $CERT_SRC"
mkdir -p "$PORTABLE/etc/ssl/certs"
cp -fL "$CERT_SRC" "$PORTABLE/etc/ssl/certs/ca-certificates.crt"
log "复制运行时数据: glib schemas / icons / themes / mime / fonts / CA 证书"

# loong64 运行时 .deb 只带 .gschema.xml；宿主 /usr/share 也没有编译产物时现场生成。
if [ ! -f "$PORTABLE/share/glib-2.0/schemas/gschemas.compiled" ] \
    && command -v glib-compile-schemas >/dev/null 2>&1; then
  glib-compile-schemas "$PORTABLE/share/glib-2.0/schemas"
  log "已编译 GSettings schema: gschemas.compiled"
fi

# ---- 6. patchelf: $ORIGIN/lib（单引号，避免 shell 提前展开）----
patch_rpath() {
  local f="$1" bin
  [ -f "$f" ] || return 0
  bin="$(basename "$f")"
  # 静态链接的 ffmpeg 没有 .dynamic 段，patchelf 会失败；跳过即可（无需动态库）。
  if ! "$READELF_H" -S "$f" 2>/dev/null | grep -q '\.dynamic'; then
    log "跳过静态二进制 rpath: $bin"
    return 0
  fi
  patchelf --set-rpath '$ORIGIN/lib' "$f"
  log "设置 rpath: $bin -> \$ORIGIN/lib"
}
for bin in bili-desktop bili-dl ffmpeg; do
  patch_rpath "$PORTABLE/$bin"
done

# ---- 7. run-portable.sh（可选启动器，Rust 侧也会自动设置同样环境）----
cat > "$PORTABLE/run-portable.sh" <<'EOF'
#!/usr/bin/env bash
# bili-dl Linux 绿色版启动器：所有依赖都在包内，无需安装 GTK/WebKit/GStreamer/FFmpeg。
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"

export LD_LIBRARY_PATH="$ROOT/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export GST_PLUGIN_PATH="$ROOT/lib/gstreamer-1.0${GST_PLUGIN_PATH:+:$GST_PLUGIN_PATH}"
export GSETTINGS_SCHEMA_DIR="$ROOT/share/glib-2.0/schemas"
# 变量未设置时补回 GLib 默认数据目录，再前置包内 share（避免丢掉系统数据）。
: "${XDG_DATA_DIRS:=/usr/local/share:/usr/share}"
export XDG_DATA_DIRS="$ROOT/share:$XDG_DATA_DIRS"
export SSL_CERT_FILE="$ROOT/etc/ssl/certs/ca-certificates.crt"

CACHE_HOME="${HOME:-$ROOT/.cache-home}"
export GST_REGISTRY="$CACHE_HOME/.cache/bili-dl/gstreamer-registry"
mkdir -p "$(dirname "$GST_REGISTRY")"

exec "$ROOT/bili-desktop" "$@"
EOF
chmod 755 "$PORTABLE/run-portable.sh"

# ---- 8. 最终校验 ----
verify_portable_deps() {
  local f soname required
  for required in \
    bili-desktop bili-dl ffmpeg bili-dl.json run-portable.sh \
    share/glib-2.0/schemas/gschemas.compiled \
    lib/gstreamer-1.0/libgstcoreelements.so \
    etc/ssl/certs/ca-certificates.crt; do
    [ -e "$PORTABLE/$required" ] || die "校验失败，缺少关键文件: $required"
  done

  # 所有随包 ELF 的 Machine 必须与目标架构一致。
  for f in "$PORTABLE"/bili-desktop "$PORTABLE"/bili-dl "$PORTABLE"/ffmpeg \
           "$LIB_OUT"/* "$LIB_OUT"/gstreamer-1.0/*; do
    [ -f "$f" ] || continue
    if "$READELF_H" -h "$f" >/dev/null 2>&1; then
      validate_arch "$f"
    fi
  done

  # 所有 DT_NEEDED 必须能在包内 lib/（或插件目录）解析。
  for f in "$PORTABLE"/bili-desktop "$PORTABLE"/bili-dl "$PORTABLE"/ffmpeg \
           "$LIB_OUT"/* "$LIB_OUT"/gstreamer-1.0/*; do
    [ -f "$f" ] || continue
    "$READELF_H" -h "$f" >/dev/null 2>&1 || continue
    while IFS= read -r soname; do
      [ -n "$soname" ] || continue
      [ "$soname" = "linux-vdso.so.1" ] && continue
      if [ ! -e "$LIB_OUT/$soname" ] && [ ! -e "$LIB_OUT/gstreamer-1.0/$soname" ]; then
        die "校验失败，DT_NEEDED 无法在包内解析: $soname（来自 $(basename "$f")）"
      fi
    done < <("$READELF_D" -d "$f" 2>/dev/null | grep NEEDED | sed 's/.*\[\(.*\)\]/\1/')
  done
}

verify_portable_deps
log "完成: $PORTABLE（架构 $ARCH / $DEB_ARCH，自包含依赖闭包已校验）"
