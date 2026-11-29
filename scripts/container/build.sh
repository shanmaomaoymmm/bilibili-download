#!/usr/bin/env bash
# 容器化 Linux 全架构打包：在 Linux / WSL 中构建 builder 镜像，并产出全部安装包。
#
# 设计要点：
#   - 不依赖 Docker Hub：基础镜像由 USTC 源 debootstrap 后 docker import 得到。
#   - 交叉编译器与 Rust 工具链放在共享 base 镜像；GUI dev 包按架构分层。
#   - 打包容器内断网运行（--network none），依赖全部预置在镜像里。
#
# 用法：
#   bash scripts/container/build.sh                     # 全流程：建镜像 + 打包全部架构
#   bash scripts/container/build.sh --arch arm64        # 只处理指定架构
#   bash scripts/container/build.sh --images-only       # 只构建镜像
#   bash scripts/container/build.sh --package-only      # 只用已有镜像打包
#   bash scripts/container/build.sh --network host      # 放行容器网络（默认 none）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
CDIR="$(cd "$(dirname "$0")" && pwd)"

MIRROR="${BILI_APT_MIRROR:-https://mirrors.ustc.edu.cn/debian}"
ROOTFS_TAG="bili-dl-rootfs:local"
BASE_TAG="bili-builder-base:local"
PREFIX="bili-builder"
ARCHS=(x64 i386 arm64 armhf riscv64 loongarch64)
NETWORK="none"

SELECTED=()
IMAGES_ONLY=0
PACKAGE_ONLY=0

log() { printf '[container] %s\n' "$*"; }
die() { printf '[container] 错误: %s\n' "$*" >&2; exit 1; }

deb_arch() {
  case "$1" in
    x64) echo amd64 ;;
    i386) echo i386 ;;
    arm64) echo arm64 ;;
    armhf) echo armhf ;;
    riscv64) echo riscv64 ;;
    loongarch64) echo loong64 ;;
    *) die "未知架构: $1" ;;
  esac
}

while [ $# -gt 0 ]; do
  case "$1" in
    --arch) shift; SELECTED+=("${1:?--arch 需要一个架构名}") ;;
    --images-only) IMAGES_ONLY=1 ;;
    --package-only) PACKAGE_ONLY=1 ;;
    --network) shift; NETWORK="${1:?--network 需要一个值}" ;;
    -h|--help)
      sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) die "未知参数: $1" ;;
  esac
  shift
done

[ "${#SELECTED[@]}" -eq 0 ] && SELECTED=("${ARCHS[@]}")
for a in "${SELECTED[@]}"; do
  case "$a" in
    x64|i386|arm64|armhf|riscv64|loongarch64) ;;
    *) die "未知架构: $a（可选: ${ARCHS[*]}）" ;;
  esac
done

ensure_prereqs() {
  command -v apt-get >/dev/null 2>&1 || die "请在 Debian / Ubuntu 系 Linux（含 WSL）中运行"
  export DEBIAN_FRONTEND=noninteractive

  local need=0
  for t in curl docker debootstrap tar; do
    command -v "$t" >/dev/null 2>&1 || need=1
  done
  if [ "$need" -eq 1 ]; then
    log "安装基础工具（docker.io / docker-cli / debootstrap / curl）"
    apt-get update
    apt-get install -y --no-install-recommends \
      docker.io docker-cli debootstrap curl ca-certificates tar
  fi

  if ! docker info >/dev/null 2>&1; then
    log "启动 Docker 守护进程"
    if command -v systemctl >/dev/null 2>&1 && systemctl is-system-running >/dev/null 2>&1; then
      systemctl enable --now docker >/dev/null 2>&1 || true
    fi
    if ! docker info >/dev/null 2>&1; then
      nohup dockerd >/var/log/dockerd-container.log 2>&1 &
    fi
    local i
    for i in $(seq 1 30); do
      docker info >/dev/null 2>&1 && break
      sleep 1
    done
    docker info >/dev/null 2>&1 || die "Docker 启动失败，请查看 /var/log/dockerd-container.log"
  fi
}

build_rootfs() {
  if docker image inspect "$ROOTFS_TAG" >/dev/null 2>&1; then
    log "rootfs 镜像 $ROOTFS_TAG 已存在，跳过"
    return
  fi
  local tmp
  tmp="$(mktemp -d)"
  log "debootstrap 构建 Debian trixie rootfs（源: $MIRROR）"
  debootstrap --variant=minbase trixie "$tmp/rootfs" "$MIRROR"
  tar -C "$tmp/rootfs" -cf "$tmp/rootfs.tar" .
  docker import "$tmp/rootfs.tar" "$ROOTFS_TAG"
  rm -rf "$tmp"
}

build_images() {
  build_rootfs

  # Legacy docker builder (no buildx) has no --ignorefile flag. Place the
  # ignore file at the context root temporarily instead.
  cp "$CDIR/.dockerignore" "$ROOT/.dockerignore"
  local build_rc=0

  log "构建 base 镜像（交叉 gcc / Rust targets / Node / 依赖缓存）"
  docker build -f "$CDIR/Dockerfile.base" -t "$BASE_TAG" "$ROOT" || build_rc=$?

  local a da
  if [ "$build_rc" -eq 0 ]; then
    for a in "${SELECTED[@]}"; do
      da="$(deb_arch "$a")"
      log "构建 $a 架构镜像（DEB_ARCH=$da）"
      docker build -f "$CDIR/Dockerfile.builder" \
        --build-arg ARCH="$a" --build-arg DEB_ARCH="$da" \
        -t "$PREFIX:$a" "$ROOT" || { build_rc=$?; break; }
    done
  fi

  rm -f "$ROOT/.dockerignore"
  [ "$build_rc" -eq 0 ] || die "镜像构建失败（退出码 $build_rc）"
}

package_all() {
  mkdir -p "$ROOT/releases"
  local a
  for a in "${SELECTED[@]}"; do
    log "打包 $a（网络模式: $NETWORK）"
    docker run --rm --network "$NETWORK" \
      -v "$ROOT:/work" \
      -v "$CDIR/entrypoint.sh:/entrypoint.sh:ro" \
      -e "BILI_ARCH=$a" \
      "$PREFIX:$a" bash /entrypoint.sh "$a"
  done
}

main() {
  if [ "$PACKAGE_ONLY" -eq 0 ]; then
    ensure_prereqs
    build_images
  fi
  if [ "$IMAGES_ONLY" -eq 0 ]; then
    package_all
  fi
  log "完成，产物目录: $ROOT/releases"
}

main
