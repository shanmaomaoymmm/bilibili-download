#!/usr/bin/env bash
# 移除 install-desktop-shortcut.sh 创建的快捷方式。
set -euo pipefail
DATA_DIR="${XDG_DATA_HOME:-$HOME/.local/share}"
rm -f "$DATA_DIR/applications/bili-dl.desktop"
rm -f "$HOME/Desktop/Bilibili Downloader.desktop"
printf '已移除 Bilibili Downloader 桌面快捷方式。\n'
