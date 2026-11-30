#!/usr/bin/env bash
# 兼容入口：实际脚本已移到 scripts/container/linux/build.sh。
# 保留此转发是为了不破坏已有命令与文档路径；新脚本与镜像源探测均在 linux/。
exec bash "$(cd "$(dirname "$0")" && pwd)/linux/build.sh" "$@"
