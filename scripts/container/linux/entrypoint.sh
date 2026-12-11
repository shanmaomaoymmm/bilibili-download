#!/usr/bin/env bash
# 容器内打包入口：项目源码由 -v $PWD:/work 挂载进来，离线完成前端+Rust 编译与打包。
set -euo pipefail

ARCH="${1:-${BILI_ARCH:-}}"
[ -n "$ARCH" ] || { echo "[entrypoint] 缺少架构参数" >&2; exit 1; }

TYPE_RAW="${2:-${BILI_TYPES:-deb,rpm,tgz}}"
IFS=',' read -r -a TYPES <<< "$TYPE_RAW"
TYPES=("${TYPES[@]//[[:space:]]/}")
[ "${#TYPES[@]}" -gt 0 ] || { echo "[entrypoint] 缺少包类型" >&2; exit 1; }

has_type() {
  local t
  for t in "${TYPES[@]}"; do
    [ "$t" = "$1" ] && return 0
  done
  return 1
}

cd /work
export DEBIAN_FRONTEND=noninteractive
# 默认离线复用镜像缓存；当缓存缺包时可由 BILI_CARGO_OFFLINE=false 放行网络解析。
export CARGO_NET_OFFLINE="${BILI_CARGO_OFFLINE:-true}"
export PNPM_CONFIG_OFFLINE=true
# node_modules 由入口显式按镜像内 store 安装完毕，避免 pnpm run 时重复校验并切换 store。
export npm_config_verify_deps_before_run=false
export PATH="/root/.cargo/bin:/root/.local/share/pnpm:$PATH"

# 仓库自带的 .cargo/config.toml 也有 source.bili（默认清华），而镜像里的
# cargo 缓存源是构建时按可用性选出的（风控时会换源）。项目配置优先级高于
# $CARGO_HOME 配置，若两者 registry 不一致，离线解析会找不到缓存包。
# 用包装器给所有 cargo 调用（含 tauri 内部调用）显式注入镜像内的源名与
# registry，保证离线依赖解析与预热缓存一致；命令行 --config 优先级最高。
CARGO_WRAP=/tmp/bili-cargo-bin
mkdir -p "$CARGO_WRAP"
cat > "$CARGO_WRAP/cargo" <<'WRAP'
#!/bin/sh
REG="$(sed -n 's/^registry = "sparse+\(.*\)\/"$/\1/p' /root/.cargo/config.toml 2>/dev/null | head -1)"
if [ -n "$REG" ]; then
  exec /root/.cargo/bin/cargo \
    --config 'source.crates-io.replace-with="bili"' \
    --config "source.bili.registry=\"sparse+${REG}/\"" \
    "$@"
fi
exec /root/.cargo/bin/cargo --config 'source.crates-io.replace-with="bili"' "$@"
WRAP
chmod +x "$CARGO_WRAP/cargo"
export PATH="$CARGO_WRAP:$PATH"

echo "[entrypoint] 架构: $ARCH，包类型: ${TYPES[*]}，离线安装前端依赖"
# 显式指定镜像内 store：/work 是挂载卷，跨文件系统无法硬链接，
# 不指定的话 pnpm 会改用 /work/node_modules/.pnpm-store 导致离线缓存未命中。
# 镜像预热时锁定的依赖版本可能落后于仓库（例如 api 从 2.12 升到 2.13），
# 离线缺 tarball 时回退在线安装；--network none 下会快速失败并提示原因。
if ! pnpm install --offline --frozen-lockfile --store-dir /root/.local/share/pnpm/store; then
  echo "[entrypoint] 离线依赖不完整，回退在线安装（需要 --network host）"
  unset PNPM_CONFIG_OFFLINE
  pnpm install --frozen-lockfile --store-dir /root/.local/share/pnpm/store
fi

# tar.gz 自包含依赖收集需要 patchelf。镜像未预置时仅在显式放行 apt 的联网构建中补装。
if ! command -v patchelf >/dev/null 2>&1; then
  if [ "${BILI_ALLOW_APT:-0}" != "1" ]; then
    echo "[entrypoint] 缺少 patchelf；请在镜像中预装，或用 --network host 并设 BILI_ALLOW_APT=1" >&2
    exit 1
  fi
  echo "[entrypoint] 安装 patchelf"
  apt-get update -o Acquire::Retries=5 >/dev/null
  apt-get install -y --no-install-recommends patchelf >/dev/null
fi

echo "[entrypoint] 构建 Web 前端"
pnpm --filter @bili/desktop build

# 老镜像可能没有保留 loong64 运行时 .deb（tar.gz 自包含依赖需要）。
if [ "$ARCH" = loongarch64 ] && [ ! -d /opt/loong64-runtime-debs ]; then
  if [ "${BILI_ALLOW_APT:-0}" != "1" ]; then
    echo "[entrypoint] 镜像缺少 loong64 运行时包；请用 --network host 并设 BILI_ALLOW_APT=1" >&2
    exit 1
  fi
  echo "[entrypoint] 准备 loong64 运行时包（首次会下载 sid loong64 依赖）"
  # 用工作区挂载的当前脚本，镜像内 /opt 的副本可能是旧版（不保留 .deb）。
  bash /work/scripts/setup-loong-sysroot.sh
fi

echo "[entrypoint] 调用 package-linux.mjs"
case "$ARCH" in
  loongarch64)
    # tauri-bundler 不认 loongarch64：tar.gz 由 package-linux.mjs 手工组装，
    # deb/rpm 分别由 build-loong-deb.sh 与 build-loong-rpm.sh 从 tar.gz 构造。
    if has_type tgz; then
      node scripts/package-linux.mjs loongarch64 tgz
    fi
    if has_type deb; then
      bash scripts/build-loong-deb.sh
    fi
    if has_type rpm; then
      bash scripts/build-loong-rpm.sh
    fi
    ;;
  arm64-hw)
    # 麒麟 Kirin 专用便携包：仅 tar.gz，由 package-linux.mjs 内置 Mesa 25 + shim。
    node scripts/package-linux.mjs arm64-hw tgz
    ;;
  *)
    args=()
    has_type deb && args+=(deb)
    has_type rpm && args+=(rpm)
    has_type tgz && args+=(tgz)
    if [ "${#args[@]}" -eq 0 ]; then
      echo "[entrypoint] 无有效包类型（可选: deb rpm tgz）" >&2
      exit 1
    fi
    node scripts/package-linux.mjs "$ARCH" "${args[@]}"
    ;;
esac

echo "[entrypoint] 完成: $ARCH"
