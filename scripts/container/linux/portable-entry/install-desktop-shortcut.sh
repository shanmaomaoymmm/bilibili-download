#!/usr/bin/env bash
# 安装桌面 / 应用菜单快捷方式，指向包内 GUI 安全入口。
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd -P)"
DATA_DIR="${XDG_DATA_HOME:-$HOME/.local/share}"
APP_DIR="$DATA_DIR/applications"
ICON="$ROOT/share/icons/hicolor/128x128/apps/bili-desktop.png"
DESKTOP_FILE="$APP_DIR/bili-dl.desktop"

mkdir -p "$APP_DIR"
cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Type=Application
Version=1.0
Name=Bilibili Downloader
GenericName=Bilibili Downloader
Comment=多功能哔哩哔哩下载器
Exec="$ROOT/bili-desktop" %f
Icon=$ICON
Terminal=false
Categories=Network;AudioVideo;
StartupNotify=true
EOF
chmod 644 "$DESKTOP_FILE"

if [ -d "$HOME/Desktop" ]; then
  cp -f "$DESKTOP_FILE" "$HOME/Desktop/Bilibili Downloader.desktop"
  chmod 755 "$HOME/Desktop/Bilibili Downloader.desktop"
fi

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APP_DIR" 2>/dev/null || true
fi

printf '已安装应用菜单快捷方式: %s\n' "$DESKTOP_FILE"
