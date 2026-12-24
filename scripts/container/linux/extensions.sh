#!/usr/bin/env bash
# 从自包含 tar.gz 派生 AppImage / 麒麟 arm64-hw deb。
# 由 scripts/linux-appimage.mjs 调用，可在 Linux 或 WSL 内直接执行。
# 用法: extensions.sh <arch> <appimage|deb> <version> <releases_dir> <cache_dir>
set -euo pipefail

ARCH_ID="${1:?arch}"
TYPE="${2:?type}"
VERSION="${3:?version}"
RELEASES="${4:?releases}"
CACHE="${5:?cache}"

APPIMAGETOOL_URL="${BILI_APPIMAGETOOL_URL:-https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage}"
RUNTIME_BASE="${BILI_APPIMAGE_RUNTIME_BASE:-https://github.com/AppImage/AppImageKit/releases/download/continuous}"

log() { printf '[linux-ext:%s] %s\n' "$ARCH_ID" "$*"; }

artifact_arch() {
  case "$ARCH_ID" in
    x64) printf 'amd64' ;;
    i386) printf 'i386' ;;
    arm64) printf 'arm64' ;;
    armhf) printf 'armhf' ;;
    riscv64) printf 'riscv64' ;;
    loong64) printf 'loong64' ;;
    arm64-hw) printf 'arm64-hw' ;;
    *) return 1 ;;
  esac
}

appimage_arch() {
  case "$ARCH_ID" in
    x64) printf 'x86_64' ;;
    i386) printf 'i686' ;;
    arm64|arm64-hw) printf 'aarch64' ;;
    armhf) printf 'armhf' ;;
    *) return 1 ;;
  esac
}

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

extract_portable() {
  local artifact tgz
  artifact="$(artifact_arch)"
  tgz="$RELEASES/bili-dl_${VERSION}_linux_${artifact}_portable.tar.gz"
  [ -f "$tgz" ] || { log "缺少便携包: $tgz" >&2; return 1; }
  tar -xzf "$tgz" -C "$WORK"
  [ -x "$WORK/bilidler/bili-desktop" ] || { log "tar.gz 结构异常" >&2; return 1; }
  printf '%s\n' "$WORK/bilidler"
}

# AppImage 挂载后只读，构建阶段就把 WebKit helper 换成包装脚本。
prewrap_helpers() {
  local root="$1" name f
  [ -d "$root/webkit" ] || return 0
  for name in WebKitNetworkProcess WebKitWebProcess WebKitGPUProcess; do
    f="$root/webkit/$name"
    [ -f "$f" ] && [ ! -e "$f.bin" ] || continue
    [ "$(head -c 4 "$f" 2>/dev/null)" = "ELF" ] || continue
    mv "$f" "$f.bin"
    cat > "$f" <<EOF
#!/bin/sh
HERE=\$(cd "\$(dirname "\$0")" && pwd -P)
LOADER=\$(ls "\$HERE/../lib"/ld-linux* 2>/dev/null | head -1)
exec "\$LOADER" --library-path "\$HERE/../lib" "\$HERE/$name.bin" "\$@"
EOF
    chmod 755 "$f"
  done
}

# 工具本体由入口脚本在宿主侧下载到共享缓存；WSL 的 /mnt/c 可能 noexec，
# 因此先复制到 /tmp 再执行与解压，按工具哈希分目录避免复用旧版本。
ensure_tool() {
  local tool="$CACHE/appimagetool-x86_64.AppImage" key tool_dir tool_local run
  [ -f "$tool" ] || { log "缺少 appimagetool 缓存: $tool" >&2; return 1; }
  key="$(sha256sum "$tool" | cut -c1-12)"
  tool_dir="/tmp/bili-appimagetool-$key"
  run="$tool_dir/squashfs-root/AppRun"
  if [ ! -x "$run" ]; then
    tool_local="$tool_dir/appimagetool.AppImage"
    mkdir -p "$tool_dir"
    cp "$tool" "$tool_local"
    chmod +x "$tool_local"
    (cd "$tool_dir" && "$tool_local" --appimage-extract >/dev/null)
    chmod +x "$run"
  fi
  printf '%s\n' "$run"
}

build_appimage() {
  local aiarch output portable appdir runtime tool icon
  aiarch="$(appimage_arch)" || { log "$ARCH_ID 无上游 AppImage runtime，跳过"; return 0; }
  output="$RELEASES/bili-dl_${VERSION}_linux_$(artifact_arch)_portable.AppImage"
  portable="$(extract_portable)"
  prewrap_helpers "$portable"

  appdir="$WORK/AppDir"
  mkdir -p "$appdir/usr/opt" "$appdir/usr/share/icons/hicolor/128x128/apps"
  cp -a "$portable" "$appdir/usr/opt/bilidler"
  cat > "$appdir/AppRun" <<'EOF'
#!/bin/sh
HERE=$(cd "$(dirname "$(readlink -f "$0")")" && pwd -P)
exec "$HERE/usr/opt/bilidler/bili-desktop" "$@"
EOF
  chmod 755 "$appdir/AppRun"
  cat > "$appdir/bilidler.desktop" <<'EOF'
[Desktop Entry]
Type=Application
Name=Bilibili Downloader
GenericName=Bilibili Downloader
Comment=Multifunctional Bilibili downloader
Exec=AppRun
Icon=bilidler
Categories=Network;
Terminal=false
EOF
  icon="$appdir/usr/share/icons/hicolor/128x128/apps/bilidler.png"
  [ -f "$portable/app-icon.png" ] && cp "$portable/app-icon.png" "$icon"

  runtime="$CACHE/runtime-$aiarch"
  [ -f "$runtime" ] || { log "缺少 runtime 缓存: $runtime（请先在宿主侧执行下载）" >&2; return 1; }
  chmod +x "$runtime"
  tool="$(ensure_tool)"
  mkdir -p "$RELEASES"
  rm -f "$output"
  ARCH="$aiarch" VERSION="$VERSION" "$tool" --no-appstream --runtime-file "$runtime" "$appdir" "$output"
  log "AppImage: $output"
}

build_kylin_deb() {
  [ "$ARCH_ID" = "arm64-hw" ] || { log "deb 扩展仅支持 arm64-hw"; return 1; }
  command -v dpkg-deb >/dev/null 2>&1 || { log "缺少 dpkg-deb" >&2; return 1; }
  local portable root output icon
  portable="$(extract_portable)"
  output="$RELEASES/bili-dl_${VERSION}_linux_arm64-hw_setup.deb"
  root="$WORK/root"
  mkdir -p "$root/DEBIAN" "$root/usr/bin" "$root/usr/lib/bilidler" \
    "$root/usr/share/applications" "$root/usr/share/icons/hicolor/128x128/apps"
  cp -a "$portable/." "$root/usr/lib/bilidler/"
  cat > "$root/DEBIAN/control" <<EOF
Package: bilibili-downloader
Version: $VERSION
Section: net
Priority: optional
Architecture: arm64
Maintainer: Qisato
Depends: libc6 (>= 2.17)
Description: Multifunctional Bilibili downloader (Kylin arm64-hw build)
 GUI, CLI and self-contained runtime for Kirin/银河麒麟 machines.
EOF
  for name in bili-desktop bili-dl; do
    printf '#!/bin/sh\nexec /usr/lib/bilidler/%s "$@"\n' "$name" > "$root/usr/bin/$name"
    chmod 755 "$root/usr/bin/$name"
  done
  cat > "$root/usr/share/applications/bilidler.desktop" <<'EOF'
[Desktop Entry]
Type=Application
Name=Bilibili Downloader
GenericName=Bilibili Downloader
Comment=Multifunctional Bilibili downloader
Exec=bili-desktop
Icon=bilidler
Categories=Network;
Terminal=false
EOF
  icon="$root/usr/share/icons/hicolor/128x128/apps/bilidler.png"
  [ -f "$portable/app-icon.png" ] && cp "$portable/app-icon.png" "$icon"
  mkdir -p "$RELEASES"
  rm -f "$output"
  dpkg-deb --build -Zxz --root-owner-group "$root" "$output"
  log "麒麟 deb: $output"
}

case "$TYPE" in
  appimage) build_appimage ;;
  deb) build_kylin_deb ;;
  *) log "未知类型: $TYPE" >&2; exit 1 ;;
esac
