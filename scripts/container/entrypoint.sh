#!/usr/bin/env bash
# 容器内打包入口：项目源码由 -v $PWD:/work 挂载进来，离线完成前端+Rust 编译与打包。
set -euo pipefail

ARCH="${1:-${BILI_ARCH:-}}"
[ -n "$ARCH" ] || { echo "[entrypoint] 缺少架构参数" >&2; exit 1; }

cd /work
export DEBIAN_FRONTEND=noninteractive
export CARGO_NET_OFFLINE=true
export PNPM_CONFIG_OFFLINE=true
export PATH="/root/.cargo/bin:/root/.local/share/pnpm:$PATH"

echo "[entrypoint] 架构: $ARCH，离线安装前端依赖"
# 显式指定镜像内 store：/work 是挂载卷，跨文件系统无法硬链接，
# 不指定的话 pnpm 会改用 /work/node_modules/.pnpm-store 导致离线缓存未命中。
pnpm install --offline --frozen-lockfile --store-dir /root/.local/share/pnpm/store

echo "[entrypoint] 构建 Web 前端"
pnpm --filter @bili/desktop build

echo "[entrypoint] 调用 package-linux.mjs"
case "$ARCH" in
  loongarch64)
    # tauri-bundler 不认 loongarch64：只打 tar.gz，再手工构造 deb
    node scripts/package-linux.mjs loongarch64 tgz
    bash scripts/build-loong-deb.sh
    ;;
  *)
    node scripts/package-linux.mjs "$ARCH"
    ;;
esac

echo "[entrypoint] 完成: $ARCH"
