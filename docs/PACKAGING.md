# 打包与发布

本项目可为 Windows / Linux / macOS / HarmonyOS 四个平台产出安装包与绿色版。所有产物输出到仓库根目录的 `releases/`（该目录被 Git 忽略，仅保留 `.gitkeep`；`SHA256SUMS`、`BUILD_REPORT.md` 与全部产物都是本地交付物，不提交）。

## 全平台一键打包

```bash
pnpm install --frozen-lockfile
pnpm package:all                         # Windows + winlegacy 兼容版 + Linux + macOS + HarmonyOS
pnpm package:all -- --skip-macos         # 跳过 macOS
pnpm package:all -- --skip-win7          # 跳过 winlegacy 兼容版
pnpm package:all -- --reset-wsl          # 删除旧专用 WSL，重建镜像后全量打包
pnpm package:all -- --harmony-mode=debug # 鸿蒙打 debug 包
```

### 打包命令速查

完整重打所有产物时，按下面顺序执行即可；`package:all` 会在最后统一汇总全部产物的 `SHA256SUMS`。

```bash
pnpm install --frozen-lockfile
pnpm package:all                    # Windows + winlegacy + Linux + macOS + HarmonyOS
pnpm package:all -- --network=host  # 容器 pnpm/cargo 缓存缺包时，放行网络在线补齐
```

只重打 Linux（19 个产物：6 架构 × deb/rpm/tgz + 麒麟 `arm64-hw` tgz）：

```bash
pnpm package:linux:all              # 默认断网，依赖缓存齐全时最快
pnpm package:linux:all:online       # 等价命令，放行容器网络补依赖
# 底层等价写法：
node scripts/package-unix.mjs linux --arch all --type all --network host
```

单平台/单架构打包直接用参数，例如 `pnpm package:linux -- --arch x64 --type tgz`。注意 `--arch` 接收内部标识（`x64`、`loongarch64` 等），产物文件名会映射成 Debian 风格（`amd64`、`loong64`）。

> `pnpm-workspace.yaml` 设置了 `verifyDepsBeforeRun: false`，避免 `pnpm <script>` 每次执行前触发依赖校验/安装。改动依赖后请先显式运行 `pnpm install --frozen-lockfile`。

前置依赖：Node.js ≥ 20 + pnpm、Rust、MSYS2（Windows）、WSL2（Linux/macOS 打包用）与 DevEco Studio（鸿蒙打包用）。`package:all` 只做串联与前置检查，各平台脚本仍可单独运行；它会自动创建/复用专用 WSL 与 Docker 镜像，自动构建桌面前端，按需补齐 MSYS2 包和 Rust target。`--reset-wsl` 会清除旧 WSL 与镜像，用于验证全新环境下可复现打包。

完整跑一遍共 **32 个发布文件**：Windows 6 个（x64/x86/arm64 各 setup + portable）、winlegacy 兼容版 2 个（x64/x86 绿色版）、Linux 19 个（amd64/i386/arm64/armhf/riscv64/loong64 各 deb/rpm/tar.gz 共 18 个 + 麒麟专用 arm64-hw tar.gz 1 个）、macOS 6 个（x64/arm64/universal 各 dmg/zip，保留各自平台习惯命名）、HarmonyOS 1 个（arm64 HAP）。用 `--skip-win7` 则回到 30 个。`package:all` 在所有平台结束后统一汇总 `SHA256SUMS`，覆盖全部产物。

产物文件名中的架构用**目标系统的平台架构名**：Windows `x86`/`x64`/`arm64`，Linux 用 Debian 风格的 `i386`/`amd64`/`arm64`/`armhf`/`riscv64`/`loong64`（外加麒麟专用 `arm64-hw`）。CLI `--arch` 参数仍用内部标识（Linux `x64`/`loongarch64` 等），与产物名不同。

## 参数约定

各平台入口（`pnpm package` / `pnpm package:windows` / `pnpm package:linux` / `pnpm package:macos`）共享以下约定：

- `pnpm package` 打**当前平台 + 当前架构**；`pnpm package:windows` 只打 Windows。
- `--arch` 默认当前架构，`all` 为全部架构（Windows: x64/x86/arm64；Linux: x64/i386/arm64/armhf/riscv64/loongarch64；macOS: x64/arm64/universal）。
- `--type` 默认当前系统最优先的包类型（Debian→deb，RHEL 系→rpm，Windows→setup，macOS→dmg），`all` 为全部类型；也接受 `installer` / `portable` 通用别名。
- Linux / macOS 只打本机架构时不使用 Docker，直接调用宿主工具链；跨架构或 `all` 才走容器。
- `pnpm package:linux` / `pnpm package:macos` 会自动识别运行环境：Windows 上走 WSL，Linux 上直接执行 `build.sh`；`--mode=wsl|direct` 可覆盖，`--dry-run` 只看命令。Linux 下直接用原生交叉打包脚本仍是 `pnpm package:linux:native`。

```bash
pnpm package -- --arch all --type all          # 当前平台全部架构 + 全部包类型
pnpm package:macos -- --arch all --type all    # macOS 全架构 + dmg/zip
pnpm package:windows -- --type portable        # 只重建 Windows 绿色版
```

## Windows

```bash
pnpm package              # 依次尝试 x64 / x86 / arm64
pnpm package x64          # 只打指定架构
pnpm package x64 arm64    # 打多个指定架构
```

产物每个架构各一套：

- `bili-dl_<版本>_win_x64_setup.exe` / `bili-dl_<版本>_win_x64_portable.zip`
- `bili-dl_<版本>_win_x86_setup.exe` / `bili-dl_<版本>_win_x86_portable.zip`
- `bili-dl_<版本>_win_arm64_setup.exe` / `bili-dl_<版本>_win_arm64_portable.zip`

`setup.exe` 是 NSIS 安装版（默认当前用户安装到 `%LOCALAPPDATA%\bilidler`，无空格，无需管理员权限）；`portable.zip` 是绿色版，解压即用，请放在可写目录。每个架构的包内容一致，都包含 GUI 可执行文件、Rust CLI 可执行文件、`bili-dl.json` 标记文件和英文名 `CLI-USAGE.md`（源码见 `CLI-USAGE.md`）；两者的 WebView2 策略不同。**不需要在本机安装 Node.js**。GUI 直接双击 exe；CLI 在包根目录执行 `bili-dl.exe --help`。GUI 与 CLI 共用包内 `data\`，登录一次两边都可用。

> **绿色版完全离线开箱即用**：绿色版内置 WebView2 固定版本运行时（`webview2\`，GUI 自动读取，不依赖系统常青版、无需联网引导）与 FFmpeg（`ffmpeg.exe`，DASH 合流用；打包时由源码生成裁剪版，x64/x86/arm64 均内置），包体约 300–400 MB/架构。**安装版不带 WebView2，调用系统 WebView2**（Tauri NSIS 默认引导行为：系统已装常青版则直接用，缺失时安装器联网引导安装），但同样内置裁剪版 FFmpeg。两种形态的 CLI 都静态链接 CRT，无需安装 VC++ 2015-2022 Redistributable。首次构建绿色版会下载并缓存 WebView2 固定运行时到 `.deps-cache\`（约 350–420 MB/架构，可复用）；首次打包 FFmpeg 会在 `.deps-cache\ffmpeg-src\` 下载源码并按架构编译，后续复用缓存。

x86 / arm64 构建需要对应的 MSVC 链接工具链。arm64 还需安装 **MSVC v143 - VS 2022 C++ ARM64 构建工具**，因为 TLS 依赖的 `ring` crate 在交叉编译时必须调用 C 编译器。某架构失败时脚本会继续尝试其余架构，并在末尾汇总成功与失败项。

Windows 打包还需本机 **MSYS2**（默认 `C:\msys64`，可用 `MSYS2_HOME` 覆盖）来生成裁剪版 FFmpeg。`scripts/msys2-bootstrap.sh` 会在首次构建时按需安装 `make`、`diffutils`、`mingw-w64-{x86_64,i686}-gcc/binutils`、`mingw-w64-x86_64-llvm/clang` 并前置清华源，无需手动逐包安装。可单独执行 `pnpm build:ffmpeg` 预生成三个架构的 FFmpeg；源码与产物缓存在 `.deps-cache\`。

> 绿色版的 `data\`、`download\` 都写在解压目录；安装版写在 `%LOCALAPPDATA%\bilidler\`（**无空格**，避免命令行/脚本路径加引号的麻烦；开始菜单与卸载项显示名仍是 `Bilibili Downloader`）。安装目录名由自定义 NSIS 模板 `scripts/nsis-installer.nsi` 的 `INSTALL_DIR_NAME` 定义，通过临时配置的 `bundle.windows.nsis.template` 注入；改目录名只需改这一处。用自定义模板是 Tauri 2 不支持 `installDir` 配置字段的替代方案，其余安装行为（当前用户安装、WebView2 引导、卸载器）与官方模板一致。`pnpm package` 每轮使用独立的 `.stage-*` 临时目录，成功后自动清理；设置 `BILI_KEEP_STAGE=1` 可保留用于排查。

### Windows 兼容版（winlegacy）

`package:all` 在 Windows 通用版之后会自动构建 x64 与 x86 两个兼容版绿色包（产物 `bili-dl_<版本>_winlegacy_x64_portable.zip`、`bili-dl_<版本>_winlegacy_x86_portable.zip`）；单独构建用 `pnpm package:winlegacy`（或只打单架构：`pnpm package:winlegacy:x64` / `pnpm package:winlegacy:x86`），跳过用 `pnpm package:all -- --skip-win7`。它依赖已有的同架构 `bili-dl_<版本>_win_<arch>_portable.zip`，因此只在 Windows 本机、且未跳过 Windows 阶段时构建。

Win7 与 Win8/10 的系统 API 差异较大，该包做了四处兼容处理（详见 `scripts/win7-compat/`）：

- **GUI 不透明 + 原生装饰构建**：Win7 上 `transparent:true` + `noRedirectionBitmap:true` 会导致 tao 创建窗口失败，因此用 `win7-compat` feature 临时关闭透明/阴影/无重定向位图、开启 `decorations:true`（标题栏/边框/缩放交给系统），编译后自动恢复通用版配置并使用独立 target 目录，不影响通用版。
- **PE 导入表改写**：`bcryptprimitives!ProcessPrng` 等 Win8+ 才有的导入改向 `bili_compat.dll`，`GetSystemTimePreciseAsFileTime` 降级为 `GetSystemTimeAsFileTime`。`bili_compat.dll` 必须随 exe 同目录分发。
- **WebView2 109 固定运行时**：109.0.1518.78 是最后一个支持 Win7 的版本，按架构替换通用版内置的 158；首次构建会下载并校验 x64/x86 CAB（缓存在 `.deps-cache\webview2-<arch>-109.cab`）。
- **提示逻辑**：Win10+ 用户误用该包时首次启动会提示改用通用版；「前往下载通用版」按钮打开 `UPGRADE_DOWNLOAD_URL`（`apps/desktop/src-tauri/src/main.rs`），正式发布页为 `https://github.com/shanmaomaoymmm/bilibili-download/releases/`。

该包是面向老系统的兼容形态，不是默认发布形态；x86 包用于 32 位 Windows 7，需在真实环境验证。前置依赖为 Visual Studio（含 MSVC x64/x86 工具链与 Windows 10 SDK）、Python 3 与 7-Zip。x86 编译时 `ring` 的 C 代码自动改用 VS 自带 x64 主机 clang，避免 MSVC cl.exe 交叉编译挂起。

Windows 入口 `build.ps1` 同时支持 Windows PowerShell 5.1 与 PowerShell 7（`pwsh`）：

```powershell
# PowerShell 7（推荐，无需 -ExecutionPolicy）
pwsh -File scripts/container/build.ps1
pwsh -File scripts/container/build.ps1 -Arch x64 arm64 -Type deb tgz   # 空格分隔
pwsh -File scripts/container/build.ps1 -Arch x64,arm64 -Type deb,tgz   # 逗号分隔
pwsh -File scripts/container/build.ps1 -BuildJobs 4 -DownloadJobs 16   # 手动指定并发
pwsh -File scripts/container/build.ps1 -BuildJobs auto -DownloadJobs auto  # 自动推导（默认）

# Windows PowerShell 5.1
powershell -ExecutionPolicy Bypass -File scripts/container/build.ps1
powershell -ExecutionPolicy Bypass -File scripts/container/build.ps1 -Arch arm64 -Type tgz
```

## Linux

Linux / WSL 直接运行 `build.sh`：

```bash
bash scripts/container/build.sh                          # 默认当前架构 + 当前系统优先包类型
bash scripts/container/build.sh --arch x64 arm64         # 指定架构，空格/逗号分隔或重复传入
bash scripts/container/build.sh --type deb tgz           # 指定包类型，空格/逗号分隔或重复传入
bash scripts/container/build.sh --arch arm64 --type tgz  # 只打 arm64 便携版
bash scripts/container/build.sh --build-jobs 4 --download-jobs 16  # 手动指定并发
bash scripts/container/build.sh --images-only            # 只构建缺失镜像，不打包
bash scripts/container/build.sh --base-only              # 只构建共享 base 镜像（macOS 打包前置）
bash scripts/container/build.sh --network host           # 临时放行容器网络（默认 none）

# 并发也可通过环境变量设置；未指定时自动推导（等价于 auto）
BILI_BUILD_JOBS=4 BILI_DOWNLOAD_JOBS=16 bash scripts/container/build.sh
```

- `--arch` / `-A` 可选 `x64` / `i386` / `arm64` / `armhf` / `riscv64` / `loongarch64` / `arm64-hw`，`--type` / `-T` 可选 `deb` / `rpm` / `tgz`（便携版 tar.gz）；两者都支持 `all`，默认全打。两边都支持空格分隔、逗号分隔或重复传入：Shell 如 `--arch x64 arm64` / `--arch x64,arm64` / `--arch x64 --arch arm64`，PowerShell 如 `-Arch x64 arm64` / `-Arch x64,arm64` / `-Arch x64 -Arch arm64`（PowerShell 参数由脚本手工解析，不受 `-File` 绑定限制）。loongarch64 的 deb/rpm 均由手工脚本从便携版 tar.gz 构造（rpm 使用 rpmbuild，BuildArch 为 loongarch64），六种架构都产出 deb / rpm / tar.gz；`arm64-hw` 是麒麟专用变体，仅产出 tar.gz（复用 arm64 镜像与工具链，内置 Mesa 25 + shim）。产物文件名用 Debian 架构名：`x64`→`amd64`、`loongarch64`→`loong64`。
- 直接运行即可，不再需要显式设置 `--package-only`（旧参数会被忽略并提示）：工具或镜像缺失时才联网下载，已齐备时全流程可离线完成；无网络会给出明确提示。
- `releases/` 中同名安装包**默认覆盖**，重复打包无需手动删除旧文件；构建前也会清理 tauri bundle 目录里的旧 deb/rpm，避免误取过期产物。
- 旧的 `-Args @('--arch','arm64')` 转发方式仍可用，但现在有等价的 `-Arch` / `-Type` 专用参数。
- 加速参数：`BILI_BUILD_JOBS`（同时构建的架构镜像数）和 `BILI_DOWNLOAD_JOBS`（单个镜像内并发下载线程数）；两边都支持正整数或 `auto`，优先级为命令行 > 环境变量 > 自动推导。未指定时自动推导：构建并发取 CPU 核数的一半（上限 4，并按约 4 GB/并发受内存限制，最少 1），下载线程取 CPU 核数 ×2（限制在 4～8，避免镜像站限流）。PowerShell 对应 `-BuildJobs` / `-B` 与 `-DownloadJobs` / `-D`，`build.sh` 对应 `--build-jobs` / `-B` 与 `--download-jobs` / `-D`。loongarch64 的 .deb 下载按 Size/SHA256 校验，单次构建内的重试/补漏会命中缓存；其中运行时依赖包会保留到镜像 `/opt/loong64-runtime-debs/`（约 460 MB），供 tar.gz 自包含收集使用，不是可以删掉的旧包。
- 镜像源多候选自动探测（`scripts/container/lib/mirrors.sh`，USTC 已因整机 IP 403 降至末位兜底）：apt / loong64 索引 / `.deb` 候选顺序为清华 → 阿里云 → 北外 → 华为 → USTC；crates 候选为清华 → rsproxy → 阿里云 → 华为 → USTC；rustup 为 rsproxy → 官方源 → USTC。各类均可用 `BILI_APT_MIRROR` / `BILI_CARGO_REGISTRY` / `BILI_RUSTUP_SET` 覆盖首选源，探测到的第一个可达源才实际使用。镜像齐全时不会联网。
- 容器脚本按用途整理在 `scripts/container/{linux,macos,lib}/`；根目录的 `build.sh` / `build.ps1` 保留为兼容转发，旧命令路径仍有效。

产出 6 个架构（`x64` / `i386` / `arm64` / `armhf` / `riscv64` / `loongarch64`，产物名分别为 `amd64` / `i386` / `arm64` / `armhf` / `riscv64` / `loong64`），每个包包含 GUI、Rust CLI 与 Web 前端，目标机无需 Node.js；另有麒麟专用 `arm64-hw` 便携包。方案通过容器隔离各架构的 GUI dev 依赖，打包时断网、不依赖 Docker Hub，镜像由脚本在本地按需自构建（不分发）。

`deb` / `rpm` 的资源目录统一安装到 `/usr/lib/bilidler`（无空格），但包名仍保持 `bilibili-downloader` 不变：Tauri 用同一个 `productName` 推导目录名与包名，因此打包后由 `scripts/container/linux/rename-package-libdir.sh` 只改包内目录并重算校验信息，不触碰包元数据。GUI 同时兼容升级前的 `/usr/lib/Bilibili Downloader` 目录。`deb` / `rpm` 仍依赖系统包提供 GTK/WebKit/GStreamer/FFmpeg 运行库。

**tar.gz 是自包含绿色版**：顶层目录固定为 `bilidler`（无版本号，便于覆盖升级），真实 ELF 为 `bili-desktop.bin` / `bili-dl.bin`，对外入口是同名的 `bili-desktop` / `bili-dl` 脚本，自动走包内动态加载器并按需包装 WebKit helper（兼容银河麒麟等老系统）；包内内置目标架构的 GTK/WebKitGTK/GStreamer 运行库与数据（GSettings schema、图标、主题、MIME、字体、CA 证书）、WebKit 子进程与 injected bundle，以及裁剪版 FFmpeg，解压即用，无需安装 GTK/WebKit/GStreamer/FFmpeg/Node.js。入口脚本只用包内加载器，与宿主 glibc 版本无关；普通老系统（glibc < 2.34）直接 `./bili-desktop` 即可。**麒麟 Kirin 机器**（如 Kirin 9006C / 银河麒麟 V10 SP1 2503）请用 `arm64-hw` 包：它额外内置 Debian Mesa 25（`lib/dri/`）与 `libmesa17.so` 兼容 shim，入口自动 `LD_PRELOAD` 并强制软件渲染，解决系统 Mesa 依赖私有符号 `mesa_memcpy@GLIBC_2.17` 的启动崩溃；最小内核 ≥ 4.x、可用 X11/Wayland 会话，GPU 驱动/D-Bus/字体体验取决于宿主。

完整设计、镜像分层、依赖来源与排障见 [LINUX-PACKAGE.md](./LINUX-PACKAGE.md)。

## macOS（纯 Linux 容器交叉打包）

```bash
# Linux / WSL：容器内交叉编译 + 自签 + dmg/zip，默认三架构
bash scripts/container/macos/build.sh
bash scripts/container/macos/build.sh --arch arm64 --version 0.1.0
bash scripts/container/macos/build.sh --dry-run
```

Windows 入口：

```powershell
pwsh -File scripts/container/macos/build.ps1 -Args @('--arch','arm64','x64')
```

产出 `bili-dl_<版本>_macos_{arm64,x64,universal}_setup.dmg` 与 `bili-dl_<版本>_macos_{arm64,x64,universal}_portable.zip`（dmg 不可用时降级为 portable zip），命名规则与 Win/Linux 同步；dmg/zip 内应用目录统一为 `bilidler.app`（Finder 显示名仍是 `Bilibili Downloader`）；另有 `SHA256SUMS`、`BUILD_REPORT.md` 与安装说明。ad-hoc 签名，无需 Apple ID，首次打开右键「打开」→「仍要打开」。macOS 数据写在 `~/Library/Application Support/com.bilidler.qisato`，不写进已签名的 bundle。方案、约束与验收清单见 [MACOS-PACKAGE.md](./MACOS-PACKAGE.md)。
