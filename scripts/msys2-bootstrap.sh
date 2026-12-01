#!/usr/bin/env bash
# 无人值守准备 Windows 裁剪版 FFmpeg 所需的 MSYS2 工具链。
# 由 scripts/build-ffmpeg.mjs 在 MSYS2 bash 中调用；已满足时直接退出。
set -euo pipefail

log() { printf '[msys2-bootstrap] %s\n' "$*"; }

# 官方 mirror.msys2.org 在国内常被 403；清华源未配置过时前置。
TUNA='https://mirrors.tuna.tsinghua.edu.cn/msys2'
for list in /etc/pacman.d/mirrorlist.mingw /etc/pacman.d/mirrorlist.ucrt /etc/pacman.d/mirrorlist.msys; do
  [ -f "$list" ] || continue
  if ! grep -q "$TUNA" "$list"; then
    [ -f "$list.bili.bak" ] || cp "$list" "$list.bili.bak"
    case "$list" in
      *mingw*)
        prefix='Server = https://mirrors.tuna.tsinghua.edu.cn/msys2/mingw/mingw64'
        prefix32='Server = https://mirrors.tuna.tsinghua.edu.cn/msys2/mingw/mingw32'
        printf '%s\n%s\n' "$prefix" "$prefix32" | cat - "$list" > "$list.bili.tmp"
        ;;
      *ucrt*)
        printf '%s\n' 'Server = https://mirrors.tuna.tsinghua.edu.cn/msys2/ucrt64' | cat - "$list" > "$list.bili.tmp"
        ;;
      *)
        printf '%s\n' 'Server = https://mirrors.tuna.tsinghua.edu.cn/msys2/msys' | cat - "$list" > "$list.bili.tmp"
        ;;
    esac
    mv -f "$list.bili.tmp" "$list"
    log "已前置清华源: $list"
  fi
done

PACKAGES=(
  diffutils coreutils tar xz curl make
  mingw-w64-x86_64-gcc mingw-w64-i686-gcc
  mingw-w64-x86_64-binutils mingw-w64-i686-binutils
  mingw-w64-x86_64-llvm mingw-w64-x86_64-clang
)

missing=()
for pkg in "${PACKAGES[@]}"; do
  pacman -Q "$pkg" >/dev/null 2>&1 || missing+=("$pkg")
done
if [ "${#missing[@]}" -eq 0 ]; then
  log '工具链已就绪'
  exit 0
fi

log "安装缺失的 MSYS2 包: ${missing[*]}"
pacman -S --noconfirm --needed "${missing[@]}" || {
  echo '[msys2-bootstrap] 安装失败；请确认 MSYS2 安装目录可写且网络可达。' >&2
  exit 1
}
log '工具链安装完成'
