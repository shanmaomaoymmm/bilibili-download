#!/usr/bin/env bash
# 容器化 macOS 交叉打包入口：在 Linux / WSL 中构建 builder 镜像并产出 dmg/app.zip。
#
# 参考 scripts/container/build.sh 的 Linux 多架构流程：镜像按需构建、产物写到 releases/。
# 原则（见 docs/LINUX-PACKAGE.md）：不依赖 Docker Hub / ghcr.io，尽量国内服务器。
# 基础镜像复用 Linux 侧本地构建的 bili-builder-base:local；zig / macOS SDK /
# crates / npm 全部走国内可达源并做 SHA256 校验。镜像只在本机使用，禁止发布；
# SDK 仅作为编译输入，不随产物分发。
#
# 用法：
#   bash scripts/container/macos/build.sh                         # 三架构全打
#   bash scripts/container/macos/build.sh --arch arm64            # 只打 Apple Silicon
#   bash scripts/container/macos/build.sh --arch arm64 x64        # 空格分隔
#   bash scripts/container/macos/build.sh --arch arm64,x64        # 逗号分隔
#   bash scripts/container/macos/build.sh --version 0.1.0 --deployment-target 11.0
#   bash scripts/container/macos/build.sh --rebuild-image         # 强制重建镜像
#   bash scripts/container/macos/build.sh --network none          # 断网打包（需预热缓存）
#   bash scripts/container/macos/build.sh --dry-run               # 只打印命令
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
CDIR="$(cd "$(dirname "$0")" && pwd)"
IMAGE="${BILI_MACOS_IMAGE:-bili-macos-builder:local}"
BASE_IMAGE="${BILI_MACOS_BASE_IMAGE:-bili-builder-base:local}"

ARCHS=()
VERSION=""
DEPLOY="11.0"
OUT="releases"
NETWORK="host"
REBUILD=0
DRY_RUN=0
EXTRA=()

log() { printf '[macos-container] %s\n' "$*"; }
die() { printf '[macos-container] 错误: %s\n' "$*" >&2; exit 1; }
need_value() { [ "$#" -ge 2 ] || die "$1 需要一个值"; }

collect_archs() {
  local part
  for part in "$@"; do
    IFS=',' read -r -a pieces <<< "$part"
    for p in "${pieces[@]}"; do
      p="${p//[[:space:]]/}"
      [ -n "$p" ] || continue
      # 与 Linux 入口一致使用 arm64/x64，兼容旧写法 aarch64/x86_64；
      # 对内容器仍传 Rust target 名，文件名映射由主脚本完成。
      case "$p" in
        arm64|aarch64) p=aarch64 ;;
        x64|x86_64) p=x86_64 ;;
        universal|all) ;;
        *) die "未知架构: $p（可选 arm64/x64/universal/all）" ;;
      esac
      ARCHS+=("$p")
    done
  done
}

while [ $# -gt 0 ]; do
  case "$1" in
    --arch|-A)
      need_value '--arch' "${@:2}"
      shift
      tokens=()
      while [ $# -gt 0 ] && [[ "$1" != -* ]]; do tokens+=("$1"); shift; done
      [ "${#tokens[@]}" -gt 0 ] || die '--arch 需要至少一个值'
      collect_archs "${tokens[@]}"
      continue
      ;;
    --version) need_value '--version' "${@:2}"; VERSION="$2"; shift 2 ;;
    --deployment-target) need_value '--deployment-target' "${@:2}"; DEPLOY="$2"; shift 2 ;;
    --out) need_value '--out' "${@:2}"; OUT="$2"; shift 2 ;;
    --network) need_value '--network' "${@:2}"; NETWORK="$2"; shift 2 ;;
    --rebuild-image) REBUILD=1; shift ;;
    --dry-run) DRY_RUN=1; shift ;;
    --help|-h)
      sed -n '2,20p' "${BASH_SOURCE[0]}"
      exit 0
      ;;
    *) EXTRA+=("$1"); shift ;;
  esac
done

[ "${#ARCHS[@]}" -gt 0 ] || ARCHS=(aarch64 x86_64 universal)
for a in "${ARCHS[@]}"; do
  case "$a" in aarch64|x86_64|universal) ;; *) die "未知架构: $a" ;; esac
done
case "$NETWORK" in host|none) ;; *) die "--network 只能是 host 或 none" ;; esac

ARCHS_CSV="$(IFS=,; printf '%s' "${ARCHS[*]}")"

BUILD_CMD=(docker build -f "$CDIR/Dockerfile" -t "$IMAGE" --build-arg "BASE_IMAGE=$BASE_IMAGE" "$ROOT")
RUN_CMD=(docker run --rm -i --network "$NETWORK" -v "$ROOT:/workspace" -w /workspace
         -e "SDKROOT=/opt/MacOSX11.3.sdk" -e "MACOSX_DEPLOYMENT_TARGET=$DEPLOY"
         "$IMAGE" bash scripts/build-macos-from-linux.sh
         --arch "$ARCHS_CSV" --deployment-target "$DEPLOY" --out "$OUT")
[ -n "$VERSION" ] && RUN_CMD+=(--version "$VERSION")
RUN_CMD+=("${EXTRA[@]}")

if [ "$DRY_RUN" -eq 1 ]; then
  printf '%q ' "${BUILD_CMD[@]}"; printf '\n'
  printf '%q ' "${RUN_CMD[@]}"; printf '\n'
  exit 0
fi

command -v docker >/dev/null 2>&1 || die "未找到 docker；Linux/WSL 中需先安装并启动 Docker"

# 基础镜像来自 Linux 侧的 debootstrap（国内源），不回退到 Docker Hub / ghcr.io。
# 全新克隆尚未构建 base 时自动按需构建，保证一条命令可跑通；--base-only 只建 base。
if ! docker image inspect "$BASE_IMAGE" >/dev/null 2>&1; then
  log "本地缺少基础镜像 $BASE_IMAGE，自动从国内 Debian 源构建（不拉取 Docker Hub）"
  bash "$ROOT/scripts/container/build.sh" --base-only \
    || die "基础镜像构建失败；可手动执行 bash scripts/container/build.sh --base-only 查看日志"
fi

if [ "$REBUILD" -eq 1 ] || ! docker image inspect "$IMAGE" >/dev/null 2>&1; then
  # 预下载 zig / SDK 到 .cache/macos-deps（宿主侧更快，且 SHA256 校验），
  # Dockerfile 用 COPY 读缓存，避免容器内慢速下载。已有缓存会自动跳过。
  log "检查/准备交叉编译依赖（zig + macOS SDK）"
  bash "$CDIR/prepare-deps.sh"

  # Legacy docker builder 没有 --ignorefile；临时把 .dockerignore 放到上下文
  # 根目录，否则 15GB 的 target/ 会被当作构建上下文传给 daemon 导致卡死。
  # 构建前后都维护现场，退出（含失败）时通过 trap 清理。
  DOCKERIGNORE_STAGED=0
  if [ ! -e "$ROOT/.dockerignore" ]; then
    cp "$CDIR/.dockerignore" "$ROOT/.dockerignore"
    DOCKERIGNORE_STAGED=1
    trap 'rm -f "$ROOT/.dockerignore"' EXIT
  fi
  log "构建镜像 $IMAGE（基础镜像 $BASE_IMAGE）"
  "${BUILD_CMD[@]}"
  [ "$DOCKERIGNORE_STAGED" -eq 1 ] && { rm -f "$ROOT/.dockerignore"; trap - EXIT; }
else
  log "复用已有镜像 $IMAGE"
fi

log "开始打包：${ARCHS[*]}，输出目录 $OUT"
"${RUN_CMD[@]}"
log "完成；产物位于 $ROOT/$OUT"
