#!/usr/bin/env bash
# 在 MSYS2 中从源码生成裁剪版 FFmpeg（仅保留本项目需要的 DASH 合流能力）。
# 由 scripts/build-ffmpeg.mjs 调用，不直接供用户执行。
set -euo pipefail

TARGET="$1"
SRC_ROOT="$2"
OUT_ROOT="$3"
FFMPEG_VERSION="${FFMPEG_VERSION:-7.1.1}"

SRC_DIR="$SRC_ROOT/ffmpeg-$FFMPEG_VERSION"
TAR="$SRC_ROOT/ffmpeg-$FFMPEG_VERSION.tar.xz"
log() { printf '[ffmpeg-build] %s\n' "$*"; }

mkdir -p "$SRC_ROOT" "$OUT_ROOT"

# ---- 1. 下载并解压源码 ----
if [ ! -f "$SRC_DIR/configure" ]; then
  log "准备 FFmpeg $FFMPEG_VERSION 源码"
  URLS=(
    "https://mirrors.tuna.tsinghua.edu.cn/ffmpeg/releases/ffmpeg-$FFMPEG_VERSION.tar.xz"
    "https://ffmpeg.org/releases/ffmpeg-$FFMPEG_VERSION.tar.xz"
    "https://ghfast.top/https://github.com/FFmpeg/FFmpeg/releases/download/n$FFMPEG_VERSION/ffmpeg-$FFMPEG_VERSION.tar.xz"
  )
  if [ ! -f "$TAR" ]; then
    ok=0
    for url in "${URLS[@]}"; do
      log "尝试下载: $url"
      if curl -fL --retry 2 --max-time 900 "$url" -o "$TAR.tmp"; then
        mv -f "$TAR.tmp" "$TAR"
        ok=1
        break
      fi
      rm -f "$TAR.tmp"
    done
    if [ "$ok" -ne 1 ]; then
      echo "[ffmpeg-build] 无法下载 FFmpeg 源码" >&2
      exit 1
    fi
  fi
  tar -xJf "$TAR" -C "$SRC_ROOT"
fi

if [ ! -f "$SRC_DIR/configure" ]; then
  echo "[ffmpeg-build] 源码不完整: $SRC_DIR/configure 不存在" >&2
  exit 1
fi

# ---- 2. 按目标选择工具链 ----
case "$TARGET" in
  x64)
    ARCH_FLAGS=(--arch=x86_64 --target-os=mingw32 --cross-prefix=x86_64-w64-mingw32-)
    RUN_VERSION=1
    ;;
  x86)
    ARCH_FLAGS=(--arch=x86 --target-os=mingw32 --cross-prefix=i686-w64-mingw32-)
    RUN_VERSION=1
    ;;
  arm64)
    # clangarm64/bin 里的 clang 是 ARM64 二进制，x64 开发机无法执行。
    # 使用 MINGW64 环境的 x64 主机 clang 交叉编译，sysroot 指向 /clangarm64。
    CC_CMD="clang --target=aarch64-w64-mingw32 --sysroot=/clangarm64 -resource-dir=/clangarm64/lib/clang/23 -fuse-ld=lld -rtlib=compiler-rt -unwindlib=libunwind"
    CXX_CMD="clang++ --target=aarch64-w64-mingw32 --sysroot=/clangarm64 -resource-dir=/clangarm64/lib/clang/23 -fuse-ld=lld -rtlib=compiler-rt -unwindlib=libunwind"
    ARCH_FLAGS=(
      --enable-cross-compile
      --arch=aarch64
      --target-os=mingw32
      --sysroot=/clangarm64
      --cc="$CC_CMD"
      --cxx="$CXX_CMD"
      --ar=/mingw64/bin/llvm-ar
      --nm=/mingw64/bin/llvm-nm
      --ranlib=/mingw64/bin/llvm-ranlib
      --strip=/mingw64/bin/llvm-strip
      --extra-libs=-lbcrypt
    )
    command -v clang >/dev/null || { echo "[ffmpeg-build] 缺少 x64 主机 clang" >&2; exit 1; }
    [ -x /mingw64/bin/llvm-ar ] || { echo "[ffmpeg-build] 缺少 /mingw64/bin/llvm-ar" >&2; exit 1; }
    RUN_VERSION=0  # ARM64 exe 无法在 x64 开发机直接运行
    ;;
  *)
    echo "[ffmpeg-build] 未知目标: $TARGET（可用 x64/x86/arm64）" >&2
    exit 1
    ;;
esac

# ---- 3. 最小化功能集：只为本地 M4S -> MP4 stream copy 合流 ----
COMMON_FLAGS=(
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
  --enable-small
  --disable-asm
  --enable-static
  --disable-shared
  --pkg-config-flags=--static
  --extra-ldflags=-static
  --ar=ar
  --nm=nm
  --ranlib=ranlib
  --strip=strip
  --host_cc=gcc
)

CONFIG_SIGNATURE="$FFMPEG_VERSION|$TARGET|${COMMON_FLAGS[*]}|${ARCH_FLAGS[*]}"
CONFIG_HASH="$(printf '%s' "$CONFIG_SIGNATURE" | sha256sum | cut -d' ' -f1)"

# 构建目录按配置 hash 隔离，避免删除大目录（安全 hook 会拦截 rm -rf）。
BUILD_DIR="$OUT_ROOT/build-$CONFIG_HASH"
STAGE_PREFIX="$OUT_ROOT/stage-$CONFIG_HASH"
EXE="$OUT_ROOT/out/bin/ffmpeg.exe"
LICENSE_DST="$OUT_ROOT/out/bin/FFMPEG-LICENSE.txt"
JOBS="${FFMPEG_JOBS:-2}"
if [ -f "$EXE" ] && [ -f "$OUT_ROOT/.build-hash" ] && [ "$(cat "$OUT_ROOT/.build-hash")" = "$CONFIG_HASH" ]; then
  log "复用已构建的 ffmpeg.exe: $EXE"
  exit 0
fi

log "[$TARGET] 开始配置裁剪版 FFmpeg"
mkdir -p "$BUILD_DIR"
cd "$BUILD_DIR"

# configure 的 stdatomic 探测会链接并运行一个 test.exe。Windows Defender /
# 索引服务偶发锁定 /tmp 下的临时可执行文件，导致 "Permission denied"，被
# configure 误判为「编译器不支持 C11 stdatomic」，从而回退到 FFmpeg 自带的
# compat/atomics/win32/stdatomic.h。该头用逗号表达式 (MemoryBarrier(), *p)，
# 在 clang 下 MemoryBarrier() 是 __asm__ 语句，触发 "expected expression"。
# 把探测临时目录放到构建目录内，避开 /tmp 的锁竞争。
export TMPDIR="$BUILD_DIR/.ffconf"
mkdir -p "$TMPDIR"

"$SRC_DIR/configure" --prefix="$STAGE_PREFIX" "${COMMON_FLAGS[@]}" "${ARCH_FLAGS[@]}"

# 保险：即便探测仍被误判，也不能使用 win32 原子兼容头。已实测本机主机 clang
# 交叉编译原生支持 C11 stdatomic（编译+链接均通过），直接用编译器自带实现。
if [ "$TARGET" = "arm64" ]; then
  CONFIG_MAK="$BUILD_DIR/ffbuild/config.mak"
  if grep -q 'compat/atomics/win32' "$CONFIG_MAK"; then
    log "stdatomic 探测被误判，移除 win32 原子兼容头，改用 clang 原生 stdatomic"
    sed -i 's|-I\$(SRC_PATH)/compat/atomics/win32 ||' "$CONFIG_MAK"
  fi
fi

log "[$TARGET] 开始编译（$JOBS 并行）"
# Windows 上 Defender/索引服务偶尔会短暂锁定 MSYS2 工具链或中间文件，
# 表现为一次性的 "Permission denied" / "Device or resource busy"。
# 失败后降到单并行重试两次；真实编译错误仍会在三次都失败后暴露。
retry_make() {
  local attempt=1
  local jobs="$1"
  shift
  while ! make -j"$jobs" "$@"; do
    if [ "$attempt" -ge 3 ]; then
      return 1
    fi
    attempt=$((attempt + 1))
    jobs=1
    log "编译步骤失败，重试 $attempt/3（单并行）: make $*"
    sleep 2
  done
}

retry_make "$JOBS"
retry_make 1 install

STAGED_EXE="$STAGE_PREFIX/bin/ffmpeg.exe"
if [ ! -f "$STAGED_EXE" ]; then
  echo "[ffmpeg-build] 未生成 $STAGED_EXE" >&2
  exit 1
fi
mkdir -p "$OUT_ROOT/out/bin"
cp -f "$STAGED_EXE" "$EXE"
cp -f "$SRC_DIR/LICENSE.md" "$LICENSE_DST"
printf '%s' "$CONFIG_HASH" > "$OUT_ROOT/.build-hash"

if [ "$RUN_VERSION" -eq 1 ]; then
  "$EXE" -version >/dev/null
fi

log "[$TARGET] 完成: $EXE ($(stat -c%s "$EXE") bytes)"
