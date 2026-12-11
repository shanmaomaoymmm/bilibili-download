#!/usr/bin/env bash
# 容器化 Linux 全架构打包：在 Linux / WSL 中按需构建 builder 镜像，并产出安装包。
#
# 设计要点：
#   - 不依赖 Docker Hub：基础镜像由可达的 Debian 镜像 debootstrap 后 docker import 得到。
#   - 镜像源多候选自动探测（USTC 风控时自动降级），见 lib/mirrors.sh。
#   - 交叉编译器与 Rust 工具链放在共享 base 镜像；GUI dev 包按架构分层。
#   - 镜像按需构建：已存在的镜像直接复用，缺失时才联网下载依赖；无网络会明确提示。
#   - 打包容器内断网运行（--network none），依赖全部预置在镜像里。
#
# 用法：
#   bash scripts/container/build.sh                          # 当前架构 + 当前系统优先包类型（默认）
#   bash scripts/container/build.sh --arch x64 arm64         # 指定架构，空格/逗号分隔或重复传入
#   bash scripts/container/build.sh --type deb tgz           # 指定包类型，空格/逗号分隔或重复传入
#   bash scripts/container/build.sh --arch arm64 --type tgz  # 只打 arm64 便携版
#   bash scripts/container/build.sh --build-jobs 4           # 同时构建的架构数（不指定则自动）
#   bash scripts/container/build.sh --download-jobs 16       # 单镜像下载线程数（不指定则自动）
#   bash scripts/container/build.sh --images-only            # 只构建缺失镜像，不打包
#   bash scripts/container/build.sh --base-only              # 只构建共享 base 镜像
#   bash scripts/container/build.sh --network host           # 放行容器网络（默认 none）
#   bash scripts/container/build.sh --dry-run                # 只打印将走本机工具链还是 Docker
#   bash scripts/container/build.sh --help
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
CDIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=../lib/mirrors.sh
source "$CDIR/../lib/mirrors.sh"

# 默认空：由 require_network 按候选探测选出第一个可达源；
# BILI_APT_MIRROR 若指定则作为最高优先级候选（见 mirrors.sh）。
MIRROR=""
ROOTFS_TAG="bili-dl-rootfs:local"
BASE_TAG="bili-builder-base:local"
PREFIX="bili-builder"
ARCHS=(x64 i386 arm64 armhf riscv64 loongarch64 arm64-hw)
TYPES=(deb rpm tgz)
NETWORK="none"

# 本机架构/优先包类型：只打本机架构时直接走宿主工具链，不启动 Docker。
host_arch() {
  case "$(uname -m)" in
    x86_64|amd64) echo x64 ;;
    aarch64|arm64) echo arm64 ;;
    armv7*|armv6*) echo armhf ;;
    i386|i486|i586|i686) echo i386 ;;
    riscv64) echo riscv64 ;;
    loongarch64) echo loongarch64 ;;
    *) echo x64 ;;
  esac
}

host_type() {
  local id='' like=''
  if [ -r /etc/os-release ]; then
    id="$(grep -m1 '^ID=' /etc/os-release | cut -d= -f2- | tr -d '"' | tr '[:upper:]' '[:lower:]')"
    like="$(grep -m1 '^ID_LIKE=' /etc/os-release | cut -d= -f2- | tr -d '"' | tr '[:upper:]' '[:lower:]')"
  fi
  case "$id $like" in
    *debian*|*ubuntu*|*mint*|*raspbian*|*pop*|*kali*|*elementary*|*deepin*|*uos*) echo deb ;;
    *fedora*|*rhel*|*centos*|*rocky*|*alma*|*suse*|*arch*|*manjaro*) echo rpm ;;
    *) echo tgz ;;
  esac
}

BUILD_JOBS_RAW="${BILI_BUILD_JOBS:-auto}"       # auto / 正整数；优先级：命令行 > 环境变量 > auto
DOWNLOAD_JOBS_RAW="${BILI_DOWNLOAD_JOBS:-auto}"

SELECTED=()
SELECTED_TYPES=()
IMAGES_ONLY=0
BASE_ONLY=0
DRY_RUN=0

log() { printf '[container] %s\n' "$*"; }
die() { printf '[container] 错误: %s\n' "$*" >&2; exit 1; }

# 自动并发：按 CPU 核数与可用内存推导，避免小机器被并发拖垮。
cpu_cores() {
  local n
  n="$(nproc 2>/dev/null || true)"
  case "$n" in ''|*[!0-9]*) n="$(getconf _NPROCESSORS_ONLN 2>/dev/null || echo 1)" ;; esac
  case "$n" in ''|*[!0-9]*) n=1 ;; esac
  [ "$n" -ge 1 ] || n=1
  echo "$n"
}

mem_gb() {
  local kb
  if [ -r /proc/meminfo ]; then
    kb="$(awk '/^MemTotal:/ {print $2; exit}' /proc/meminfo 2>/dev/null || true)"
  fi
  case "$kb" in ''|*[!0-9]*) echo 0 ;; *) echo $(( kb / 1024 / 1024 )) ;; esac
}

auto_build_jobs() {
  local cores jobs mem
  cores="$(cpu_cores)"
  jobs=$(( (cores + 1) / 2 ))          # 每个镜像构建约占 1~2 核
  [ "$jobs" -gt 4 ] && jobs=4          # 上限 4，避免磁盘/内存争抢
  mem="$(mem_gb)"
  if [ "$mem" -gt 0 ]; then
    local mem_limit=$(( mem / 4 ))     # 按每个并发构建约 4 GB 内存估算
    [ "$mem_limit" -lt 1 ] && mem_limit=1
    [ "$jobs" -gt "$mem_limit" ] && jobs="$mem_limit"
  fi
  [ "$jobs" -lt 1 ] && jobs=1
  echo "$jobs"
}

auto_download_jobs() {
  local cores jobs
  cores="$(cpu_cores)"
  jobs=$(( cores * 2 ))                # 下载以网络等待为主，核数 x2
  [ "$jobs" -lt 4 ] && jobs=4
  # 上限 8：镜像站对过高并发会限流，反而造成大量包下载失败；
  # setup-loong-sysroot.sh 另有低并发补漏轮兜底。
  [ "$jobs" -gt 8 ] && jobs=8
  echo "$jobs"
}

normalize_jobs() {
  local name="$1" raw="$2" auto_fn="$3" value
  case "$raw" in
    auto|AUTO|'') value="$("$auto_fn")" ;;
    *[!0-9]*)
      die "$name 必须是正整数或 auto，收到: $raw"
      ;;
    *)
      value="$raw"
      [ "$value" -ge 1 ] || die "$name 必须是正整数或 auto，收到: $raw"
      ;;
  esac
  echo "$value"
}

deb_arch() {
  case "$1" in
    x64) echo amd64 ;;
    i386) echo i386 ;;
    arm64|arm64-hw) echo arm64 ;;
    armhf) echo armhf ;;
    riscv64) echo riscv64 ;;
    loongarch64) echo loong64 ;;
    *) die "未知架构: $1" ;;
  esac
}

# arm64-hw 复用 arm64 构建镜像（工具链相同），不单独构建镜像。
image_for() {
  case "$1" in
    arm64-hw) echo "$PREFIX:arm64" ;;
    *) echo "$PREFIX:$1" ;;
  esac
}

# 空格分隔的多个 token 会一直吃到下一个以 '-' 开头的参数为止；
# 每个 token 内部仍可用逗号分隔；重复传入同一参数会累加。
split_values() {
  local raw part
  _VALUES=()
  for raw in "$@"; do
    IFS=',' read -r -a _PARTS <<< "$raw"
    for part in "${_PARTS[@]}"; do
      part="${part//[[:space:]]/}"
      [ -n "$part" ] && _VALUES+=("$part")
    done
  done
}

collect_values() {
  local label="$1"; shift
  local -a tokens=()
  while [ $# -gt 0 ] && [[ "$1" != -* ]]; do
    tokens+=("$1")
    shift
  done
  [ "${#tokens[@]}" -gt 0 ] || die "$label 需要至少一个值"
  split_values "${tokens[@]}"
  COLLECTED=("${_VALUES[@]}")
  CONSUMED="${#tokens[@]}"
}

need_value() {
  local label="$1"; shift
  [ "$#" -ge 1 ] || die "$label 需要一个值"
}

while [ $# -gt 0 ]; do
  case "$1" in
    --arch|-A|-a|--architectures)
      shift
      collect_values '--arch' "$@"
      for a in "${COLLECTED[@]}"; do SELECTED+=("$a"); done
      shift "$CONSUMED"
      continue
      ;;
    --type|-T|-t|--types|--target)
      shift
      collect_values '--type' "$@"
      for t in "${COLLECTED[@]}"; do SELECTED_TYPES+=("$t"); done
      shift "$CONSUMED"
      continue
      ;;
    --build-jobs|-B)
      need_value '--build-jobs' "${@:2}"
      BUILD_JOBS_RAW="$2"
      shift 2
      continue
      ;;
    --download-jobs|-D)
      need_value '--download-jobs' "${@:2}"
      DOWNLOAD_JOBS_RAW="$2"
      shift 2
      continue
      ;;
    --images-only) IMAGES_ONLY=1; shift; continue ;;
    --base-only) BASE_ONLY=1; IMAGES_ONLY=1; shift; continue ;;
    --dry-run) DRY_RUN=1; shift; continue ;;
    --package-only)
      log "提示：--package-only 已废弃并忽略；脚本现在自动按需构建镜像，直接运行即可。"
      shift; continue
      ;;
    --network)
      need_value '--network' "${@:2}"
      NETWORK="$2"
      shift 2
      continue
      ;;
    -h|--help)
      sed -n '2,23p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) die "未知参数: $1" ;;
  esac
done

BUILD_JOBS="$(normalize_jobs '--build-jobs' "$BUILD_JOBS_RAW" auto_build_jobs)"
DOWNLOAD_JOBS="$(normalize_jobs '--download-jobs' "$DOWNLOAD_JOBS_RAW" auto_download_jobs)"
AUTO_NOTE=""
if [ "${BUILD_JOBS_RAW,,}" = auto ] && [ "${DOWNLOAD_JOBS_RAW,,}" = auto ]; then
  AUTO_NOTE="（自动推导）"
elif [ "${BUILD_JOBS_RAW,,}" = auto ]; then
  AUTO_NOTE="（构建并发自动推导）"
elif [ "${DOWNLOAD_JOBS_RAW,,}" = auto ]; then
  AUTO_NOTE="（下载线程自动推导）"
fi
log "并发: 构建镜像=$BUILD_JOBS，下载线程=$DOWNLOAD_JOBS$AUTO_NOTE"

# 架构：默认本机架构；all 表示全部；可逗号分隔或重复传入。--base-only 只准备共享 base。
if [ "$BASE_ONLY" -eq 1 ]; then
  SELECTED=()
else
  [ "${#SELECTED[@]}" -eq 0 ] && SELECTED=("$(host_arch)")
fi
for a in "${SELECTED[@]}"; do
  [ "$a" = "all" ] && { SELECTED=("${ARCHS[@]}"); break; }
done
for a in "${SELECTED[@]}"; do
  case "$a" in
    x64|i386|arm64|armhf|riscv64|loongarch64|arm64-hw) ;;
    *) die "未知架构: $a（可选: ${ARCHS[*]}）" ;;
  esac
done

# 包类型：默认当前系统优先类型；all 表示全部。
# installer / setup / portable 是跨平台通用别名。
[ "${#SELECTED_TYPES[@]}" -eq 0 ] && SELECTED_TYPES=("$(host_type)")
NORMALIZED_TYPES=()
for t in "${SELECTED_TYPES[@]}"; do
  case "$t" in
    all) NORMALIZED_TYPES=("${TYPES[@]}"); break ;;
    installer|setup)
      t="$(host_type)"
      [ "$t" = tgz ] && t=deb
      NORMALIZED_TYPES+=("$t")
      ;;
    portable) NORMALIZED_TYPES+=(tgz) ;;
    deb|rpm|tgz) NORMALIZED_TYPES+=("$t") ;;
    *) die "未知包类型: $t（可选: ${TYPES[*]} / installer / portable / all）" ;;
  esac
done
SELECTED_TYPES=("${NORMALIZED_TYPES[@]}")

# 只打本机架构时不需要 Docker：直接用宿主工具链调用 package-linux.mjs。
# 跨架构或 all 才走下面的容器构建流程。
NATIVE=0
if [ "${#SELECTED[@]}" -eq 1 ] && [ "${SELECTED[0]}" = "$(host_arch)" ]; then NATIVE=1; fi
TYPE_ARG="$(IFS=,; printf '%s' "${SELECTED_TYPES[*]}")"

if [ "$DRY_RUN" -eq 1 ]; then
  if [ "$NATIVE" -eq 1 ] && [ "$IMAGES_ONLY" -eq 0 ]; then
    log "DRY-RUN 本机架构 ${SELECTED[0]}：跳过 Docker，执行 node scripts/package-linux.mjs --arch ${SELECTED[0]} --type $TYPE_ARG"
  else
    log "DRY-RUN 跨架构/镜像模式：使用 Docker，架构=${SELECTED[*]}，类型=$TYPE_ARG"
  fi
  exit 0
fi

if [ "$IMAGES_ONLY" -eq 0 ] && [ "$NATIVE" -eq 1 ]; then
  log "目标 ${SELECTED[0]} 为本机架构，跳过 Docker，直接调用 package-linux.mjs（类型: $TYPE_ARG）"
  exec node "$ROOT/scripts/package-linux.mjs" --arch "${SELECTED[0]}" --type "$TYPE_ARG"
fi

# 只有确实需要下载时才检查网络；镜像齐全时全流程可离线完成。
# 检查时从 lib/mirrors.sh 的候选里挑第一个可达的 Debian 镜像，
# 后续 rootfs / builder 都用它。USTC 等被风控的源会自动跳过。
require_network() {
  if command -v curl >/dev/null 2>&1; then
    local picked
    if picked="$(pick_apt_mirror)"; then
      log "网络可用，Debian 镜像选用: $picked"
      MIRROR="$picked"
      return 0
    fi
    die "未检测到可用网络：安装依赖/构建镜像需要从 ${MIRROR_APT_CANDIDATES[*]} 中任一镜像站下载。请联网后重试；镜像已就绪时脚本不会联网。"
  fi
  log "未安装 curl，网络连通性将由 apt / debootstrap 的实际下载结果验证"
  MIRROR="${BILI_APT_MIRROR:-${MIRROR_APT_CANDIDATES[0]}}"
}

image_exists() {
  docker image inspect "$1" >/dev/null 2>&1
}

# 并发构建一组架构镜像，返回是否有失败。构建日志带架构前缀，避免交错难读。
build_one_image() {
  local a="$1" da
  da="$(deb_arch "$a")"
  log "构建 $a 架构镜像（DEB_ARCH=$da，下载线程=$DOWNLOAD_JOBS）"
  if docker build -f "$CDIR/Dockerfile.builder" \
      --build-arg ARCH="$a" --build-arg DEB_ARCH="$da" \
      --build-arg BILI_DOWNLOAD_JOBS="$DOWNLOAD_JOBS" \
      --build-arg BILI_APT_MIRROR="$MIRROR" \
      -t "$PREFIX:$a" "$ROOT" 2>&1 | sed "s/^/[$a] /"; then
    return 0
  fi
  return 1
}

# 把待构建架构按 BUILD_JOBS 分批并发；任一批失败立即中止（其余后台任务仍等待收尾）。
run_build_batch() {
  local rc=0 a
  local -a pids=() names=()
  for a in "$@"; do
    build_one_image "$a" &
    pids+=("$!")
    names+=("$a")
  done
  local i
  for i in "${!pids[@]}"; do
    if ! wait "${pids[$i]}"; then
      log "错误：${names[$i]} 镜像构建失败"
      rc=1
    fi
  done
  return "$rc"
}

ensure_prereqs() {
  command -v apt-get >/dev/null 2>&1 || die "请在 Debian / Ubuntu 系 Linux（含 WSL）中运行"
  export DEBIAN_FRONTEND=noninteractive

  local need=0
  for t in curl docker debootstrap tar xz; do
    command -v "$t" >/dev/null 2>&1 || need=1
  done
  if [ "$need" -eq 1 ]; then
    require_network
    log "安装基础工具（docker.io / docker-cli / debootstrap / curl / xz-utils）"
    apt-get update || die "无法访问 apt 源，请检查网络或设置 BILI_APT_MIRROR。"
    apt-get install -y --no-install-recommends \
      docker.io docker-cli debootstrap curl ca-certificates tar xz-utils \
      || die "基础工具安装失败，请检查网络或 apt 源。"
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
  image_exists "$ROOTFS_TAG" && { log "rootfs 镜像 $ROOTFS_TAG 已存在，跳过"; return; }
  local tmp
  tmp="$(mktemp -d)"
  log "debootstrap 构建 Debian trixie rootfs（源: $MIRROR）"
  debootstrap --variant=minbase trixie "$tmp/rootfs" "$MIRROR" \
    || die "debootstrap 失败：无法从 $MIRROR 下载 rootfs，请检查网络；可用 BILI_APT_MIRROR 换源。"
  tar -C "$tmp/rootfs" -cf "$tmp/rootfs.tar" .
  docker import "$tmp/rootfs.tar" "$ROOTFS_TAG"
  rm -rf "$tmp"
}

build_images() {
  local need_base=0 build_rc=0 a da
  local missing=()

  image_exists "$BASE_TAG" || need_base=1
  for a in "${SELECTED[@]}"; do
    # arm64-hw 复用 arm64 镜像，不单独构建；检查 arm64 镜像是否存在即可。
    [ "$a" = "arm64-hw" ] && continue
    image_exists "$(image_for "$a")" || missing+=("$a")
  done

  if [ "$need_base" -eq 0 ] && [ "${#missing[@]}" -eq 0 ]; then
    log "镜像已就绪，跳过构建（需要强制重建时请先 docker rmi 对应镜像）"
    return
  fi

  require_network
  log "Debian 镜像选用: $MIRROR"
  # base 重建后，架构镜像需要同步重建，避免依赖旧 base。
  [ "$need_base" -eq 1 ] && missing=("${SELECTED[@]}")

  if [ "$need_base" -eq 1 ]; then
    if ! image_exists "$ROOTFS_TAG"; then build_rootfs; fi
  fi

  # Legacy docker builder (no buildx) has no --ignorefile flag. Place the
  # ignore file at the context root temporarily instead.
  cp "$CDIR/.dockerignore" "$ROOT/.dockerignore"

  if [ "$need_base" -eq 1 ]; then
    log "构建 base 镜像（交叉 gcc / Rust targets / Node / 依赖缓存）"
    docker build -f "$CDIR/Dockerfile.base" -t "$BASE_TAG" "$ROOT" || build_rc=$?
  else
    log "base 镜像已存在，跳过"
  fi

  if [ "$build_rc" -eq 0 ]; then
    local -a batch=()
    for a in "${SELECTED[@]}"; do
      # arm64-hw 复用 arm64 镜像，不构建独立镜像。
      [ "$a" = "arm64-hw" ] && continue
      if image_exists "$(image_for "$a")" && [ "$need_base" -eq 0 ]; then
        log "$a 架构镜像已存在，跳过"
        continue
      fi
      batch+=("$a")
      if [ "${#batch[@]}" -ge "$BUILD_JOBS" ]; then
        run_build_batch "${batch[@]}" || build_rc=1
        batch=()
        [ "$build_rc" -eq 0 ] || break
      fi
    done
    if [ "$build_rc" -eq 0 ] && [ "${#batch[@]}" -gt 0 ]; then
      run_build_batch "${batch[@]}" || build_rc=1
    fi
    log "架构镜像并发数: $BUILD_JOBS"
  fi

  rm -f "$ROOT/.dockerignore"
  [ "$build_rc" -eq 0 ] || die "镜像构建失败（退出码 $build_rc）。请检查网络能否访问镜像源候选（${MIRROR_APT_CANDIDATES[*]}）；若需强制重建，先 docker rmi 对应镜像。"
}

package_all() {
  mkdir -p "$ROOT/releases"
  local a types_csv
  types_csv="$(IFS=,; echo "${SELECTED_TYPES[*]}")"
  log "包类型: $types_csv"

  # 全新克隆没有 .deps-cache/ffmpeg-src。若直接挂载空目录会遮住镜像内预置的
  # FFmpeg 源码，导致 tar.gz 构建失败。只有宿主缓存确实完整时才覆盖挂载。
  local -a ffmpeg_mounts=()
  local host_ffmpeg="$ROOT/.deps-cache/ffmpeg-src/ffmpeg-7.1.1/configure"
  if [ -f "$host_ffmpeg" ]; then
    ffmpeg_mounts=(-v "$ROOT/.deps-cache/ffmpeg-src:/opt/ffmpeg-src:ro")
    log "使用宿主 FFmpeg 源码缓存: $ROOT/.deps-cache/ffmpeg-src"
  else
    log "宿主无 FFmpeg 源码缓存，使用镜像内预置的 /opt/ffmpeg-src"
  fi

  for a in "${SELECTED[@]}"; do
    log "打包 $a（网络模式: $NETWORK）"
    # arm64-hw 麒麟专用包只支持 tar.gz；其余架构用选定的全部类型。
    local arch_types="$types_csv"
    [ "$a" = "arm64-hw" ] && arch_types="tgz"
    docker run --rm --network "$NETWORK" \
      -v "$ROOT:/work" \
      -v "$CDIR/entrypoint.sh:/entrypoint.sh:ro" \
      "${ffmpeg_mounts[@]}" \
      -e "BILI_ARCH=$a" \
      -e "BILI_TYPES=$arch_types" \
      -e "BILI_CARGO_OFFLINE=${BILI_CARGO_OFFLINE:-true}" \
      -e "BILI_ALLOW_APT=${BILI_ALLOW_APT:-0}" \
      "$(image_for "$a")" bash /entrypoint.sh "$a"
  done
}

main() {
  ensure_prereqs
  build_images
  if [ "$IMAGES_ONLY" -eq 0 ]; then
    package_all
  fi
  log "完成，产物目录: $ROOT/releases"
}

main
