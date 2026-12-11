#!/usr/bin/env bash
# 纯 Linux 组装 macOS 自签分发包（Tauri v2 / bili-dl）。
#
# 硬约束：
#   - 不安装、不运行 macOS；不调用任何 Apple 专有打包命令。
#   - 不使用 Apple ID / Developer ID / 公证 / App Store Connect。
#   - macOS SDK 只作为编译输入；SDK 本身不得进入产物。
#   - 先合并 universal 两片 Mach-O，再签名；签名由 rcodesign 完成。
#
# 本脚本既可在 Linux 主机直接运行，也作为
# scripts/container/macos/Dockerfile 构建出的容器内的入口脚本。
#
# 用法：
#   bash scripts/build-macos-from-linux.sh [选项]
#     --version VER              版本，默认读 package.json
#     --arch LIST                arm64,x64,universal,all（默认当前架构；兼容 aarch64/x86_64）
#     --type TYPE                dmg / zip / all（默认 dmg；installer / portable 为别名）
#     --sdk PATH                 MacOSX.sdk 路径（默认取 $SDKROOT 或常见位置）
#     --deployment-target VER    默认 11.0
#     --out DIR                  产物目录，默认 releases
#     --dmg-method auto|zapp|iso|zip  默认 auto（Zapp → genisoimage → zip）
#     --with-zip                 在 dmg 之外额外产出 .app.zip（两者都交付）
#     --zip-only                 只产出 .app.zip，不尝试 dmg
#     --sign-pem PATH            可选：用自签证书代替 ad-hoc 签名
#     --skip-frontend            复用已有 dist/（前端已构建时）
#     --help
#
# 阶段失败立即停止，并打印 [FAIL] 阶段X ...。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STAGE="A"
trap 'printf "[FAIL] 阶段%s 命令失败（exit %s，行 %s）：%s\n" "$STAGE" "$?" "$LINENO" "$BASH_COMMAND" >&2' ERR

log() { printf '[macos-build] %s\n' "$*"; }
die() { printf '[FAIL] 阶段%s %s\n' "$STAGE" "$*" >&2; exit 1; }
ok() { printf '[OK] 阶段%s %s\n' "$STAGE" "$*"; }
need() { command -v "$1" >/dev/null 2>&1 || die "缺少命令: $1"; }
lower() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]'; }
# 产物命名与 win/linux 同步：bili-dl_<ver>_macos_<arch>_<setup|portable>.<ext>。
# 内部标签仍用 Rust target 名（aarch64/x86_64），只在文件名上映射。
pkg_arch() {
  case "$1" in
    aarch64) printf 'arm64' ;;
    x86_64) printf 'x64' ;;
    *) printf '%s' "$1" ;;
  esac
}
pkg_base() { printf 'bili-dl_%s_macos_%s' "$VERSION" "$(pkg_arch "$1")"; }

VERSION=""
HOST_ARCH="$(case "$(uname -m)" in x86_64|amd64) echo x64 ;; aarch64|arm64) echo arm64 ;; *) echo x64 ;; esac)"
ARCH_INPUT="$HOST_ARCH"
SDKPATH="${SDKROOT:-}"
DEPLOY="11.0"
OUT_DIR="$ROOT/releases"
DMG_METHOD="auto"
WITH_ZIP=0
ZIP_ONLY=0
SIGN_PEM=""
SKIP_FRONTEND=0
WORK=""
GUI_BIN="${GUI_BIN:-bili-desktop}"
CLI_BIN="${CLI_BIN:-bili-dl}"
APP_NAME=""
IDENTIFIER=""
ICON_SRC="$ROOT/apps/desktop/src-tauri/icons/icon.icns"
FRONTEND=""

usage() {
  sed -n '2,28p' "${BASH_SOURCE[0]}"
  exit 0
}

while [ $# -gt 0 ]; do
  case "$1" in
    --version) [ $# -ge 2 ] || die "--version 需要一个值"; VERSION="$2"; shift 2 ;;
    --arch) [ $# -ge 2 ] || die "--arch 需要一个值"; ARCH_INPUT="$2"; shift 2 ;;
    --type)
      [ $# -ge 2 ] || die "--type 需要一个值"
      case "$2" in
        dmg|installer) DMG_METHOD=auto; WITH_ZIP=0; ZIP_ONLY=0 ;;
        zip|portable) DMG_METHOD=zip; WITH_ZIP=0; ZIP_ONLY=1 ;;
        all) DMG_METHOD=auto; WITH_ZIP=1; ZIP_ONLY=0 ;;
        *) die "--type 只能是 dmg / zip / all / installer / portable" ;;
      esac
      shift 2
      ;;
    --sdk) [ $# -ge 2 ] || die "--sdk 需要一个值"; SDKPATH="$2"; shift 2 ;;
    --deployment-target) [ $# -ge 2 ] || die "--deployment-target 需要一个值"; DEPLOY="$2"; shift 2 ;;
    --out) [ $# -ge 2 ] || die "--out 需要一个值"; OUT_DIR="$2"; shift 2 ;;
    --dmg-method) [ $# -ge 2 ] || die "--dmg-method 需要一个值"; DMG_METHOD="$2"; shift 2 ;;
    --with-zip) WITH_ZIP=1; shift ;;
    --zip-only) ZIP_ONLY=1; DMG_METHOD=zip; shift ;;
    --sign-pem) [ $# -ge 2 ] || die "--sign-pem 需要一个值"; SIGN_PEM="$2"; shift 2 ;;
    --skip-frontend) SKIP_FRONTEND=1; shift ;;
    --help|-h) usage ;;
    *) die "未知参数: $1" ;;
  esac
done

# --out 可能是相对路径（容器入口默认传 releases）。zip 封装会在 $WORK 下
# cd 后写入产物，相对路径会失效（zip exit 12）。统一转成绝对路径。
case "$OUT_DIR" in
  /*) mkdir -p "$OUT_DIR" ;;
  *) OUT_DIR="$(cd "$ROOT" && mkdir -p "$OUT_DIR" && cd "$OUT_DIR" && pwd -P)" ;;
esac

# ---------------------------------------------------------------- 阶段 A
STAGE="A"
log "环境与前置检查"

[ "$(uname -s)" = "Linux" ] || die "本脚本必须在 Linux（原生或 WSL/容器）上运行：$(uname -s)"
case "$(uname -m)" in x86_64|amd64) ;; *) die "本方案要求 Linux x86_64，当前: $(uname -m)" ;; esac

need python3
if [ -z "$VERSION" ]; then
  VERSION="$(python3 - "$ROOT/package.json" <<'PY'
import json, sys
print(json.load(open(sys.argv[1], encoding='utf-8'))['version'])
PY
)"
fi
[ -n "$VERSION" ] || die "无法解析版本号"

eval "$(python3 - "$ROOT/apps/desktop/src-tauri/tauri.conf.json" <<'PY'
import json, os, sys
c = json.load(open(sys.argv[1], encoding='utf-8'))
def q(v):
    return "'" + str(v).replace("'", "'\\''") + "'"
print("APP_NAME=" + q(c['productName']))
print("IDENTIFIER=" + q(c['identifier']))
print("FRONTEND=" + q(os.path.normpath(os.path.join(
    os.path.dirname(sys.argv[1]), c['build']['frontendDist']))))
PY
)"
[ -n "$APP_NAME" ] && [ -n "$IDENTIFIER" ] && [ -n "$FRONTEND" ] || die "无法解析 tauri.conf.json"
# .app 目录名统一为 bilidler（无空格），Info.plist 的 CFBundleName 仍用显示名。
BUNDLE_NAME="bilidler"

# 配置自愈：Win7 兼容构建若中断会残留透明=false，编译期嵌入后会让
# macOS vibrancy 静默失效。打包前强制把主窗口透明配置恢复为 true（幂等）。
python3 - "$ROOT/apps/desktop/src-tauri/tauri.conf.json" <<'PY'
import json, sys
p = sys.argv[1]
c = json.load(open(p, encoding='utf-8'))
changed = 0
for w in c.get('app', {}).get('windows', []):
    for k in ('transparent', 'shadow', 'noRedirectionBitmap'):
        if w.get(k) is not True:
            w[k] = True
            changed += 1
if changed:
    json.dump(c, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    open(p, 'a', encoding='utf-8').write('\n')
    print(f'[window-config] 已自愈 {changed} 处透明配置（Win7 残留修复），恢复 macOS vibrancy')
PY

case "$DMG_METHOD" in auto|zapp|iso|zip) ;; *) die "--dmg-method 只能是 auto|zapp|iso|zip" ;; esac
case "$ARCH_INPUT" in
  all) ARCHS=(aarch64 x86_64 universal) ;;
  *) IFS=',' read -r -a ARCHS <<< "$ARCH_INPUT" ;;
esac
[ "${#ARCHS[@]}" -gt 0 ] || die "--arch 至少需要指定一个架构"
NORMALIZED_ARCHS=()
for a in "${ARCHS[@]}"; do
  case "$a" in
    arm64|aarch64) NORMALIZED_ARCHS+=(aarch64) ;;
    x64|x86_64) NORMALIZED_ARCHS+=(x86_64) ;;
    universal) NORMALIZED_ARCHS+=(universal) ;;
    all) NORMALIZED_ARCHS+=(aarch64 x86_64 universal) ;;
    *) die "未知架构: $a（可选 arm64,x64,universal,all；兼容 aarch64/x86_64）" ;;
  esac
done
ARCHS=("${NORMALIZED_ARCHS[@]}")

for cmd in node pnpm cargo rustup zig file zip sha256sum; do need "$cmd"; done
# cargo-zigbuild 不支持 --version（它把参数透传给 zigbuild 子命令会报错），
# 用 --help 检查存在性。
cargo zigbuild --help >/dev/null 2>&1 || die "cargo-zigbuild 未安装：cargo install --locked cargo-zigbuild"
need rcodesign
rcodesign --version >/dev/null 2>&1 || die "rcodesign 不可用"
node_major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
[ "$node_major" -ge 22 ] || log "警告：Node $node_major < 22，Tauri 前端工具链可能有 glob 引号兼容问题"

if [ -z "$SDKPATH" ]; then
  while IFS= read -r candidate; do
    [ -n "$candidate" ] || continue
    SDKPATH="$candidate"
    break
  done < <(compgen -G '/opt/MacOSX*.sdk' || compgen -G '/opt/osxcross/SDK/MacOSX*.sdk' || compgen -G '/SDKs/MacOSX*.sdk' || compgen -G '/usr/local/share/osxcross/SDK/MacOSX*.sdk' || true)
fi
[ -n "$SDKPATH" ] && [ -d "$SDKPATH" ] || die "未找到 macOS SDK：请设置 --sdk 或 SDKROOT"
case "$SDKPATH" in /*) ;; *) die "SDKROOT 必须是绝对路径: $SDKPATH" ;; esac
[ "${#SDKPATH}" -gt 12 ] || die "SDKROOT 路径过短，拒绝做产物泄漏扫描: $SDKPATH"

SDK_VERSION="$(python3 - "$SDKPATH/SDKSettings.json" 2>/dev/null <<'PY' || echo unknown
import json, sys
d = json.load(open(sys.argv[1], encoding='utf-8'))
print(d.get('CFBundleShortVersionString') or d.get('Version') or 'unknown')
PY
)"
# zig 0.15+ 自带 libc++ 19 头，bindgen 类 crate（objc2 等）需要兼容的 libclang。
# 动态探测并导出，避免硬编码 llvm 版本号；仅在没有外部覆盖时设置。
if [ -z "${LIBCLANG_PATH:-}" ]; then
  _libclang_dir="$(find /usr/lib -maxdepth 3 -name 'libclang.so*' -printf '%h\n' 2>/dev/null | head -1 || true)"
  [ -n "$_libclang_dir" ] && export LIBCLANG_PATH="$_libclang_dir"
fi
CLANG_VERSION="$(clang --version 2>/dev/null | head -1 || echo 'clang 未在容器 PATH（由 zig 自带 clang 提供）')"
ROUTE="${BILI_MACOS_ROUTE:-A}"
log "路线 $ROUTE；SDK $SDK_VERSION ($SDKPATH)；clang: $CLANG_VERSION；deployment target $DEPLOY"

need_aarch64=0; need_x86=0
for a in "${ARCHS[@]}"; do
  case "$a" in aarch64|universal) need_aarch64=1 ;; esac
  case "$a" in x86_64|universal) need_x86=1 ;; esac
done
installed="$(rustup target list --installed)"
for triple in aarch64-apple-darwin x86_64-apple-darwin; do
  want=0
  case "$triple" in aarch64*) want=$need_aarch64 ;; x86_64*) want=$need_x86 ;; esac
  [ "$want" -eq 1 ] || continue
  if ! printf '%s\n' "$installed" | grep -qx "$triple"; then
    log "安装 Rust target: $triple"
    rustup target add "$triple"
  fi
done

if [ "$ROUTE" = "B" ]; then
  for v in CC_aarch64_apple_darwin AR_aarch64_apple_darwin CC_x86_64_apple_darwin AR_x86_64_apple_darwin; do
    [ -n "${!v:-}" ] || die "路线 B 必须设置 $v（CC/AR 成对设置）"
  done
fi

HAVE_LLVM_LIPO=0
if command -v llvm-lipo >/dev/null 2>&1 && llvm-lipo --version >/dev/null 2>&1; then HAVE_LLVM_LIPO=1; fi
HAVE_ZAPP=0
command -v zapp >/dev/null 2>&1 && HAVE_ZAPP=1
HAVE_ISO=0
if command -v genisoimage >/dev/null 2>&1 && command -v dmg >/dev/null 2>&1; then HAVE_ISO=1; fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/bili-macos.XXXXXX")"
log "工作目录: $WORK"
mkdir -p "$OUT_DIR"
ok "环境与前置检查完成（架构：${ARCHS[*]}）"

# ---------------------------------------------------------------- 阶段 B
STAGE="B"
log "构建前端"
if [ "$SKIP_FRONTEND" -eq 1 ]; then
  log "跳过前端构建（--skip-frontend）"
else
  (cd "$ROOT" && pnpm install --frozen-lockfile)
  (cd "$ROOT" && pnpm --filter @bili/desktop build)
fi
[ -f "$FRONTEND/index.html" ] || die "前端产物与 tauri.conf.json 的 frontendDist 不一致: $FRONTEND"
ok "前端产物就绪: $FRONTEND"

# ---------------------------------------------------------------- 阶段 C
STAGE="C"
build_one() {
  local triple="$1" crate="$2" bin="$3" extra=()
  [ "$crate" = "bili-desktop" ] && extra=(--features tauri/custom-protocol)
  log "cargo zigbuild: $crate → $triple"
  # zig 已知问题（ziglang/zig#17000）：默认只为 aarch64 Mach-O 预留代码签名
  # 空间，x86_64 不预留，导致 rcodesign 报 "insufficient room to write code
  # signature load command"。给 x86_64 显式加 -headerpad 预留 4096 字节。
  # 用 --config 只作用于该 target，避免污染 aarch64 编译。
  local build_args=()
  case "$triple" in
    x86_64-*) build_args+=(--config "target.x86_64-apple-darwin.rustflags=['-C','link-arg=-Wl,-headerpad,4096']") ;;
  esac
  (cd "$ROOT" && SDKROOT="$SDKPATH" MACOSX_DEPLOYMENT_TARGET="$DEPLOY" \
    cargo zigbuild --release --target "$triple" -p "$crate" "${build_args[@]}" "${extra[@]}")
  local out="$ROOT/target/$triple/release/$bin"
  [ -f "$out" ] || die "未找到交叉编译产物: $out"
  local desc
  desc="$(file -b "$out")"
  case "$triple" in
    aarch64*) printf '%s' "$desc" | grep -q 'arm64' || die "$out 不是 arm64 Mach-O: $desc" ;;
    x86_64*) printf '%s' "$desc" | grep -q 'x86_64' || die "$out 不是 x86_64 Mach-O: $desc" ;;
  esac
}

for a in "${ARCHS[@]}"; do
  case "$a" in
    aarch64) build_one aarch64-apple-darwin "$GUI_BIN" "$GUI_BIN"; build_one aarch64-apple-darwin bili-cli "$CLI_BIN" ;;
    x86_64) build_one x86_64-apple-darwin "$GUI_BIN" "$GUI_BIN"; build_one x86_64-apple-darwin bili-cli "$CLI_BIN" ;;
  esac
done
ok "Rust 后端交叉编译完成"

# ---------------------------------------------------------------- 阶段 D
STAGE="D"
make_plist() {
  local target="$1"
  python3 - "$target" "$APP_NAME" "$IDENTIFIER" "$VERSION" "$DEPLOY" "$GUI_BIN" <<'PY'
import plistlib, sys
path, name, ident, version, deploy, exe = sys.argv[1:7]
data = {
    'CFBundleDevelopmentRegion': 'en',
    'CFBundleExecutable': exe,
    'CFBundleIdentifier': ident,
    'CFBundleInfoDictionaryVersion': '6.0',
    'CFBundleName': name,
    'CFBundlePackageType': 'APPL',
    'CFBundleShortVersionString': version,
    'CFBundleVersion': '1',
    'CFBundleIconFile': 'icon.icns',
    'LSMinimumSystemVersion': deploy,
    'NSHighResolutionCapable': True,
}
with open(path, 'wb') as f:
    plistlib.dump(data, f)
PY
}

assemble_app() {
  local arch="$1" triple="$2"
  local app="$WORK/$arch/$BUNDLE_NAME.app"
  rm -rf "$WORK/$arch"
  mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources/web"
  cp "$ROOT/target/$triple/release/$GUI_BIN" "$app/Contents/MacOS/$GUI_BIN"
  cp "$ROOT/target/$triple/release/$CLI_BIN" "$app/Contents/MacOS/$CLI_BIN"
  chmod 755 "$app/Contents/MacOS/$GUI_BIN" "$app/Contents/MacOS/$CLI_BIN"
  printf 'APPL????' > "$app/Contents/PkgInfo"
  make_plist "$app/Contents/Info.plist"
  cp "$ICON_SRC" "$app/Contents/Resources/icon.icns"
  cp -R "$FRONTEND/." "$app/Contents/Resources/web/"
  # 注意：Contents/MacOS/ 下只能放 Mach-O。macOS 上 project_root() 有专用分支
  # （in_app_bundle → ~/Library/Application Support），不依赖 bili-dl.json 标记，
  # 所以这里不写 json；否则 rcodesign 递归签名时会因非 Mach-O 文件报错。
  if [ -f "$ROOT/docs/CLI-USAGE.md" ]; then
    cp "$ROOT/docs/CLI-USAGE.md" "$app/Contents/Resources/CLI-USAGE.md"
  fi
  # 开源许可证：MPL-2.0 要求分发可执行文件时附带许可证全文；第三方声明随附。
  if [ -f "$ROOT/LICENSE" ]; then
    cp "$ROOT/LICENSE" "$app/Contents/Resources/LICENSE-MPL-2.0.txt"
  fi
  if [ -f "$ROOT/THIRD_PARTY_NOTICES.md" ]; then
    cp "$ROOT/THIRD_PARTY_NOTICES.md" "$app/Contents/Resources/THIRD_PARTY_NOTICES.md"
  fi
  echo "$app"
}

A_APP=""; X_APP=""
for a in "${ARCHS[@]}"; do
  case "$a" in
    aarch64) A_APP="$(assemble_app aarch64 aarch64-apple-darwin)" ;;
    x86_64) X_APP="$(assemble_app x86_64 x86_64-apple-darwin)" ;;
  esac
done
ok "单架构 .app 组装完成"

# ---------------------------------------------------------------- 阶段 E
STAGE="E"
U_APP=""
if printf '%s\n' "${ARCHS[@]}" | grep -qx universal; then
  [ -n "$A_APP" ] && [ -n "$X_APP" ] || die "universal 需要同时产出 aarch64 与 x86_64"
  U_APP="$WORK/universal/$BUNDLE_NAME.app"
  rm -rf "$WORK/universal"
  mkdir -p "$WORK/universal"
  cp -R "$A_APP" "$U_APP"

  HAVE_RCODE_LIPO=0
  if rcodesign macho-universal-create --help >/dev/null 2>&1; then HAVE_RCODE_LIPO=1; fi
  [ "$HAVE_RCODE_LIPO" -eq 1 ] || [ "$HAVE_LLVM_LIPO" -eq 1 ] || die "需要 rcodesign macho-universal-create 或 llvm-lipo"

  while IFS= read -r -d '' f; do
    file -b "$f" | grep -q 'Mach-O' || continue
    rel="${f#"$A_APP/Contents/"}"
    x="$X_APP/Contents/$rel"
    u="$U_APP/Contents/$rel"
    [ -f "$x" ] || die "universal 合并缺少 x86_64 对应文件: $rel"
    mkdir -p "$(dirname "$u")"
    tmp="$WORK/merge-$(printf '%s' "$rel" | tr '/ ' '__')"
    if [ "$HAVE_RCODE_LIPO" -eq 1 ]; then
      rcodesign macho-universal-create --output "$tmp" "$x" "$f"
    else
      llvm-lipo -create "$x" "$f" -output "$tmp"
    fi
    chmod 755 "$tmp"
    mv "$tmp" "$u"
    log "已合并 Mach-O: $rel"
  done < <(find "$A_APP/Contents" -type f -print0)

  if [ "$HAVE_LLVM_LIPO" -eq 1 ]; then
    info="$(llvm-lipo -info "$U_APP/Contents/MacOS/$GUI_BIN")"
  else
    info="$(file "$U_APP/Contents/MacOS/$GUI_BIN")"
  fi
  printf '%s' "$info" | grep -q 'x86_64' || die "universal 缺少 x86_64: $info"
  printf '%s' "$info" | grep -q 'arm64' || die "universal 缺少 arm64: $info"
  ok "universal 合并完成（先合并后签名）"
else
  ok "未选择 universal，跳过合并"
fi

# ---------------------------------------------------------------- 阶段 F
STAGE="F"
HELP_TEXT="$(rcodesign --help 2>&1 || true)"
if printf '%s' "$HELP_TEXT" | grep -q 'print-signature-info'; then
  SIG_CMD="print-signature-info"
elif printf '%s' "$HELP_TEXT" | grep -q 'verify'; then
  SIG_CMD="verify"
else
  die "rcodesign --help 未列出可检查签名的子命令，请按本机版本确认"
fi

sign_app() {
  local label="$1" app="$2"
  if [ -n "$SIGN_PEM" ]; then
    [ -f "$SIGN_PEM" ] || die "自签证书不存在: $SIGN_PEM"
    rcodesign sign --pem-source "$SIGN_PEM" --code-signature-flags runtime "$app"
  else
    rcodesign sign "$app"
  fi
  local info="$WORK/signature-$label.txt"
  rcodesign "$SIG_CMD" "$app" > "$info" 2>&1 || die "签名信息检查失败: $app"
  [ -s "$info" ] || die "签名信息为空: $app"
  rcodesign "$SIG_CMD" "$app/Contents/MacOS/$GUI_BIN" >/dev/null 2>&1 || die "主二进制签名无效: $app"
  rcodesign "$SIG_CMD" "$app/Contents/MacOS/$CLI_BIN" >/dev/null 2>&1 || die "sidecar 签名无效: $app"
  log "签名校验通过: $label ($SIG_CMD)"
}

for a in "${ARCHS[@]}"; do
  case "$a" in
    aarch64) sign_app aarch64 "$A_APP" ;;
    x86_64) sign_app x86_64 "$X_APP" ;;
    universal) sign_app universal "$U_APP" ;;
  esac
done

# 合规检查：产物中不得残留 SDK 绝对路径。
for a in "${ARCHS[@]}"; do
  app=""
  case "$a" in aarch64) app="$A_APP" ;; x86_64) app="$X_APP" ;; universal) app="$U_APP" ;; esac
  if grep -a -R -l -F -- "$SDKPATH" "$app/Contents" > "$WORK/leak-$a.txt" 2>/dev/null; then
    die "产物内残留 SDK 绝对路径，详见 $WORK/leak-$a.txt"
  fi
done
ok "签名与 SDK 路径泄漏检查完成"

# ---------------------------------------------------------------- 阶段 G
STAGE="G"
log "开始封装分发文件（DMG_METHOD=$DMG_METHOD, WITH_ZIP=$WITH_ZIP, HAVE_ZAPP=$HAVE_ZAPP, HAVE_ISO=$HAVE_ISO）"
DMG_NOTES=()
verified_koly() {
  python3 - "$1" <<'PY'
import struct, sys
p = sys.argv[1]
with open(p, 'rb') as f:
    f.seek(-512, 2)
    d = f.read(512)
assert d[:4] == b'koly', 'missing koly trailer'
version, header_size = struct.unpack('>II', d[4:12])
xml_offset, xml_length = struct.unpack('>QQ', d[216:232])
assert version in (1, 2, 4), f'unexpected koly version {version}'
assert header_size >= 512, f'unexpected header size {header_size}'
assert xml_offset > 0 and xml_length > 0, 'koly xmlOffset/xmlLength is zero'
PY
}

make_dmg() {
  local label="$1" app="$2"
  local base
  base="$(pkg_base "$label")"
  local stage="$WORK/stage-$label" out="$OUT_DIR/${base}_setup.dmg"
  local tmp="$WORK/${base}_setup.dmg.tmp"
  rm -rf "$stage"; mkdir -p "$stage"
  cp -R "$app" "$stage/"
  ln -s /Applications "$stage/Applications"
  local method="$DMG_METHOD"
  if [ "$method" = auto ]; then
    if [ "$HAVE_ZAPP" -eq 1 ]; then method=zapp
    elif [ "$HAVE_ISO" -eq 1 ]; then method=iso
    else method=zip; fi
  fi
  case "$method" in
    zapp)
      [ "$HAVE_ZAPP" -eq 1 ] || return 1
      # Zapp 会给 --out 追加 ".dmg"（传 x → 产出 x.dmg）。所以这里传去掉
      # .dmg 后缀的 $out 前缀，让 Zapp 直接产出最终目标文件，跳过 mv。
      local zapp_out="${out%.dmg}"
      rm -f "$out"
      if ! zapp dmg --no-config --app "$app" --title "$BUNDLE_NAME" --icon "$ICON_SRC" \
           --out "$zapp_out" --no-sign --no-notarize; then
        log "Zapp 失败，尝试下一档"
        return 1
      fi
      # 兜底：若某版本 Zapp 不追加后缀而是写了原始路径，则归并到 $out。
      [ -f "$out" ] || [ -f "$zapp_out" ] || return 1
      [ -f "$out" ] || mv "$zapp_out" "$out"
      ;;
    iso)
      [ "$HAVE_ISO" -eq 1 ] || return 1
      local iso="$WORK/${label}.iso"
      genisoimage -no-cache-inodes -D -l -probe -V "$BUNDLE_NAME" -no-pad -r \
        -dir-mode 0755 -apple -o "$iso" "$stage/" || return 1
      dmg "$iso" "$tmp" || return 1
      verified_koly "$tmp" || { log "koly trailer 校验失败，降级为 .app.zip"; return 1; }
      mv "$tmp" "$out"
      ;;
    zip) return 1 ;;
  esac
  echo "$out"
  echo "$method" > "$WORK/method-$label.txt"
}

make_zip() {
  local label="$1" app="$2"
  local base
  base="$(pkg_base "$label")"
  local zipout="$OUT_DIR/${base}_portable.zip"
  local appdir
  appdir="$(basename "$app")"
  # 诊断输出走 stderr：本函数 stdout 被上层重定向进 artifacts 清单，
  # 任何非产物路径行都会污染清单，导致 SHA256SUMS 重复/报错。
  printf '[macos-build] zip 打包: %s → %s\n' "$appdir" "$zipout" >&2
  # -y 保留符号链接，否则签名失效（ditto 是 macOS 专有，不可用）。
  local tmpzip="$WORK/$label.app.zip"
  rm -f "$tmpzip" "$zipout"
  # app 位于 $WORK/<label>/<App>.app，必须 cd 到其父目录再打包，否则 zip
  # 在 $WORK 根找不到同名目录，静默返回 exit 12（Nothing to do）。
  # zip 的 stdout（adding: 行）必须丢弃：本函数 stdout 会被上层重定向到
  # artifacts 清单，混入非路径行会让阶段 H 的 sha256sum 失败。
  (cd "$(dirname "$app")" && zip -qr -y "$tmpzip" "$appdir") \
    || die "zip 封装失败: $label（目标 $tmpzip）"
  cp "$tmpzip" "$zipout" || die "复制 zip 到输出目录失败: $zipout"
  echo "$zipout"
}

# 产物路径写入文件，状态追加到全局数组（避免子 shell 丢失 DMG_NOTES）。
package_one() {
  local label="$1" app="$2"
  local list="$WORK/artifacts-$label.txt"
  : > "$list"
  local dmg=""
  if [ "$ZIP_ONLY" -eq 0 ]; then
    dmg="$(make_dmg "$label" "$app")" || dmg=""
    if [ -n "$dmg" ]; then
      DMG_NOTES+=("$label: $(cat "$WORK/method-$label.txt")")
      printf '%s\n' "$dmg" >> "$list"
    else
      DMG_NOTES+=("$label: dmg 未产出（Zapp/genisoimage 不可用或 koly 校验失败）")
    fi
  else
    DMG_NOTES+=("$label: 按 --zip-only 跳过 dmg")
  fi
  if [ "$WITH_ZIP" -eq 1 ] || [ -z "$dmg" ]; then
    make_zip "$label" "$app" >> "$list"
  fi
}

collect_artifacts() {
  local label="$1" f seen
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    # 只接受真实存在的产物文件，并对同一路径去重（防止诊断输出混入清单）。
    [ -f "$f" ] || continue
    seen=0
    for a in "${ARTIFACTS[@]}"; do [ "$a" = "$f" ] && { seen=1; break; }; done
    [ "$seen" -eq 1 ] || ARTIFACTS+=("$f")
  done < "$WORK/artifacts-$label.txt"
}

ARTIFACTS=()
for a in "${ARCHS[@]}"; do
  app=""
  case "$a" in aarch64) app="$A_APP" ;; x86_64) app="$X_APP" ;; universal) app="$U_APP" ;; esac
  package_one "$a" "$app"
  collect_artifacts "$a"
done
ok "分发文件封装完成：${DMG_NOTES[*]}"

# ---------------------------------------------------------------- 阶段 H
STAGE="H"
for a in "${ARCHS[@]}"; do
  app=""
  case "$a" in aarch64) app="$A_APP" ;; x86_64) app="$X_APP" ;; universal) app="$U_APP" ;; esac
  file "$app/Contents/MacOS/$GUI_BIN" "$app/Contents/MacOS/$CLI_BIN"
  if [ "$a" = universal ] && [ "$HAVE_LLVM_LIPO" -eq 1 ]; then
    llvm-lipo -info "$app/Contents/MacOS/$GUI_BIN"
  fi
done

(
  cd "$OUT_DIR"
  : > SHA256SUMS
  for f in "${ARTIFACTS[@]}"; do
    sha256sum "$(basename "$f")" >> SHA256SUMS
  done
)

REPORT="$OUT_DIR/BUILD_REPORT.md"
{
  printf '# macOS 构建报告（bili-dl %s）\n\n' "$VERSION"
  printf -- '- 宿主：Linux %s（容器化构建）\n' "$(uname -m)"
  printf -- '- 路线：%s（%s）\n' "$ROUTE" "$([ "$ROUTE" = A ] && echo 'cargo-zigbuild + 本地 base 镜像 + zig + macOS SDK' || echo '自搭 osxcross')"
  printf -- '- macOS SDK：%s（%s）\n' "$SDK_VERSION" "$SDKPATH"
  printf -- '- clang：%s\n' "$CLANG_VERSION"
  printf -- '- MACOSX_DEPLOYMENT_TARGET：%s\n' "$DEPLOY"
  printf -- '- 架构：%s（产物标签：arm64 / x64 / universal）\n' "${ARCHS[*]}"
  printf -- '- 命名规则：bili-dl_<版本>_macos_<架构>_setup.dmg / _portable.zip\n'
  printf -- '- 前端：%s\n' "$FRONTEND"
  printf -- '- 签名：%s；签名信息子命令：%s\n' "$([ -n "$SIGN_PEM" ] && echo '自签证书 + hardened runtime' || echo 'ad-hoc')" "$SIG_CMD"
  printf -- '- 阶段状态：A 环境检查 [OK]；B 前端 [OK]；C 交叉编译 [OK]；D .app 组装 [OK]；E universal 合并 [OK/跳过]；F 签名 [OK]；G 封装 [OK]；H 静态校验 [OK]\n\n'
  printf '## 产物\n\n'
  for f in "${ARTIFACTS[@]}"; do printf -- '- `%s`\n' "$(basename "$f")"; done
  printf '\n## 封装降级决策\n\n'
  for n in "${DMG_NOTES[@]}"; do printf -- '- %s\n' "$n"; done
  printf '\n- 明确放弃：DMG Finder 背景图与图标坐标（依赖 AppleScript，本约束下不可用）。\n\n'
  printf '## 未验证项（必须由用户在 Mac 上人工确认）\n\n'
  printf -- '- 本机为 Linux，无法验证 macOS 运行时行为；仅完成静态结构校验。\n'
  printf -- '- 挂载 dmg / 解压 zip → 拖入 Applications；右键「打开」→「仍要打开」或 `xattr -cr /Applications/%s.app`。\n' "$APP_NAME"
  printf -- '- 窗口渲染、GUI→CLI IPC、Web 远程前端、Intl 与 Apple Silicon / Intel 各一次。\n'
} > "$REPORT"

cat > "$OUT_DIR/INSTALL-macOS.txt" <<EOF
安装（macOS）：
1) dmg：下载对应芯片的 dmg，挂载后把 App 拖进「应用程序」。
2) zip：下载对应芯片的 .app.zip，解压后把 App 拖进「应用程序」。
   （zip 保留了符号链接与已签名的 bundle 结构；不要用「归档实用工具」以外的工具重打包。）
首次打开请右键 App →「打开」→「仍要打开」；
或在终端执行：xattr -cr /Applications/$BUNDLE_NAME.app
提示「无法验证开发者」属正常现象——本应用未做 Apple 公证，不需要 Apple ID。
数据目录：~/Library/Application Support/$IDENTIFIER
EOF

log "产物清单："
printf '  %s\n' "${ARTIFACTS[@]}"
log "校验和：$OUT_DIR/SHA256SUMS"
log "构建报告：$REPORT"
ok "阶段H 自检与产物清单完成"
