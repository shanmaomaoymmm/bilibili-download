#!/usr/bin/env bash
# WSL 环境初始化：中文支持 + 命令行补全 + Tauri Linux 构建依赖。
# 用法：在 WSL（Ubuntu/Debian）终端里执行  bash scripts/wsl-setup.sh
set -euo pipefail

echo "==> [1/5] 更新软件源"
sudo apt-get update -y

echo "==> [2/5] 安装中文 locale 与中文字体"
sudo apt-get install -y locales fonts-noto-cjk fonts-wqy-zenhei
sudo sed -i 's/^# *\(zh_CN.UTF-8 UTF-8\)/\1/' /etc/locale.gen
sudo locale-gen zh_CN.UTF-8
sudo update-locale LANG=zh_CN.UTF-8 LC_ALL=zh_CN.UTF-8

echo "==> [3/5] 安装命令行补全"
sudo apt-get install -y bash-completion
if ! grep -q 'bash_completion' "$HOME/.bashrc" 2>/dev/null; then
  cat >> "$HOME/.bashrc" <<'EOF'

# bash completion
if [ -f /etc/bash_completion ]; then
  . /etc/bash_completion
fi
EOF
fi

echo "==> [4/5] 写入中文环境变量到 ~/.bashrc"
if ! grep -q 'LANG=zh_CN.UTF-8' "$HOME/.bashrc" 2>/dev/null; then
  cat >> "$HOME/.bashrc" <<'EOF'

# Chinese locale
export LANG=zh_CN.UTF-8
export LC_ALL=zh_CN.UTF-8
export LANGUAGE=zh_CN:zh
EOF
fi

echo "==> [5/5] 安装 Tauri/Linux 构建依赖"
sudo apt-get install -y \
  build-essential curl wget file cmake pkg-config \
  libwebkit2gtk-4.1-dev libayatana-appindicator3-dev \
  librsvg2-dev libssl-dev libxdo-dev \
  rpm

echo
echo "全部完成。请重新打开终端或执行  source ~/.bashrc  使中文与补全生效。"
echo "当前 locale："; locale | head -5
