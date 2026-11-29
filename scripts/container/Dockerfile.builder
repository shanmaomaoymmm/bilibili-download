# 架构镜像：FROM base，只叠加该架构的 GUI dev 包（multiarch 冲突隔离在此层）。
ARG BASE_IMAGE=bili-builder-base:local
FROM ${BASE_IMAGE}

ARG ARCH
ARG DEB_ARCH
ENV DEBIAN_FRONTEND=noninteractive

COPY scripts/setup-loong-sysroot.sh /opt/setup-loong-sysroot.sh
COPY scripts/container/entrypoint.sh /entrypoint.sh
RUN chmod +x /opt/setup-loong-sysroot.sh /entrypoint.sh

# loongarch64：trixie 源无 loong64 索引，用 sid loong64 源解析依赖树后解压到独立 sysroot。
# 其余架构：dpkg --add-architecture + apt 安装 GUI dev 包。
RUN set -eux; \
    if [ "$ARCH" = "loongarch64" ]; then \
      bash /opt/setup-loong-sysroot.sh; \
    else \
      dpkg --add-architecture "$DEB_ARCH"; \
      apt-get update -o Acquire::Retries=5; \
      apt-get install -y --no-install-recommends \
        "libwebkit2gtk-4.1-dev:$DEB_ARCH" \
        "libayatana-appindicator3-dev:$DEB_ARCH" \
        "librsvg2-dev:$DEB_ARCH" \
        -o Dpkg::Options::="--force-overwrite"; \
      dpkg --configure -a || true; \
      rm -rf /var/lib/apt/lists/*; \
    fi

ENV BILI_ARCH=${ARCH}
