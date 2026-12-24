# Linux 多架构打包（容器隔离方案）

本文档说明如何用仓库内的脚本，在 **Linux / WSL** 上离线、可复现地构建 6 个架构的安装包。镜像**不分发**，其他人拿到仓库后自行构建。

## 1. 方案背景

Linux GUI 依赖 WebKitGTK。Debian multiarch 下，多个架构的 `*-dev` 包不能同时安装（`/usr/share` 文件冲突），传统的"装一个架构 dev → 打包 → 卸载 → 下一个"每次都要重新 `apt update`、重装 dev 包、重建前端。

本方案改用**容器隔离**：

- 每个架构一个独立镜像，只装该架构的 dev 包，从根上消除冲突。
- 交叉编译器、Rust targets、Node/pnpm、依赖缓存放在共享 base 层，只构建一次。
- 打包时容器 `--network none`，cargo/pnpm 全部离线，**不访问外网**。
- 基础 rootfs 由 debootstrap 从探测到的可达 Debian 镜像构建，**不依赖 Docker Hub**（本机与国内镜像站通常拉不到 Docker Hub 镜像）。

## 2. 产物

`releases/` 下，版本取自 `package.json`：

**产物文件名用目标系统的 Debian 平台架构名**（与 dpkg/rpm 的 Architecture 对齐）；括号中是构建时用的内部标识（CLI `--arch` / Docker 镜像 / Rust triple）：

| 产物架构名 | 内部标识 | Rust target | deb | rpm | tar.gz |
|---|---|---|---|---|---|
| amd64 | x64 | `x86_64-unknown-linux-gnu` | ✅ | ✅ | ✅ |
| i386 | i386 | `i686-unknown-linux-gnu` | ✅ | ✅ | ✅ |
| arm64 | arm64 | `aarch64-unknown-linux-gnu` | ✅ | ✅ | ✅ |
| armhf | armhf | `armv7-unknown-linux-gnueabihf` | ✅ | ✅ | ✅ |
| riscv64 | riscv64 | `riscv64gc-unknown-linux-gnu` | ✅ | ✅ | ✅ |
| loong64 | loongarch64 | `loongarch64-unknown-linux-gnu` | ✅ | ✅ | ✅ |
| arm64-hw | arm64-hw | `aarch64-unknown-linux-gnu` | — | — | ✅ |

> `arm64-hw` 是麒麟 Kirin（如 Kirin 9006C / 银河麒麟 V10 SP1 2503）专用便携包：与 arm64 共用工具链和镜像，额外内置 Debian Mesa 25 图形栈与 8.5KB `mesa_memcpy` 兼容 shim，解决系统 Mesa 依赖麒麟私有符号 `mesa_memcpy@GLIBC_2.17` 导致的启动崩溃。仅提供 tar.gz；普通 ARM64 机器请用 `arm64` 包。详见本报告对应的《bili-dl 运行问题评估报告》。

命名规则（`arch` 为上表"产物架构名"）：

```
bili-dl_<version>_linux_<arch>_setup.deb
bili-dl_<version>_linux_<arch>_setup.rpm
bili-dl_<version>_linux_<arch>_portable.tar.gz
```

loong64 的 tar.gz 由 `package-linux.mjs` 手工组装，deb/rpm 分别由 `build-loong-deb.sh` 与 `build-loong-rpm.sh` 从 tar.gz 构造（rpm 用 `rpmbuild`，BuildArch 为 `loongarch64`）。两个脚本只提取 GUI、CLI、Web 前端与配置等白名单文件，不会把 tar.gz 的 `lib/`、`share/`、`etc/` 自包含依赖带进安装包。

每个包都包含 GUI（`bili-desktop`）、Rust CLI（`bili-dl`）、Web 前端、`bili-dl.json` 与 `CLI-USAGE.md`，**无需在目标机安装 Node.js**。

### 2.1 tar.gz 自包含绿色版

`tar.gz` 是**自包含绿色版**：顶层 `lib/` 带齐目标架构的 GTK / WebKitGTK / GStreamer 运行库与插件，`share/` 带 GSettings schema、图标、主题、MIME 类型与 DejaVu 字体，`etc/ssl/certs/ca-certificates.crt` 带 CA 证书，同时内置按目标架构编译的裁剪版 FFmpeg（`ffmpeg`、`FFMPEG-LICENSE.txt`）。`arm64-hw` 包额外内置 Mesa 25 图形栈（`lib/dri/`）与 `libmesa17.so` 兼容 shim，入口脚本自动 `LD_PRELOAD` 该 shim 并强制软件渲染。解压即用：

```bash
tar -xzf bili-dl_<version>_linux_<arch>_portable.tar.gz
cd bilidler
./bili-desktop             # GUI 安全入口，自动走包内加载器，兼容新旧系统
./bili-dl --help           # CLI 安全入口
```

Linux 版窗口完全由桌面环境的窗口管理器接管：编译期把 `tauri.conf.json` 的 `decorations` 设为 `true`、`transparent/shadow/noRedirectionBitmap` 设为 `false`（构建结束自动恢复通用版自绘配置），前端隐藏应用内自绘标题栏。因此窗口有不透明底色，不会透出桌面壁纸；标题栏、边框、阴影和拖拽缩放都由窗口管理器绘制。便携版 GUI 是直接 `cargo build` 的，必须显式带 `--features custom-protocol` 才会内嵌 `web/`，否则会去连接开发服务器并报 `Could not connect to localhost: Connection refused`。

包根目录的 `bili-desktop` / `bili-dl` 是 shell 入口脚本，真正 ELF 为同名 `.bin`。入口脚本 source `portable-launch.sh`，按包所在目录设置 `GST_PLUGIN_PATH`、`GSETTINGS_SCHEMA_DIR`、`XDG_DATA_DIRS`、`SSL_CERT_FILE`、`GST_REGISTRY`（注册表缓存落在 `$HOME/.cache/bili-dl/`），切到包根目录，再用包内动态加载器（`lib/ld-linux-*`）以 `--library-path lib` 启动真实 ELF，让加载器与 libc 都来自包内、版本自洽——因此老系统也能运行，不依赖宿主 glibc。包内主程序与 WebKit helper 另用 `patchelf --force-rpath --set-rpath '$ORIGIN/lib'` 指向同级 `lib/`（用 DT_RPATH 而非 DT_RUNPATH，确保间接依赖也能解析）。ELF interpreter 保持系统默认：内核不展开 interpreter 里的 `$ORIGIN`，强行改写会导致任何系统都无法执行。

**老系统（glibc < 2.34，如银河麒麟 V10 SP1 / glibc 2.31）直接用 `./bili-desktop` 启动即可**：入口脚本用包内动态加载器启动主程序，并在首次运行时把 WebKit helper 自动包装为走包内加载器（幂等，重复运行不再改动）；该包装对新系统同样生效，因为包内二进制可能是比宿主更新的 glibc 版本（如 Ubuntu 24.04 的 2.39 对应包内要求 2.41），不包装会崩。包内也已补齐 `libpthread.so.0` 等 glibc 转发存根，避免回退到系统旧库触发 `GLIBC_PRIVATE` 符号冲突。同时在构建镜像里补装 `libgles2` / `libgbm1`，由依赖收集脚本把 `libGLESv2.so.2` 等软件图形栈打进包内，因此 VMware 未开启 3D 的银河麒麟 V10 SP1 也能显示窗口。实测 CLI 输出 `bili-dl 0.1.1`，GUI 窗口标题为 `Bilibili Downloader`。

WebKitGTK release 版会把 `WebKitNetworkProcess` / `WebKitWebProcess` / `WebKitGPUProcess` 的查找目录写死在库里，且不读环境变量覆盖。打包时会把这些辅助进程和 injected bundle 收进包内 `webkit/`，把库里的绝对路径改写为相对路径 `webkit/`。因为 `bili-desktop` 入口脚本会切到包根目录，所以 WebKit 子进程能被正确找到。

依赖闭包由 `readelf -d` 递归 `DT_NEEDED` 收集（**不用 `ldd` 分析交叉二进制**），并对每个随包 ELF 用 `<triplet>-readelf -h` 校验 Machine，避免混入 x64 库。

**deb / rpm 不含这些运行库与数据**，仍按 Debian 包依赖由系统提供 `libwebkit2gtk-4.1-0` 等运行库。

**最小系统前提**：

- 内核 ≥ 4.x；loongarch64 ≥ 6.1。
- 任意 glibc 版本均可通过 `bili-desktop` / `bili-dl` 安全入口运行（入口用包内加载器，与宿主 glibc 无关）；更老的系统（如银河麒麟 V10 的 2.31）、以及 loongarch64 老系统（< 2.43）同样直接 `./bili-desktop` 即可（已在 V10 SP1 x64 实测）。
- 可用的 X11 或 Wayland 会话。
- GPU 驱动、D-Bus 与字体渲染体验取决于宿主系统，不随包分发。
- **无需安装 GTK / WebKitGTK / GStreamer / FFmpeg / Node.js**。

## 3. 使用方法

### 3.1 Windows（推荐，PowerShell 5.1 或 PowerShell 7）

`build.ps1` 同时兼容 Windows PowerShell 5.1 与 PowerShell 7（`pwsh`）；PowerShell 7 无需 `-ExecutionPolicy`。

```powershell
pwsh -File scripts/container/build.ps1
pwsh -File scripts/container/build.ps1 -Arch x64 arm64 -Type deb tgz   # 空格分隔
pwsh -File scripts/container/build.ps1 -Arch x64,arm64 -Type deb,tgz   # 逗号分隔
pwsh -File scripts/container/build.ps1 -BuildJobs auto -DownloadJobs auto  # 自动推导（默认）

powershell -ExecutionPolicy Bypass -File scripts/container/build.ps1
powershell -ExecutionPolicy Bypass -File scripts/container/build.ps1 -Arch arm64 -Type tgz
```

- `-Arch` / `-Type` 由脚本手工解析 `$args`，因此 `-File` 下支持**空格分隔** `-Arch x64 arm64 -Type deb tgz`、**逗号分隔** `-Arch x64,arm64 -Type deb,tgz`，以及重复写同一参数 `-Arch x64 -Arch arm64`；默认全打。`-Arch` 可选 `x64`/`i386`/`arm64`/`armhf`/`riscv64`/`loongarch64`/`all`，`-Type` 可选 `deb`/`rpm`/`tgz`/`all`，最终归一化后转发给 `build.sh` 的 `--arch` / `--type`。
- 旧的 `-Args @('--arch','arm64')` 仍可透传其他参数（如 `-Args @('--images-only','--network','host')`）。
- `-BuildJobs N` / `-DownloadJobs N`（短别名 `-B` / `-D`）控制并发，接受正整数或 `auto`；也可用环境变量 `BILI_BUILD_JOBS` / `BILI_DOWNLOAD_JOBS`。优先级：命令行 > 环境变量 > 自动推导。`auto` 时不注入环境变量，由 `build.sh` 按本机 CPU/内存决定。

`build.ps1` 会：

1. 在脚本同目录生成 `wsl-builder.config.json`（含 root/builder 的**随机密码**，UTF-8 无 BOM，已 gitignore，不会回显到控制台）。
2. 若专用 WSL `bili-dl-builder` 不存在，**先检查网络连通性并明确提示**，再下载**干净的 Debian trixie rootfs**（优先清华 LXC 镜像；仅当清华不可达时回退 Debian 官方 cloud image，这是整条链路里唯一的境外下载点，国内暂无对应镜像）并 `wsl --import`——不会复用现有 Debian WSL。WSL 已存在时不做网络检查，交由 `build.sh` 按需判断。若需完全避免境外流量，可自行准备 rootfs 放到 `%LOCALAPPDATA%\bili-dl-wsl\cache\debian-trixie-rootfs.tar.xz`，脚本会直接复用。
3. 创建 builder 用户、开启 systemd、把 apt 指向可达镜像（默认清华）。
4. 把项目路径转成 WSL 路径，调用 `build.sh`。

> rootfs 缓存在 `%LOCALAPPDATA%\bili-dl-wsl\cache\`，WSL 安装在 `%LOCALAPPDATA%\bili-dl-wsl\bili-dl-builder\`。

### 3.2 Linux / WSL（直接运行 sh）

```bash
bash scripts/container/build.sh                          # 默认当前架构 + 当前系统优先包类型（本机架构不用 Docker）
bash scripts/container/build.sh --arch all --type all    # 全部架构 + 全部包类型
bash scripts/container/build.sh --arch x64 arm64         # 指定架构，空格/逗号分隔或重复传入
bash scripts/container/build.sh --type deb tgz           # 指定包类型，空格/逗号分隔或重复传入
bash scripts/container/build.sh --arch arm64 --type tgz  # 只打 arm64 便携版
bash scripts/container/build.sh --build-jobs 4 --download-jobs 16  # 手动指定并发
bash scripts/container/build.sh --images-only            # 只构建缺失镜像，不打包
bash scripts/container/build.sh --base-only              # 只构建共享 base 镜像（macOS 交叉打包依赖）
bash scripts/container/build.sh --network host           # 临时放行容器网络（默认 none）
BILI_BUILD_JOBS=4 BILI_DOWNLOAD_JOBS=16 bash scripts/container/build.sh  # 并发加速（等价环境变量）
bash scripts/container/build.sh --help
```

`--arch` / `-A` 可选 `x64`/`i386`/`arm64`/`armhf`/`riscv64`/`loongarch64`，`--type` / `-T` 可选 `deb`/`rpm`/`tgz`（`tgz` 即 `portable.tar.gz`）；两者都支持 `all`，默认全打，且与 PowerShell 版一样支持空格分隔、逗号分隔、重复传入三种写法。六种架构都支持三种包类型；loongarch64 的 rpm 由手工脚本生成。

`build.sh` 也提供 `--build-jobs` / `-B` 与 `--download-jobs` / `-D`，取值同样是正整数或 `auto`；未指定时自动推导，规则见 4.1 节。非法值（如 `--build-jobs abc`）会立即报错退出。

脚本直接运行即可，**不需要显式设置 `--package-only`**（旧参数保留兼容，会被忽略并提示）：缺少基础工具或镜像时才联网下载，镜像齐全时全流程可离线完成；确实需要网络但所有候选镜像都不可达时会给出明确提示。`BILI_APT_MIRROR` 指定首选源；构建时按候选顺序探测第一个可达源（清华 → 阿里云 → 北外 → 华为 → USTC），USTC 因整机 IP 403 已降至末位兜底，同一顺序也用于 loong64 的 sid 索引和 `.deb` 下载。强制重建镜像需先 `docker rmi` 对应镜像。

全新克隆没有 `.deps-cache/ffmpeg-src` 时不会挂载宿主空目录，而是直接使用 base 镜像中预置的 FFmpeg 7.1.1 源码；只有宿主缓存完整（存在 `ffmpeg-7.1.1/configure`）时才覆盖挂载。需要换源码版本时可用 `BILI_FFMPEG_SRC` 指向自定义根目录。

`releases/` 中的同名安装包**默认覆盖**，重复打包无需先手动删除旧文件：`package-linux.mjs` 在构建前清理 tauri bundle 目录中的旧 deb/rpm，落盘前删除同名产物；loongarch64 的手工 deb/rpm 同样先删除旧文件再生成。日志会打印 `覆盖已有产物` / `清理旧 bundle`。

前置条件：Debian/Ubuntu 系 Linux（含 WSL）root 权限。脚本会自动安装 `docker.io`、`docker-cli`、`debootstrap`、`curl`。apt 源可用 `BILI_APT_MIRROR` 覆盖。

也支持直接调用底层脚本（适合排障）：

```bash
node scripts/package-linux.mjs <架构> [deb|rpm|tgz]   # 产物构建
bash scripts/build-loong-deb.sh                      # 仅 loongarch64 手工 deb
bash scripts/build-loong-rpm.sh                      # 仅 loongarch64 手工 rpm
```

注意：loongarch64 的 `deb` / `rpm` 不要直接传给 `package-linux.mjs`（`tauri-bundler` 不支持该 triple），请用上面的两个手工脚本或容器内入口。

## 4. 镜像分层

| 层 | 镜像名 | 内容 |
|---|---|---|
| 1 | `bili-dl-rootfs:local` | debootstrap 构建的 Debian trixie minbase（从候选镜像中选第一个可达源），`docker import` 得到 |
| 2 | `bili-builder-base:local` | 通用工具链：5 套交叉 gcc/g++、Rust 1.100.1 + 6 targets、Node 20 + pnpm、dpkg-dev/rpm（Debian 的 `rpm` 包提供 `rpmbuild`）打包工具、cargo registry 与 pnpm store 预热缓存 |
| 3 | `bili-builder:<arch>` | 仅该架构的 GUI dev 包（`libwebkit2gtk-4.1-dev` 等）；loongarch64 为独立 sysroot |

要点：

- base 层放所有架构无关的东西；multiarch 冲突源（GUI `*-dev`）隔离在第 3 层。
- base 镜像在构建时探测可达的镜像写进配置：cargo sparse 候选为清华 / rsproxy / 阿里云 / 华为 / USTC，rustup 候选为 rsproxy / 官方源 / USTC，npm 候选为 npmmirror / 官方源；crates.io 直连在国内容器内极慢。rustup-init 不再经过 `sh.rustup.rs`。USTC 已被实测整机 IP 403（crates/rustup/apt 全部不可用），仅保留为末位兜底。
- 仓库根目录的 `.cargo/config.toml` 默认清华源（source 名 `bili`），优先级高于镜像内的 `~/.cargo/config.toml`；若构建时探测换用了别的源，两者不一致会导致离线解析失败。`entrypoint.sh` 在容器内放置 `cargo` 包装器，给所有 cargo 调用（包括 tauri 内部调用）注入 `--config 'source.crates-io.replace-with="bili"'`，并从镜像内配置提取实际 registry 一并注入，统一使用预热缓存对应的源。
- 镜像候选与探测逻辑统一放在 `scripts/container/lib/mirrors.sh`；`BILI_APT_MIRROR` 可覆盖首选源，其后依次为清华 → 阿里云 → 北外 → 华为 → USTC。USTC 曾出现整机 IP 403 和 pool 目录 403，单源失效不会阻断构建。各类源还可用 `BILI_CARGO_REGISTRY` / `BILI_RUSTUP_SET` 覆盖。
- 前端依赖缓存用 `pnpm fetch` 预热；打包时 `pnpm install --offline --store-dir /root/.local/share/pnpm/store` 显式指定镜像内 store——`/work` 是挂载卷，跨文件系统无法硬链接，不指定会缓存未命中。
- `build.sh` 会把宿主机的 `scripts/container/linux/entrypoint.sh` 挂载进容器覆盖镜像内版本，改入口脚本不必重建 6 个镜像。

镜像只在本地构建，不推送到任何 registry。

### 4.1 并发下载与缓存

- **架构镜像并行构建**：`BILI_BUILD_JOBS`（`build.sh --build-jobs` / `-B`，`build.ps1 -BuildJobs` / `-B`）控制同时 `docker build` 的架构数。**未指定时自动推导**：取 CPU 核数的一半（上限 4），并按约 4 GB/并发受可用内存限制，最少 1。注意磁盘与带宽占用会随并发上升，机械盘/小带宽可显式降到 1～2。
- **loong64 依赖并发下载**：`BILI_DOWNLOAD_JOBS`（`build.sh --download-jobs` / `-D`，`build.ps1 -DownloadJobs` / `-D`）控制 `setup-loong-sysroot.sh` 内并发 `curl` 的线程数。**未指定时自动推导**：CPU 核数 ×2，限制在 4～8（镜像站限流时高并发反而更慢）。脚本从 Packages 索引读取 `Filename`/`Size`/`SHA256`，替代原逐包 `apt-get download` 的串行进程开销（约 400 个包）。
- 两边都接受 `auto` 作为显式“自动”值；优先级：命令行 > 环境变量 > 自动推导。脚本启动时会打印最终采用的线程数及是否为自动推导。
- **文件级缓存**：下载与解压在同一个构建层内完成，`.deb` 缓存（`~/loong-debs-sid`）用于本次构建的重试与补漏。其中运行时依赖包会复制到 `/opt/loong64-runtime-debs/` 并保留（约 460 MB），供 `collect-runtime-deps.sh` 为 tar.gz 收集 loong64 运行库；`$CACHE` 本身在解压后删除。跨构建的复用依赖 Docker layer cache；索引解析失败会自动回退到原串行路径。
- **缓存复用的边界**：镜像已存在时 `build.sh` 完全跳过构建（最强的缓存层）；镜像层一旦因 Dockerfile 变化失效，只有该层内的下载会重来。Docker 自身的 layer cache 同样生效——不改 Dockerfile 就不会重下 apt/cargo/pnpm。
- 单包下载 worker 先校验缓存（Size + SHA256），未命中时按镜像候选列表逐个换主机重试；另有两轮低并发补漏，专门应对镜像站对高并发的限流。

> 提示：并发越高并非越快。带宽有限时把 `BILI_DOWNLOAD_JOBS` 降到 4～8； loongarch64 单个包最大约 29 MB，8 线程通常已能吃满国内镜像带宽。

### 4.2 镜像体积优化

裁剪必须在产生数据的**同一个 RUN 层**内完成，否则 Docker 的白外文件不会回收下层空间。已实施的优化：

- apt 安装后立即 `apt-get clean` 并清除 `/var/lib/apt/lists/*`，避免每层残留 570～760 MB 的 `.deb` 缓存。
- 删除 `/usr/share/doc`、`/usr/share/man` 和 npm 缓存；这些文档不参与编译与链接。
- loongarch64 sysroot 只保留交叉链接真正需要的 `usr/lib/loongarch64-linux-gnu`、`usr/include` 和 `usr/share/pkgconfig`；交叉架构可执行文件（约 500 MB）、locale/doc（约 780 MB）、ispell/python 等辅助数据全部删除。`.so`/`.a`、头文件、pkgconfig、SONAME 修复均保留。
- 上述裁剪只影响构建期缓存；打包容器仍以 `--network none` 运行，所有编译/链接依赖预置在镜像内，离线打包能力不变。

## 5. loongarch64 的特殊处理

`tauri-bundler` 不认识 `loongarch64-unknown-linux-gnu`，因此：

- **不跑 `tauri build`**：CLI 和 GUI 都用 `cargo build --target loongarch64-unknown-linux-gnu` 直接编译。
- tar.gz 由 `package-linux.mjs` 手工组装；deb 由 `scripts/build-loong-deb.sh` 用 `dpkg-deb` 构造，rpm 由 `scripts/build-loong-rpm.sh` 用 `rpmbuild` 构造（均输出到 `releases/`）。

依赖来源的特殊性：

- Debian **trixie** 源没有 loong64 的 `Packages` 索引，但 **sid** 源有（`dists/sid/main/binary-loong64/Packages.xz`）。sid 的 glib 依赖 `GLIBC_2.43`，所以 loong64 的交叉 gcc/libc 也从 sid amd64 安装，避免链接期 `free_sized@GLIBC_2.43` 未定义。
- `scripts/setup-loong-sysroot.sh` 用 sid loong64 源解析 webkit2gtk 的**整棵依赖树**（避开 multiarch `Breaks` 冲突），按 Packages 索引并发下载 `.deb` 并用 Size/SHA256 校验，全部 `dpkg-deb -x` 解压到独立 sysroot，不污染宿主 dpkg 数据库。索引解析失败时回退串行 `apt-get download`。
- flite（webkit 的 TTS 后端）和 ALSA（flite 依赖 `libasound.so.2`）不在 apt 依赖树里，需从 pool 单独补；flite 实体为 `.so.2.2` 而 webkit 引用 `.so.1`，脚本会修 SONAME 符号链接和 `libc.so` 链接脚本。
- `PKG_CONFIG_SYSROOT_DIR` 会把 `.pc` 里的路径重写到 sysroot，链接时仍用 loong64 的实际 `.so`。

> 历史坑：曾用"从 x64 镜像导出 `.pc` 文本合并进 loong sysroot"的 hack，那会让编译期通过但链接期失败（缺少真实 `.so`）。改为 sid 源 apt 方案后已完全移除，`.pc` 全部是 loong64 原生开发包提供的。

`build-loong-deb.sh` / `build-loong-rpm.sh` 的暂存目录默认 `/tmp`；因为 `/work` 从 Windows/NTFS 挂载时权限恒为 777，`dpkg-deb` 会拒绝 control 目录，`rpmbuild` 的目录约定也会受影响。如需覆盖：`BUILD_STAGE=<路径> bash scripts/build-loong-deb.sh`（rpm 同理）。rpm spec 设置 `BuildArch: loongarch64`、`AutoReqProv: no`，依赖改为手工声明 `webkit2gtk4.1` 与 `gtk3`，避免交叉构建时依赖生成器误扫 x86 工具。校验：`rpm -qp --qf '%{ARCH}\n' <rpm>` 应为 `loongarch64`。

## 6. 验证与排障

- 校验 GUI 架构：`loongarch64-linux-gnu-readelf -h <bili-desktop>` 应显示 `LoongArch`。
- 校验 deb 架构：`dpkg-deb -f <deb> Architecture` 应为 `loong64`。
- 校验 sysroot 完整性：`scripts/setup-loong-sysroot.sh` 末尾会打印 webkit 版本和 `DT_NEEDED` 缺失数（0 为正常；`libstdc++`/`libgcc_s` 由工具链提供，校验脚本未搜到可忽略）。
- Docker 在 WSL 里偶发掉线：`build.sh` 会尝试 `systemctl`，失败则 `nohup dockerd`，日志在 `/var/log/dockerd-container.log`。
- 只打 tar.gz 可以快速验证 GUI 交叉编译（最难的部分），再跑完整打包。

### 6.1 银河麒麟 V10 SP1 无系统改动的验证方法

宿主为 Windows + VMware Workstation，客户机为银河麒麟 V10 SP1（用户 `vbox`，密码 `1234qwer`，glibc 2.31，UKUI/X11）。全程不执行 `apt install`、不改系统配置，只在客户机 `/tmp` 放临时文件，验证后删除。

```bash
VMRUN="/c/Program Files (x86)/VMware/VMware Workstation/vmrun.exe"
VMX="D:/虚拟机/KylinOS/KylinOS.vmx"
export MSYS2_ARG_CONV_EXCL='*'   # Git Bash 不要把 Windows 路径转成 /c/...
```

`vmrun` 的路径规则容易踩坑：`fileExistsInGuest` / `directoryExistsInGuest` 用**不带前导斜杠**的客户机路径（如 `bin/sh`、`tmp`）；`copyFileFromHostToGuest` / `copyFileFromGuestToHost` 必须用**绝对路径**（如 `/tmp/a.tar.gz`）；`runProgramInGuest` 不加 `-interactive` 时用 `bin/sh`，加 `-interactive` 时用 `/bin/sh`。

步骤：

1. 探测环境（只读）：

   ```bash
   "$VMRUN" -gu vbox -gp 1234qwer runProgramInGuest "$VMX" -interactive /bin/sh -c \
     'echo DISPLAY=$DISPLAY > /tmp/kylin-probe.txt; echo XDG_CURRENT_DESKTOP=$XDG_CURRENT_DESKTOP >> /tmp/kylin-probe.txt; true'
   "$VMRUN" -gu vbox -gp 1234qwer copyFileFromGuestToHost "$VMX" "/tmp/kylin-probe.txt" 'C:\Users\Qisato\AppData\Local\Temp\kylin-probe.txt'
   ```

   预期 `DISPLAY=:0`、`XDG_CURRENT_DESKTOP=UKUI`、`XDG_SESSION_TYPE=x11`。

2. 把 `bili-dl_<version>_linux_amd64_portable.tar.gz` 复制到 `/tmp/bili-dl-x64.tar.gz`，再用 `runProgramInGuest` 在 `/tmp/bili-kylin` 解压。（Kirin ARM 机器改用 `bili-dl_<version>_linux_arm64-hw_portable.tar.gz`，它已内置 Mesa 25 + shim。）

3. CLI 验证（用包内动态加载器，绕开系统 glibc 2.31）：

   ```bash
   ./lib/ld-linux-x86-64.so.2 --library-path ./lib ./bili-dl --version
   ```

   预期输出 `bili-dl 0.1.1`。

4. GUI 验证（必须带 `-interactive` 才能拿到 `DISPLAY`）：

   ```bash
   "$VMRUN" -gu vbox -gp 1234qwer runProgramInGuest "$VMX" -interactive -noWait /bin/sh -c \
     'cd /tmp/bili-kylin/bilidler && exec ./bili-desktop > /tmp/bili-gui.log 2>&1'
   ```

5. 确认成功：进程列表出现 `bili-desktop`、`WebKitNetworkProcess.bin`、`WebKitWebProcess.bin`；`wmctrl -l` 出现 `Bilibili Downloader`；`import -window root /tmp/screen.png` 可看到完整窗口。

若使用旧包，可能出现两类已知错误：主程序报 `libpthread.so.0: undefined symbol: __libc_pthread_init, version GLIBC_PRIVATE`，或 helper 报 `GLIBC_2.35 not found`。这是包内缺少 glibc 转发存根 / helper 包装逻辑，确认包内 `portable-launch.sh` 的 `portable_wrap_helpers` 已生效后再测；当前打包脚本已内置修复（helper 无条件包装，且入口统一走包内加载器）。无 3D 的 VMware 若报 `Couldn't open libGLESv2.so.2`，说明包内缺软件图形栈，当前镜像已补装 `libgles2` / `libgbm1` 并随包分发。

调试结束后删除客户机 `/tmp/bili-kylin`、`/tmp/bili-dl-x64.tar.gz` 与 `/tmp/kylin-*.log`，不留系统级改动。

## 7. AppImage 与麒麟 deb（从 tar.gz 派生）

`scripts/linux-appimage.mjs` 不重新交叉编译，直接消费已产出的自包含 tar.gz：

- AppImage：把整个 `bilidler/` 放进 `AppDir/usr/opt/bilidler`，根 `AppRun` 调用原入口脚本；构建时预置 WebKit helper 包装脚本，避免运行时在只读挂载里改写。运行时文件从 AppImageKit `continuous` 渠道下载并缓存到 `.deps-cache/appimage/`。官方仅提供 `x86_64` / `i686` / `aarch64` / `armhf` 四种 runtime，所以 riscv64 与 loong64 没有 AppImage（脚本显式跳过，不伪造）。
- 麒麟 deb：仅 `arm64-hw`，以 `Architecture: arm64` 生成，内容安装到 `/usr/lib/bilidler`，`bili-desktop` / `bili-dl` 包装脚本放在 `/usr/bin/`，与通用 deb 的目录约定一致；包名仍为 `bilibili-downloader`。
- 入口：`pnpm package:linux:extensions`、`pnpm package:linux:appimage`、`pnpm package:linux:hw-deb`；`package:all` 默认在 Linux 本体之后执行，可用 `--skip-linux-extensions` 跳过。

## 8. 相关文件

```
scripts/container/
  build.sh / build.ps1     兼容转发入口（旧命令路径继续有效）
  lib/mirrors.sh           镜像源候选与探测（apt / crates / rustup / npm，USTC 末位兜底）
  linux/
    build.sh / build.ps1   Linux/WSL 主脚本与 Windows 入口
    Dockerfile.base        共享工具链层
    Dockerfile.builder     架构层
    entrypoint.sh          容器内打包入口（离线 pnpm + 按 BILI_TYPES 选择 package-linux.mjs 目标）
    collect-runtime-deps.sh  tar.gz 运行依赖闭包收集/架构校验/verify
    .dockerignore          排除 node_modules/target/releases/.git/敏感文件
  macos/                   纯 Linux 构建 macOS 包的镜像与入口（见 MACOS-PACKAGE.md）
  wsl-builder.config.json  随机密码（gitignore，不提交）
scripts/
  package-linux.mjs    deb/rpm/tar.gz 构建（tgz 额外接入 FFmpeg 与依赖收集）
  linux-appimage.mjs   从 tar.gz 派生 AppImage 与麒麟 arm64-hw deb
  ffmpeg-build-linux.sh   裁剪版 FFmpeg 交叉编译（供 tgz 内置）
  setup-loong-sysroot.sh   loong64 sysroot 构建
  build-loong-deb.sh   loong64 deb 手工构造
  build-loong-rpm.sh   loong64 rpm 手工构造（rpmbuild）
  setup-cross.sh       非容器方式安装交叉依赖（旧路径，容器方案不需要）
```
