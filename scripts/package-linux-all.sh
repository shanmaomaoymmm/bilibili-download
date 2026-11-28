#!/usr/bin/env bash
# Linux 全架构发布包一键构建（在 WSL / Debian trixie 里执行）。
#
# 架构：x64 | i386 | arm64 | armhf | riscv64 | loongarch64
# 产物：releases/bili-dl_<ver>_linux_<arch>_setup.deb / _setup.rpm / _portable.tar.gz
#       （loongarch64 只有 deb + tar.gz：tauri-bundler 与系统 rpmbuild 均不支持该架构）
#
# 用法：
#   bash scripts/package-linux-all.sh                  # 全部架构
#   bash scripts/package-linux-all.sh arm64 riscv64    # 指定架构
#
# 关键约束：
#   - multiarch 下同名 *-dev 包共享 /usr/share 文件，不能同时装多个架构：
#     必须「装一个架构的 dev → 打包 → 卸载 → 下一个」。
#   - loongarch64 不走 apt（官方源无索引），用独立 sysroot，见 setup-loong-sysroot.sh。
#   - 前一次构建残留的 .stage-* 目录由 package-linux.mjs 自动清理。
set -uo pipefail

export PATH="$HOME/.cargo/bin:$HOME/.npm-global/bin:/usr/local/bin:/usr/bin:/bin"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT" || exit 1

ALL="x64 i386 arm64 armhf riscv64 loongarch64"
SEL="${*:-$ALL}"

echo "=== 构建架构：$SEL ==="
for arch in $SEL; do
  case "$arch" in
    x64)         echo "[$arch] 原生架构，跳过交叉环境准备" ;;
    loongarch64)
      echo "[$arch] 准备独立 sysroot..."
      bash scripts/setup-loong-sysroot.sh || exit 1
      ;;
    *)
      echo "[$arch] 准备交叉环境..."
      bash scripts/setup-cross.sh "$arch" || exit 1
      ;;
  esac

  echo "[$arch] 打包..."
  node scripts/package-linux.mjs "$arch" || exit 1

  # 打包后卸载该架构的 dev 包，避免影响下一个架构
  if [ "$arch" != x64 ] && [ "$arch" != loongarch64 ]; then
    case "$arch" in
      i386)    DA=i386 ;;
      arm64)   DA=arm64 ;;
      armhf)   DA=armhf ;;
      riscv64) DA=riscv64 ;;
    esac
    echo "[$arch] 卸载 $DA 的 -dev 包..."
    sudo apt-get remove -y "libwebkit2gtk-4.1-dev:$DA" \
      "libayatana-appindicator3-dev:$DA" "librsvg2-dev:$DA" 2>/dev/null || true
    sudo dpkg --configure -a 2>/dev/null || true
  fi
done

# loongarch64 的 deb 由 tauri-bundler 无法生成，需手动构造（见脚本）
if echo "$SEL" | grep -q loongarch64; then
  echo "=== 手动构造 loongarch64 deb ==="
  bash scripts/build-loong-deb.sh || exit 1
fi

echo "=== 产物汇总 ==="
ls -lh releases/bili-dl_*_linux_*
