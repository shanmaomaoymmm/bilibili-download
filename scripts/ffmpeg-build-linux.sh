#!/usr/bin/env bash
# 在 Linux 构建镜像中从预置源码生成裁剪版 ffmpeg（仅保留本项目需要的 M4S -> MP4 合流能力）。
# 用法: bash scripts/ffmpeg-build-linux.sh <arch> <src-root> <out-root>
#   arch: x64 / i386 / arm64 / armhf / riscv64 / loongarch64
# 源码由镜像预置在 <src-root>/ffmpeg-7.1.1，构建期不联网下载。
set -euo pipefail

TARGET="${1:-}"
SRC_ROOT="${2:-}"
OUT_ROOT="${3:-}"
FFMPEG_VERSION="${FFMPEG_VERSION:-7.1.1}"

log() { printf '[ffmpeg-build-linux] %s\n' "$*"; }

if [ -z "$TARGET" ] || [ -z "$SRC_ROOT" ] || [ -z "$OUT_ROOT" ]; then
  echo "用法: bash scripts/ffmpeg-build-linux.sh <arch> <src-root> <out-root>" >&2
  exit 1
fi

SRC_DIR="$SRC_ROOT/ffmpeg-$FFMPEG_VERSION"

# ---- 1. 校验预置源码（存在即直接使用，不下载、不删除） ----
if [ ! -f "$SRC_DIR/configure" ]; then
  echo "[ffmpeg-build-linux] 缺少预置源码: $SRC_DIR/configure" >&2
  exit 1
fi
log "使用预置源码: $SRC_DIR"

# ---- 2. 按目标选择工具链 ----
case "$TARGET" in
  x64)
    ARCH_FLAGS=(--arch=x86_64 --target-os=linux)
    RUN_VERSION=1
    ;;
  i386)
    ARCH_FLAGS=(--arch=x86 --target-os=linux --cross-prefix=i686-linux-gnu- --extra-cflags=-m32)
    RUN_VERSION=0
    ;;
  arm64)
    ARCH_FLAGS=(--arch=aarch64 --target-os=linux --cross-prefix=aarch64-linux-gnu- --enable-cross-compile)
    RUN_VERSION=0
    ;;
  armhf)
    ARCH_FLAGS=(--arch=arm --target-os=linux --cross-prefix=arm-linux-gnueabihf- --enable-cross-compile)
    RUN_VERSION=0
    ;;
  riscv64)
    ARCH_FLAGS=(--arch=riscv64 --target-os=linux --cross-prefix=riscv64-linux-gnu- --enable-cross-compile)
    RUN_VERSION=0
    ;;
  loongarch64)
    LOONG_SYSROOT="$HOME/loong64-sysroot"
    ARCH_FLAGS=(
      --arch=loongarch64
      --target-os=linux
      --cc=loongarch64-linux-gnu-gcc
      --cxx=loongarch64-linux-gnu-g++
      --strip=loongarch64-linux-gnu-strip
      --sysroot="$LOONG_SYSROOT"
      --extra-cflags="--sysroot=$LOONG_SYSROOT"
      --extra-ldflags="--sysroot=$LOONG_SYSROOT"
      --enable-cross-compile
    )
    RUN_VERSION=0
    ;;
  *)
    echo "[ffmpeg-build-linux] 未知架构: $TARGET（可用 x64/i386/arm64/armhf/riscv64/loongarch64）" >&2
    exit 1
    ;;
esac

# ---- 3. 最小化功能集：只为本地 M4S -> MP4 stream copy 合流 ----
# Linux 全静态链接：仅用 --extra-ldflags=-static，不追加 pkg-config 静态参数。
COMMON_FLAGS=(
  --enable-static
  --disable-shared
  --extra-ldflags=-static
  --enable-small
  --disable-everything
  --enable-avcodec
  --enable-avformat
  --enable-avfilter
  --enable-swscale
  --enable-swresample
  --enable-ffmpeg
  --enable-demuxer=mov
  --enable-muxer=mp4
  --enable-protocol=file
  --disable-ffplay
  --disable-ffprobe
  --disable-avdevice
  --disable-postproc
  --disable-network
  --disable-autodetect
  --disable-doc
  --disable-debug
  --disable-asm
)

CONFIG_SIGNATURE="$FFMPEG_VERSION|$TARGET|${COMMON_FLAGS[*]}|${ARCH_FLAGS[*]}"
CONFIG_HASH="$(printf '%s' "$CONFIG_SIGNATURE" | sha256sum | cut -d' ' -f1)"

# 构建目录按配置 hash 隔离，避免递归删除大目录（安全 hook 会拦截此类操作）。
BUILD_DIR="$OUT_ROOT/build-$CONFIG_HASH"
STAGE_PREFIX="$OUT_ROOT/stage-$CONFIG_HASH"
EXE="$OUT_ROOT/out/bin/ffmpeg"
LICENSE_DST="$OUT_ROOT/out/bin/FFMPEG-LICENSE.txt"
JOBS="${FFMPEG_JOBS:-2}"
if [ -f "$EXE" ] && [ -f "$OUT_ROOT/.build-hash" ] && [ "$(cat "$OUT_ROOT/.build-hash")" = "$CONFIG_HASH" ]; then
  log "复用已构建的 ffmpeg: $EXE"
  exit 0
fi

mkdir -p "$OUT_ROOT"

log "[$TARGET] 开始配置裁剪版 FFmpeg (hash=$CONFIG_HASH)"
mkdir -p "$BUILD_DIR"
cd "$BUILD_DIR"
"$SRC_DIR/configure" --prefix="$STAGE_PREFIX" "${COMMON_FLAGS[@]}" "${ARCH_FLAGS[@]}"

log "[$TARGET] 开始编译（$JOBS 并行）"
make -j"$JOBS"
log "[$TARGET] 开始安装到 $STAGE_PREFIX"
make install

STAGED_EXE="$STAGE_PREFIX/bin/ffmpeg"
if [ ! -f "$STAGED_EXE" ]; then
  echo "[ffmpeg-build-linux] 未生成 $STAGED_EXE" >&2
  exit 1
fi
mkdir -p "$OUT_ROOT/out/bin"
cp -f "$STAGED_EXE" "$EXE"
cp -f "$SRC_DIR/LICENSE.md" "$LICENSE_DST"
printf '%s' "$CONFIG_HASH" > "$OUT_ROOT/.build-hash"

if [ "$RUN_VERSION" -eq 1 ]; then
  log "[$TARGET] 校验 ffmpeg -version"
  "$EXE" -version >/dev/null
fi

log "[$TARGET] 完成: $EXE ($(stat -c%s "$EXE") bytes)"
