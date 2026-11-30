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
export CARGO_NET_OFFLINE=true
export PNPM_CONFIG_OFFLINE=true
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
pnpm install --offline --frozen-lockfile --store-dir /root/.local/share/pnpm/store

echo "[entrypoint] 构建 Web 前端"
pnpm --filter @bili/desktop build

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
