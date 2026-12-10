# 架构镜像：FROM base，只叠加该架构的 GUI dev 包（multiarch 冲突隔离在此层）。
ARG BASE_IMAGE=bili-builder-base:local
FROM ${BASE_IMAGE}

ARG ARCH
ARG DEB_ARCH
ARG BILI_DOWNLOAD_JOBS=8
ARG BILI_APT_MIRROR=https://mirrors.tuna.tsinghua.edu.cn/debian
ENV DEBIAN_FRONTEND=noninteractive \
    BILI_DOWNLOAD_JOBS=${BILI_DOWNLOAD_JOBS} \
    BILI_APT_MIRROR=${BILI_APT_MIRROR}

COPY scripts/setup-loong-sysroot.sh /opt/setup-loong-sysroot.sh
COPY scripts/container/linux/entrypoint.sh /entrypoint.sh
COPY scripts/container/linux/collect-runtime-deps.sh /opt/collect-runtime-deps.sh
RUN chmod +x /opt/setup-loong-sysroot.sh /entrypoint.sh /opt/collect-runtime-deps.sh

# loongarch64：trixie 源无 loong64 索引，用 sid loong64 源解析依赖树后解压到独立 sysroot。
# 其余架构：dpkg --add-architecture + apt 安装 GUI dev 包。
# loong64 分支还会校验 setup-loong-sysroot.sh 留在 /opt 的绿色版运行时 .deb 与包列表。
RUN set -eux; \
    if [ "$ARCH" = "loongarch64" ]; then \
      bash /opt/setup-loong-sysroot.sh; \
      test -d /opt/loong64-runtime-debs; \
      test -f /opt/loong64-runtime-pkgs.txt; \
    else \
      dpkg --add-architecture "$DEB_ARCH"; \
      apt-get update -o Acquire::Retries=5; \
      apt-get install -y --no-install-recommends \
        "libwebkit2gtk-4.1-dev:$DEB_ARCH" \
        "libayatana-appindicator3-dev:$DEB_ARCH" \
        "librsvg2-dev:$DEB_ARCH" \
        "libgles2:$DEB_ARCH" \
        "libgbm1:$DEB_ARCH" \
        -o Dpkg::Options::="--force-overwrite"; \
      dpkg --configure -a || true; \
      apt-get clean; \
      rm -rf /var/lib/apt/lists/* /usr/share/doc/* /usr/share/man/*; \
    fi

# sid 的 glib 需要 GLIBC_2.43；trixie 自带的 loong64 交叉 libc 是 2.41，
# 链接期会报 free_sized@GLIBC_2.43 未定义。只给 loong64 层升级交叉工具链。
RUN set -eux; \
    if [ "$ARCH" = "loongarch64" ]; then \
      printf 'deb [arch=amd64] %s sid main\n' "$BILI_APT_MIRROR" > /etc/apt/sources.list.d/sid-amd64.list; \
      for f in /etc/apt/sources.list /etc/apt/sources.list.d/*.list /etc/apt/sources.list.d/*.sources; do \
        [ -f "$f" ] || continue; \
        sed -i "s#https://mirrors.ustc.edu.cn/debian#$BILI_APT_MIRROR#g" "$f"; \
      done; \
      apt-get update -o Acquire::Retries=5; \
      apt-get install -y --no-install-recommends \
        gcc-loongarch64-linux-gnu g++-loongarch64-linux-gnu \
        libc6-dev-loong64-cross libstdc++6-loong64-cross; \
      apt-get clean; \
      rm -rf /var/lib/apt/lists/* /usr/share/doc/* /usr/share/man/*; \
    fi

ENV BILI_ARCH=${ARCH}
