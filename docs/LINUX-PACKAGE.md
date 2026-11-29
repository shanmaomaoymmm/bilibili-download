# Linux 多架构打包（容器隔离方案）

本文档说明如何用仓库内的脚本，在 **Linux / WSL** 上离线、可复现地构建 6 个架构的安装包。镜像**不分发**，其他人拿到仓库后自行构建。

## 1. 方案背景

Linux GUI 依赖 WebKitGTK。Debian multiarch 下，多个架构的 `*-dev` 包不能同时安装（`/usr/share` 文件冲突），传统的"装一个架构 dev → 打包 → 卸载 → 下一个"每次都要重新 `apt update`、重装 dev 包、重建前端。

本方案改用**容器隔离**：

- 每个架构一个独立镜像，只装该架构的 dev 包，从根上消除冲突。
- 交叉编译器、Rust targets、Node/pnpm、依赖缓存放在共享 base 层，只构建一次。
- 打包时容器 `--network none`，cargo/pnpm 全部离线，**不访问外网**。
- 基础 rootfs 由 debootstrap 从 USTC 源构建，**不依赖 Docker Hub**（本机与国内镜像站通常拉不到 Docker Hub 镜像）。

## 2. 产物

`releases/` 下，版本取自 `package.json`：

| 架构 | Rust target | deb | rpm | tar.gz |
|---|---|---|---|---|
| x64 | `x86_64-unknown-linux-gnu` | ✅ | ✅ | ✅ |
| i386 | `i686-unknown-linux-gnu` | ✅ | ✅ | ✅ |
| arm64 | `aarch64-unknown-linux-gnu` | ✅ | ✅ | ✅ |
| armhf | `armv7-unknown-linux-gnueabihf` | ✅ | ✅ | ✅ |
| riscv64 | `riscv64gc-unknown-linux-gnu` | ✅ | ✅ | ✅ |
| loongarch64 | `loongarch64-unknown-linux-gnu` | ✅ | — | ✅ |

命名规则：

```
bili-dl_<version>_linux_<arch>_setup.deb
bili-dl_<version>_linux_<arch>_setup.rpm
bili-dl_<version>_linux_<arch>_portable.tar.gz
```

loongarch64 无 rpm：`tauri-bundler` 不认识该 triple，deb 与 tar.gz 由脚本手工构造。

每个包都包含 GUI（`bili-desktop`）、Rust CLI（`bili-dl`）、Web 前端、`bili-dl.json` 与 `CLI-USAGE.md`，**无需在目标机安装 Node.js**。

## 3. 使用方法

### 3.1 Windows（推荐，PowerShell）

```powershell
powershell -ExecutionPolicy Bypass -File scripts/container/build.ps1
powershell -ExecutionPolicy Bypass -File scripts/container/build.ps1 -Args @('--arch','arm64')
powershell -ExecutionPolicy Bypass -File scripts/container/build.ps1 -Args @('--package-only')
```

`build.ps1` 会：

1. 在脚本同目录生成 `wsl-builder.config.json`（含 root/builder 的**随机密码**，已 gitignore，不会回显到控制台）。
2. 若专用 WSL `bili-dl-builder` 不存在，从网络下载**干净的 Debian trixie rootfs**（优先清华 LXC 镜像，回退 Debian 官方 cloud image）并 `wsl --import`——不会复用现有 Debian WSL。
3. 创建 builder 用户、开启 systemd、把 apt 指向 USTC。
4. 把项目路径转成 WSL 路径，调用 `build.sh`。

> rootfs 缓存在 `%LOCALAPPDATA%\bili-dl-wsl\cache\`，WSL 安装在 `%LOCALAPPDATA%\bili-dl-wsl\bili-dl-builder\`。

### 3.2 Linux / WSL（直接运行 sh）

```bash
bash scripts/container/build.sh                    # 全流程：建镜像 + 打全部架构
bash scripts/container/build.sh --arch arm64       # 只处理指定架构
bash scripts/container/build.sh --images-only      # 只构建镜像
bash scripts/container/build.sh --package-only     # 只用已有镜像打包
bash scripts/container/build.sh --network host     # 临时放行容器网络（默认 none）
bash scripts/container/build.sh --help
```

前置条件：Debian/Ubuntu 系 Linux（含 WSL）root 权限。脚本会自动安装 `docker.io`、`docker-cli`、`debootstrap`、`curl`。apt 源可用 `BILI_APT_MIRROR` 覆盖。

也支持直接调用底层脚本（适合排障）：

```bash
node scripts/package-linux.mjs <架构> [deb|rpm|tgz]   # 产物构建
bash scripts/build-loong-deb.sh                      # 仅 loongarch64 手工 deb
```

## 4. 镜像分层

| 层 | 镜像名 | 内容 |
|---|---|---|
| 1 | `bili-dl-rootfs:local` | USTC debootstrap 的 Debian trixie minbase，`docker import` 得到 |
| 2 | `bili-builder-base:local` | 通用工具链：5 套交叉 gcc/g++、Rust 1.100.1 + 6 targets、Node 20 + pnpm、rpm/deb 打包工具、cargo registry 与 pnpm store 预热缓存 |
| 3 | `bili-builder:<arch>` | 仅该架构的 GUI dev 包（`libwebkit2gtk-4.1-dev` 等）；loongarch64 为独立 sysroot |

要点：

- base 层放所有架构无关的东西；multiarch 冲突源（GUI `*-dev`）隔离在第 3 层。
- cargo USTC sparse registry、rustup USTC、npmmirror registry 都写在 base 里；crates.io 直连在国内容器内极慢。
- 前端依赖缓存用 `pnpm fetch` 预热；打包时 `pnpm install --offline --store-dir /root/.local/share/pnpm/store` 显式指定镜像内 store——`/work` 是挂载卷，跨文件系统无法硬链接，不指定会缓存未命中。
- `build.sh` 会把宿主机的 `entrypoint.sh` 挂载进容器覆盖镜像内版本，改入口脚本不必重建 6 个镜像。

镜像只在本地构建，不推送到任何 registry。

## 5. loongarch64 的特殊处理

`tauri-bundler` 不认识 `loongarch64-unknown-linux-gnu`，因此：

- **不跑 `tauri build`**：CLI 和 GUI 都用 `cargo build --target loongarch64-unknown-linux-gnu` 直接编译。
- tar.gz 由 `package-linux.mjs` 手工组装；deb 由 `scripts/build-loong-deb.sh` 用 `dpkg-deb` 构造（输出到 `releases/`）。

依赖来源的特殊性：

- Debian **trixie** 源没有 loong64 的 `Packages` 索引，但 **sid** 源有（`dists/sid/main/binary-loong64/Packages.xz`）。
- `scripts/setup-loong-sysroot.sh` 用 sid loong64 源 + `apt-get download`（不做依赖解析，避开 multiarch `Breaks` 冲突）拉取 webkit2gtk 的**整棵依赖树**，全部 `dpkg-deb -x` 解压到独立 sysroot，不污染宿主 dpkg 数据库。
- flite（webkit 的 TTS 后端）和 ALSA（flite 依赖 `libasound.so.2`）不在 apt 依赖树里，需从 pool 单独补；flite 实体为 `.so.2.2` 而 webkit 引用 `.so.1`，脚本会修 SONAME 符号链接和 `libc.so` 链接脚本。
- `PKG_CONFIG_SYSROOT_DIR` 会把 `.pc` 里的路径重写到 sysroot，链接时仍用 loong64 的实际 `.so`。

> 历史坑：曾用"从 x64 镜像导出 `.pc` 文本合并进 loong sysroot"的 hack，那会让编译期通过但链接期失败（缺少真实 `.so`）。改为 sid 源 apt 方案后已完全移除，`.pc` 全部是 loong64 原生开发包提供的。

`build-loong-deb.sh` 的 deb 构建暂存目录默认 `/tmp`；因为 `/work` 从 Windows/NTFS 挂载时权限恒为 777，`dpkg-deb` 会拒绝 control 目录。如需覆盖：`BUILD_STAGE=<路径> bash scripts/build-loong-deb.sh`。

## 6. 验证与排障

- 校验 GUI 架构：`loongarch64-linux-gnu-readelf -h <bili-desktop>` 应显示 `LoongArch`。
- 校验 deb 架构：`dpkg-deb -f <deb> Architecture` 应为 `loong64`。
- 校验 sysroot 完整性：`scripts/setup-loong-sysroot.sh` 末尾会打印 webkit 版本和 `DT_NEEDED` 缺失数（0 为正常；`libstdc++`/`libgcc_s` 由工具链提供，校验脚本未搜到可忽略）。
- Docker 在 WSL 里偶发掉线：`build.sh` 会尝试 `systemctl`，失败则 `nohup dockerd`，日志在 `/var/log/dockerd-container.log`。
- 只打 tar.gz 可以快速验证 GUI 交叉编译（最难的部分），再跑完整打包。

## 7. 相关文件

```
scripts/container/
  build.ps1            Windows 入口：创建专用 WSL + 调用 build.sh
  build.sh             Linux/WSL 主脚本：镜像构建 + 打包
  Dockerfile.base      共享工具链层
  Dockerfile.builder   架构层
  entrypoint.sh        容器内打包入口（离线 pnpm + package-linux.mjs）
  .dockerignore        排除 node_modules/target/releases/.git/敏感文件
  wsl-builder.config.json  随机密码（gitignore，不提交）
scripts/
  package-linux.mjs    deb/rpm/tar.gz 构建
  setup-loong-sysroot.sh   loong64 sysroot 构建
  build-loong-deb.sh   loong64 deb 手工构造
  setup-cross.sh       非容器方式安装交叉依赖（旧路径，容器方案不需要）
```
