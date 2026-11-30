# macOS 交叉打包构建镜像（本地使用，禁止发布/分发此镜像）
#
# 原则（与 docs/LINUX-PACKAGE.md 一致）：不依赖 Docker Hub / ghcr.io，
# 基础镜像复用 Linux 侧本地构建的 bili-builder-base:local（debootstrap
# 从国内 Debian 镜像得到，含 Rust/Node/pnpm/cargo 国内源）。
# 本镜像只追加 macOS 交叉编译所需的 zig / cargo-zigbuild / rcodesign /
# macOS SDK 与 DMG 工具；apt / crates / npm / zig / SDK 全部走国内可达源，
# 二进制下载均做 SHA256 固定校验。不接触 Apple ID。
#
# SDK 仅作为编译输入 COPY 进镜像，绝不进入 app 产物；
# build-macos-from-linux.sh 阶段 F 会 grep 产物中的 SDK 绝对路径，命中即失败。

ARG BASE_IMAGE=bili-builder-base:local
FROM ${BASE_IMAGE}

ENV DEBIAN_FRONTEND=noninteractive \
    PATH="/root/.cargo/bin:/root/.local/share/pnpm:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" \
    CARGO_HOME=/root/.cargo \
    RUSTUP_HOME=/root/.rustup \
    MACOSX_DEPLOYMENT_TARGET=11.0

# mirrors.sh 使用 bash 数组，RUN 里的 source 必须在 bash 下进行（默认 /bin/sh 是 dash）。
SHELL ["/bin/bash", "-c"]

# base 镜像已有 bili-apt（多候选国内 Debian 源）。追加 macOS/DMG 工具。
# base 镜像的 bili-apt 候选列表是旧顺序（清华优先，实测大文件仅 76KB/s）。
# 这里按实测速度重写为北外→阿里→华为→清华→USTC，避免 apt 下载卡十几分钟。
RUN printf '%s\n' \
      "https://mirrors.bfsu.edu.cn/debian" \
      "https://mirrors.aliyun.com/debian" \
      "https://mirrors.huaweicloud.com/debian" \
      "https://mirrors.tuna.tsinghua.edu.cn/debian" \
      "https://mirrors.ustc.edu.cn/debian" > /etc/bili-apt-mirrors \
    && bili-apt \
    && apt-get install -y --no-install-recommends \
       python3 file zip curl xz-utils ca-certificates genisoimage \
       libclang1-19 \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*
# cargo-zigbuild 0.24 文档：zig 0.15+ 配 bindgen 类 crate 需 clang 18+ 的 libclang
# （zig 自带 libc++ 19 头需要兼容 libclang）。只装 libclang1（约 7MB），不装完整
# llvm 工具链（几百 MB）——bindgen 只需要 libclang.so。运行时的 LIBCLANG_PATH
# 由 build-macos-from-linux.sh 阶段 A 动态探测导出（见该脚本）。

# Node 22+：base 镜像是 trixie 自带的 Node 20，Tauri 前端工具链在 Node 20
# 有 glob 引号兼容问题，升级到 22（npmmirror 国内源）。
ARG NODE_VERSION=22.22.2
RUN set -eu; \
    curl -fsSL --max-time 300 \
      "https://registry.npmmirror.com/-/binary/node/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz" \
      -o /tmp/node.tar.xz; \
    mkdir -p /opt/node22; \
    tar -xJf /tmp/node.tar.xz -C /opt/node22 --strip-components=1; \
    rm -f /tmp/node.tar.xz; \
    ln -sf /opt/node22/bin/node /usr/local/bin/node; \
    ln -sf /opt/node22/bin/npm /usr/local/bin/npm; \
    ln -sf /opt/node22/bin/npx /usr/local/bin/npx; \
    node -v

# 共享镜像源探测库（apt/crates/npm/zig/SDK 候选 + 校验下载函数）。
COPY scripts/container/lib/mirrors.sh /opt/bili-mirrors.sh

# zig：cargo-zigbuild 的底层编译器。tarball 由 prepare-deps.sh 在宿主预下载
# 并 COPY 进镜像（容器内直连各 zig 源过慢）。版本固定避免命名/ABI 漂移。
ARG ZIG_VERSION=0.15.2
COPY .cache/macos-deps/zig-x86_64-linux-${ZIG_VERSION}.tar.xz /tmp/zig.tar.xz
RUN set -eu; \
    mkdir -p /opt; \
    tar -xJf /tmp/zig.tar.xz -C /opt; \
    ZIG_DIR="/opt/zig-x86_64-linux-${ZIG_VERSION}"; \
    if [ ! -d "$ZIG_DIR" ]; then \
      ZIG_DIR="$(find /opt -maxdepth 1 -type d -name 'zig-*' | head -1)"; \
    fi; \
    [ -n "$ZIG_DIR" ] && [ -x "$ZIG_DIR/zig" ] || { echo "[docker] zig 解压结构异常" >&2; exit 1; }; \
    rm -rf /opt/zig; \
    mv "$ZIG_DIR" /opt/zig; \
    ln -sf /opt/zig/zig /usr/local/bin/zig; \
    rm -f /tmp/zig.tar.xz; \
    zig version

# cargo 源：复用 base 已选的国内源；若 base 无配置则按候选探测写入。
RUN set -eu; \
    . /opt/bili-mirrors.sh; \
    CARGO_CFG="${CARGO_HOME}/config.toml"; \
    if ! grep -q '^registry = ' "$CARGO_CFG" 2>/dev/null; then \
      REG="$(pick_cargo_registry)"; \
      [ -n "$REG" ] || { echo "[docker] 所有 crates 镜像均不可用" >&2; exit 1; }; \
      cargo_config_content "$REG" > "$CARGO_CFG"; \
    fi; \
    echo "[docker] cargo 源: $(sed -n 's/^registry = //p' "$CARGO_CFG" | head -1)"; \
    # rcodesign：零账号 ad-hoc / 自签证书签名。cargo-zigbuild：交叉编译入口。
    cargo install --locked cargo-zigbuild apple-codesign

# macOS SDK：GitHub 合法归档（phracker/MacOSX-SDKs），由 prepare-deps.sh 在
# 宿主经 ghfast.top 下载并 SHA256 校验后 COPY 进镜像。SDK 只作编译输入。
# 版本与 MACOSX_DEPLOYMENT_TARGET=11.0 对齐。
COPY .cache/macos-deps/MacOSX11.3.sdk.tar.xz /tmp/MacOSX.sdk.tar.xz
RUN set -eu; \
    mkdir -p /opt; \
    tar -xJf /tmp/MacOSX.sdk.tar.xz -C /opt; \
    [ -d /opt/MacOSX11.3.sdk ] || { echo "[docker] SDK 解压结构异常" >&2; exit 1; }; \
    rm -f /tmp/MacOSX.sdk.tar.xz; \
    echo "[docker] SDK 就绪: /opt/MacOSX11.3.sdk"

ENV SDKROOT=/opt/MacOSX11.3.sdk

# Zapp：纯 Go 生成 DMG，不依赖 hdiutil。二进制由 prepare-deps.sh 在宿主经
# ghfast.top 下载并 SHA256 校验后 COPY 进镜像（容器内 raw.githubusercontent
# 不可达）。这是 dmg 封装的首选路径；缺失时脚本降级 genisoimage/.app.zip。
COPY .cache/macos-deps/zapp_Linux_x86_64.tar.gz /tmp/zapp.tar.gz
RUN set -eu; \
    tar -xzf /tmp/zapp.tar.gz -C /usr/local/bin zapp; \
    chmod 755 /usr/local/bin/zapp; \
    rm -f /tmp/zapp.tar.gz; \
    zapp --version 2>&1 | head -1 || true

WORKDIR /workspace

# 项目根 .cargo/config.toml 默认清华源，可能与镜像内已选源不同，导致离线
# 解析找不到缓存。用一个 cargo 包装器给所有调用注入镜像内的 registry。
RUN mkdir -p /opt/bili-cargo-bin \
    && printf '%s\n' \
      '#!/bin/sh' \
      'REG="$(sed -n "s/^registry = \"sparse+\\(.*\\)\/\"$/\\1/p" /root/.cargo/config.toml 2>/dev/null | head -1)"' \
      'if [ -n "$REG" ]; then' \
      '  exec /root/.cargo/bin/cargo --config "source.crates-io.replace-with=\"bili\"" --config "source.bili.registry=\"sparse+${REG}/\"" "$@"' \
      'fi' \
      'exec /root/.cargo/bin/cargo --config "source.crates-io.replace-with=\"bili\"" "$@"' \
      > /opt/bili-cargo-bin/cargo \
    && chmod +x /opt/bili-cargo-bin/cargo
ENV PATH="/opt/bili-cargo-bin:${PATH}"

# 不执行 `cargo tauri build` 的 bundler；打包入口是 build-macos-from-linux.sh。
CMD ["bash", "scripts/build-macos-from-linux.sh", "--help"]
