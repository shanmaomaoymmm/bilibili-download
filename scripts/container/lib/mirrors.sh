#!/usr/bin/env bash
# 统一镜像源候选与探测器（Linux / macOS 打包链路共用）。
#
# 设计：任何源都可能被风控/限流（USTC 曾对整机 IP 返回 403），所以不把
# 任何单一镜像写死为唯一选择。每个源类都有候选数组，构建时按序探测，
# 取第一个可达者；USTC 仍保留在候选中，但降到末位兜底。
#
# 用法（在脚本里 source）：
#   source "$(dirname "$0")/lib/mirrors.sh"
#   registry="$(pick_cargo_registry)"   # 稀疏索引 base URL，如 .../crates.io-index
#   apt="$(pick_apt_mirror)"            # Debian base URL
#   pair="$(pick_rustup)"               # "DIST|UPDATE"
#   npm="$(pick_npm_registry)"          # npm registry base URL
#   sdk="$(pick_sdk_url)"               # macOS SDK tarball URL（GitHub 国内加速）
#   zig="$(pick_zig_url)"               # zig tarball URL（国内镜像）
# 全部候选不可达时函数返回 1 且不输出；调用方据此决定报错或降级。
#
# 环境变量覆盖（放在候选最前，优先级最高）：
#   BILI_CARGO_REGISTRY / BILI_APT_MIRROR / BILI_RUSTUP_SET / BILI_NPM_REGISTRY
#   BILI_RUSTUP_SET 形如 "https://dist.example|https://update.example"。
#   BILI_MIRROR_PROBE_TIMEOUT 探测超时秒数（默认 10）。
#
# 原则：不依赖 Docker Hub / ghcr.io，尽量用国内服务器。
# Apple SDK 与 zig 官方 release 只在 GitHub，国内无合法镜像，故走国内加速
# 代理域名（ghfast.top）；所有下载都做 SHA256 固定校验，防止代理投毒。
# 若用户已开启 GitHub 加速或能直连，可用 BILI_SDK_URL / BILI_ZIG_URL 覆盖为直连。

# ---- 候选列表（按优先级；USTC 末位兜底） --------------------------------
MIRROR_CARGO_CANDIDATES=(
  "https://mirrors.tuna.tsinghua.edu.cn/crates.io-index"
  "https://rsproxy.cn/index"
  "https://mirrors.aliyun.com/crates.io-index"
  "https://mirrors.huaweicloud.com/repository/rust/crates.io-index"
  "https://mirrors.ustc.edu.cn/crates.io-index"
)
# 实测大文件（libllvm19 26MB）下载速度：北外 ~1.2MB/s > 阿里 ~228KB/s >
# 清华 ~76KB/s > 华为 ~25KB/s。按速度排序，避免 apt update 命中慢源卡十几分钟。
MIRROR_APT_CANDIDATES=(
  "https://mirrors.bfsu.edu.cn/debian"
  "https://mirrors.aliyun.com/debian"
  "https://mirrors.huaweicloud.com/debian"
  "https://mirrors.tuna.tsinghua.edu.cn/debian"
  "https://mirrors.ustc.edu.cn/debian"
)
# rsproxy 的 rustup 路径是 /rustup/dist；官方源作为境外兜底；USTC 风控后置末位。
MIRROR_RUSTUP_CANDIDATES=(
  "https://rsproxy.cn|https://rsproxy.cn/rustup"
  "https://static.rust-lang.org|https://static.rust-lang.org"
  "https://mirrors.ustc.edu.cn/rust-static|https://mirrors.ustc.edu.cn/rust-static/rustup"
)
MIRROR_NPM_CANDIDATES=(
  "https://registry.npmmirror.com"
  "https://registry.npmjs.org"
)

# macOS SDK（phracker/MacOSX-SDKs，从 Xcode 抽取的合法归档）。
# GitHub release 直连在国内常不可达，优先走国内加速代理；最后才是直连。
# 每个候选必须配 SHA256，下载后强制校验（防止代理投毒）。
MIRROR_SDK_URLS=(
  "https://ghfast.top/https://github.com/phracker/MacOSX-SDKs/releases/download/11.3/MacOSX11.3.sdk.tar.xz"
  "https://github.com/phracker/MacOSX-SDKs/releases/download/11.3/MacOSX11.3.sdk.tar.xz"
)
SDK_SHA256="cd4f08a75577145b8f05245a2975f7c81401d75e9535dcffbb879ee1deefcbf4"

# zig 编译器（cargo-zigbuild 依赖）。pkg.machengine.org 是国内可用的镜像，
# 官方 community mirror 列表首项；GitHub release 作为兜底。
MIRROR_ZIG_URLS=(
  "https://zig.linus.dev/zig/${ZIG_VERSION:-0.15.2}/zig-x86_64-linux-${ZIG_VERSION:-0.15.2}.tar.xz"
  "https://pkg.machengine.org/zig/${ZIG_VERSION:-0.15.2}/zig-x86_64-linux-${ZIG_VERSION:-0.15.2}.tar.xz"
  "https://ziglang.org/download/${ZIG_VERSION:-0.15.2}/zig-x86_64-linux-${ZIG_VERSION:-0.15.2}.tar.xz"
)

MIRROR_TIMEOUT="${BILI_MIRROR_PROBE_TIMEOUT:-10}"

# 候选去重并把环境变量覆盖项插到最前。
# $1=候选数组名 $2=覆盖值（可空）；结果写入全局 MIRROR_ORDERED。
_mirror_order() {
  local name="$1" override="${2:-}" item seen=""
  MIRROR_ORDERED=()
  if [ -n "$override" ]; then
    MIRROR_ORDERED+=("${override%/}")
    seen="${override%/}"
  fi
  local -a src=()
  eval 'src=("${'"$name"'[@]}")'
  for item in "${src[@]}"; do
    item="${item%/}"
    [ "$item" = "$seen" ] && continue
    MIRROR_ORDERED+=("$item")
  done
}

# 通用 HTTP 探测：$1=URL；可达返回 0。
# 统一用 HEAD：部分镜像（如 rsproxy）会忽略 Range 请求把整个 rustup-init
# 下载下来，用 -r 0-0 反而超时；HEAD 对所有候选都返回 200，速度快且不传正文。
mirror_alive() {
  local url="$1"
  command -v curl >/dev/null 2>&1 || return 1
  curl -fsSIL --max-time "$MIRROR_TIMEOUT" -o /dev/null "$url" 2>/dev/null
}

pick_cargo_registry() {
  local base
  _mirror_order MIRROR_CARGO_CANDIDATES "${BILI_CARGO_REGISTRY:-}"
  for base in "${MIRROR_ORDERED[@]}"; do
    if mirror_alive "$base/config.json"; then printf '%s\n' "$base"; return 0; fi
    printf '[mirrors] crates 候选不可用: %s\n' "$base" >&2
  done
  return 1
}

pick_apt_mirror() {
  local base
  _mirror_order MIRROR_APT_CANDIDATES "${BILI_APT_MIRROR:-}"
  for base in "${MIRROR_ORDERED[@]}"; do
    if mirror_alive "$base/dists/trixie/InRelease"; then printf '%s\n' "$base"; return 0; fi
    printf '[mirrors] apt 候选不可用: %s\n' "$base" >&2
  done
  return 1
}

pick_rustup() {
  local pair dist update
  _mirror_order MIRROR_RUSTUP_CANDIDATES "${BILI_RUSTUP_SET:-}"
  for pair in "${MIRROR_ORDERED[@]}"; do
    dist="${pair%%|*}"
    update="${pair#*|}"
    [ "$dist" != "$pair" ] || continue
    if mirror_alive "$update/dist/x86_64-unknown-linux-gnu/rustup-init"; then
      printf '%s|%s\n' "$dist" "$update"
      return 0
    fi
    printf '[mirrors] rustup 候选不可用: %s\n' "$update" >&2
  done
  return 1
}

pick_npm_registry() {
  local base
  _mirror_order MIRROR_NPM_CANDIDATES "${BILI_NPM_REGISTRY:-}"
  for base in "${MIRROR_ORDERED[@]}"; do
    if mirror_alive "$base/pnpm"; then printf '%s\n' "$base"; return 0; fi
    printf '[mirrors] npm 候选不可用: %s\n' "$base" >&2
  done
  return 1
}

# pick_sdk_url：探测并返回第一个可达的 SDK tarball URL。
# 环境变量 BILI_SDK_URL 可覆盖（直连/自建镜像）。SDK_SHA256 全局可见，
# 调用方下载后必须用它校验。
pick_sdk_url() {
  local u
  if [ -n "${BILI_SDK_URL:-}" ]; then
    mirror_alive "$BILI_SDK_URL" && { printf '%s\n' "$BILI_SDK_URL"; return 0; }
    printf '[mirrors] BILI_SDK_URL 不可达: %s\n' "$BILI_SDK_URL" >&2
    return 1
  fi
  for u in "${MIRROR_SDK_URLS[@]}"; do
    if mirror_alive "$u"; then printf '%s\n' "$u"; return 0; fi
    printf '[mirrors] SDK 候选不可用: %s\n' "$u" >&2
  done
  return 1
}

# pick_zig_url：探测并返回第一个可达的 zig tarball URL。
# 环境变量 BILI_ZIG_URL 可覆盖。
pick_zig_url() {
  local u
  if [ -n "${BILI_ZIG_URL:-}" ]; then
    mirror_alive "$BILI_ZIG_URL" && { printf '%s\n' "$BILI_ZIG_URL"; return 0; }
    printf '[mirrors] BILI_ZIG_URL 不可达: %s\n' "$BILI_ZIG_URL" >&2
    return 1
  fi
  for u in "${MIRROR_ZIG_URLS[@]}"; do
    if mirror_alive "$u"; then printf '%s\n' "$u"; return 0; fi
    printf '[mirrors] zig 候选不可用: %s\n' "$u" >&2
  done
  return 1
}

# verified_download $1=URL $2=输出路径 $3=SHA256（可空=不校验）$4=超时秒（默认 300）
# 下载到临时文件后校验 SHA256，通过才原子落位。避免半截/投毒文件被使用。
verified_download() {
  local url="$1" out="$2" expected="${3:-}" timeout="${4:-300}" tmp="${2}.part"
  command -v curl >/dev/null 2>&1 || { echo "verified_download: 缺少 curl" >&2; return 1; }
  curl -fsSL --max-time "$timeout" -o "$tmp" "$url" || { rm -f "$tmp"; return 1; }
  if [ -n "$expected" ]; then
    local actual
    actual="$(sha256sum "$tmp" | awk '{print $1}')"
    if [ "$actual" != "$expected" ]; then
      printf 'verified_download: SHA256 不匹配（期望 %s，实得 %s）\n' "$expected" "$actual" >&2
      rm -f "$tmp"
      return 1
    fi
  fi
  mv -f "$tmp" "$out"
}

# fetch_from_candidates：按候选数组顺序尝试完整下载，首个成功（含 SHA 校验）
# 者落位到 $2 并回显其 URL。绕开 HEAD 探测——部分镜像对 HEAD 响应慢/不稳，
# 但 GET 正常；先探后下会把好源误杀、错误回退到慢的官方源。
# 用法：fetch_from_candidates MIRROR_ZIG_URLS /tmp/zig.tar.xz "" 240
fetch_from_candidates() {
  local name="$1" out="$2" expected="${3:-}" timeout="${4:-300}" url override
  local -a src=()
  # 支持覆盖：BILI_ZIG_URL / BILI_SDK_URL 插到候选最前。
  case "$name" in
    MIRROR_ZIG_URLS) override="${BILI_ZIG_URL:-}" ;;
    MIRROR_SDK_URLS) override="${BILI_SDK_URL:-}" ;;
    *) override="" ;;
  esac
  eval 'src=("${'"$name"'[@]}")'
  if [ -n "$override" ]; then
    local -a ordered=("$override")
    for url in "${src[@]}"; do [ "$url" = "$override" ] || ordered+=("$url"); done
    src=("${ordered[@]}")
  fi
  for url in "${src[@]}"; do
    printf '[mirrors] 尝试下载: %s\n' "$url" >&2
    if verified_download "$url" "$out" "$expected" "$timeout"; then
      printf '%s\n' "$url"
      return 0
    fi
    printf '[mirrors] 下载失败或校验不通过: %s\n' "$url" >&2
  done
  return 1
}

# 生成 cargo config.toml 内容到 stdout；$1=稀疏索引 base URL。
cargo_config_content() {
  local base="${1%/}"
  cat <<EOF
[source.crates-io]
replace-with = "bili"

[source.bili]
registry = "sparse+${base}/"

[net]
git-fetch-with-cli = true
EOF
}
