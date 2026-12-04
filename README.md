# bilibili-download

可移植的 B 站下载工具：业务解析、下载与音视频合成全部由 Rust 实现，提供命令行、Tauri + Vue 图形界面（Windows 11 Fluent / Mica）与局域网 Web 远程界面。

## 快速开始

```bash
# 1. 安装依赖并编译 Rust CLI
pnpm install
pnpm build:cli:rust     # 产物：target/release/bili-dl(.exe)

# 2. 下载
target/release/bili-dl video BV17AKg6CEYH
target/release/bili-dl user https://space.bilibili.com/23441875
target/release/bili-dl season "https://space.bilibili.com/96575424/lists/1701588?type=season"
target/release/bili-dl series "https://space.bilibili.com/96575424/lists/1591574?type=series"

# 3. 登录（可选，解锁更高清晰度与大会员内容）
target/release/bili-dl login
```

首次运行未登录时会显示二维码，可选择扫码登录或游客模式。游客模式最高约 480P，充电/大会员视频不可下载。

## 图形界面

```bash
# 开发模式（Vite + Tauri；启动前会自动跑 cargo build -p bili-cli）
pnpm dev:gui
# 等价于
pnpm --filter @bili/desktop tauri dev

# 仅预览前端（不启动 Tauri，也不会重编 CLI）
pnpm --filter @bili/desktop dev
```

桌面端与 CLI 共用 `data/config.json` 和 `data/state.json`，支持：

- Windows 11 原生 Mica 云母材质、自定义标题栏、浅色/深色主题切换
- 交互控件使用微软官方 Fluent UI Web Components（按钮、复选框、开关、下拉、选项卡等），图标使用官方 Fluent UI System Icons（`@fluentui/svg-icons`），左侧导航用 Fluent Emoji Color 风格（`fluentui-emoji`），主题随明暗切换同步（实现细节与文档避坑见 `docs/GUI-DESIGN.md` 第 8 节）
- 视频 / UP 主 / 合集三种任务类型，均走「解析 → 选择 → 下载」；清晰度档位与 AVC→HEVC→AV1 编码优先级（可拖拽排序）
- 解析后按列表勾选视频，多 P 视频支持分 P 多选（对应 CLI 的 `-p "1(1,2),3(2)"` 语法）
- 左上角显示当前登录用户头像/昵称，点击可跳转 B 站主页；未登录点击弹出扫码登录窗口（与 CLI 共用登录流程）
- 三类记录统一的历史面板与独立下载队列，存于 `data/app.sqlite`（与 CLI 侧分离）
- 实时下载日志与进度、队列管理、设置面板
- 通过 Tauri 命令调用同一套 CLI（NDJSON 事件流），可随时取消任务
- 设置页可设置远程用户名/密码并开启 Web 远程（未设置账户时禁止勾选）；手机与桌面共用同一份队列和配置

## Web 远程

```bash
target/release/bili-dl -s
target/release/bili-dl -s --port 2636
```

服务监听 `0.0.0.0`，同一局域网访问 `http://<主机IP>:2636`。CLI 启动无需预先设置账户：首次浏览器打开时在页面内设置用户名与密码，之后登录使用；桌面端需先设置账户才能勾选开启远程。清空远程用户名并保存会弹框确认，随后删除 Web 登录用户与全部通行密钥，恢复首次设置状态（`bili-dl web-remote reset` 等价）。Web 端复用桌面端界面，但下载目录改为文本输入、外观主题与主题色保存在当前浏览器 localStorage、任务队列改为浏览器播放并隐藏「打开文件夹」，并已适配手机窄屏。

详见 `docs/GUI-DESIGN.md` 与 `docs/CLI-USAGE.md`。

## 发布包

### 新电脑无人值守全量打包

从 GitHub 克隆后，只需先安装 Node.js ≥ 20 + pnpm、Rust、MSYS2（Windows）、WSL2（Linux/macOS 打包用）与 DevEco Studio（鸿蒙打包用），然后：

```bash
pnpm install --frozen-lockfile
pnpm package:all                         # Windows + Linux + macOS + HarmonyOS
pnpm package:all -- --skip-macos         # 跳过 macOS
pnpm package:all -- --reset-wsl          # 删除旧专用 WSL，重建镜像后全量打包
pnpm package:all -- --harmony-mode=debug # 鸿蒙打 debug 包
```

`package:all` 只做串联与前置检查，各平台脚本仍可单独运行。它会自动创建/复用专用 WSL 与 Docker 镜像，自动构建桌面前端，按需补齐 MSYS2 包和 Rust target；`--reset-wsl` 会清除旧 WSL 与镜像，用于验证全新环境下可复现打包。

```bash
pnpm package              # 依次尝试 x64 / x86 / arm64
pnpm package x64          # 只打指定架构
pnpm package x64 arm64    # 打多个指定架构
```

产物输出到 `releases/`，每个架构各一套：

- `bili-dl_<版本>_win_x64_setup.exe` / `bili-dl_<版本>_win_x64_portable.zip`
- `bili-dl_<版本>_win_x86_setup.exe` / `bili-dl_<版本>_win_x86_portable.zip`
- `bili-dl_<版本>_win_arm64_setup.exe` / `bili-dl_<版本>_win_arm64_portable.zip`

`setup.exe` 是 NSIS 安装版（默认当前用户安装到 `%LOCALAPPDATA%`，无需管理员权限）；`portable.zip` 是绿色版，解压即用，请放在可写目录。每个架构的包内容一致，都包含 GUI 可执行文件、Rust CLI 可执行文件、`bili-dl.json` 和英文名 `CLI-USAGE.md`（源码见 `docs/CLI-USAGE.md`）；两者的 WebView2 策略不同，详见下方说明。**不需要在本机安装 Node.js**。GUI 直接双击 exe；CLI 在包根目录执行 `bili-dl.exe --help`。GUI 与 CLI 共用包内 `data\`，登录一次两边都可用。

> **绿色版完全离线开箱即用**：绿色版内置 WebView2 固定版本运行时（`webview2\`，GUI 自动读取，不依赖系统常青版、无需联网引导）与 FFmpeg（`ffmpeg.exe`，DASH 合流用；打包时由源码生成裁剪版，x64/x86/arm64 均内置），包体约 300–400 MB/架构。**安装版不带 WebView2，调用系统 WebView2**（Tauri NSIS 默认引导行为：系统已装常青版则直接用，缺失时安装器联网引导安装），但同样内置裁剪版 FFmpeg。两种形态的 CLI 都静态链接 CRT，无需安装 VC++ 2015-2022 Redistributable。首次构建绿色版会下载并缓存 WebView2 固定运行时到 `.deps-cache\`（约 350–420 MB/架构，可复用）；首次打包 FFmpeg 会在 `.deps-cache\ffmpeg-src\` 下载源码并按架构编译，后续复用缓存。

x86 / arm64 构建需要对应的 MSVC 链接工具链。arm64 还需安装 **MSVC v143 - VS 2022 C++ ARM64 构建工具**，因为 TLS 依赖的 `ring` crate 在交叉编译时必须调用 C 编译器。某架构失败时脚本会继续尝试其余架构，并在末尾汇总成功与失败项。

Windows 打包还需本机 **MSYS2**（默认 `C:\msys64`，可用 `MSYS2_HOME` 覆盖）来生成裁剪版 FFmpeg。`scripts/msys2-bootstrap.sh` 会在首次构建时按需安装 `make`、`diffutils`、`mingw-w64-{x86_64,i686}-gcc/binutils`、`mingw-w64-x86_64-llvm/clang` 并前置清华源，无需手动逐包安装。可单独执行 `pnpm build:ffmpeg` 预生成三个架构的 FFmpeg；源码与产物缓存在 `.deps-cache\`。

> 绿色版的 `data\`、`download\` 都写在解压目录；安装版写在 `%LOCALAPPDATA%\Bilibili Downloader\`。`pnpm package` 每轮使用独立的 `.stage-*` 临时目录，成功后自动清理；设置 `BILI_KEEP_STAGE=1` 可保留用于排查。

### Linux 多架构包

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

统一参数约定：

- `pnpm package` 打**当前平台 + 当前架构**；`pnpm package:windows` 只打 Windows。
- `--arch` 默认当前架构，`all` 为全部架构（Windows: x64/x86/arm64；Linux: x64/i386/arm64/armhf/riscv64/loongarch64；macOS: x64/arm64/universal）。
- `--type` 默认当前系统最优先的包类型（Debian→deb，RHEL 系→rpm，Windows→setup，macOS→dmg），`all` 为全部类型；也接受 `installer` / `portable` 通用别名。
- Linux / macOS **只打本机架构时不使用 Docker**，直接调用宿主工具链；跨架构或 `all` 才走容器。
- `pnpm package:linux` / `pnpm package:macos` 会自动识别运行环境：Windows 上走 WSL，Linux 上直接执行 `build.sh`；`--mode=wsl|direct` 可覆盖，`--dry-run` 只看命令。Linux 下直接用原生交叉打包脚本仍是 `pnpm package:linux:native`。

```bash
pnpm package -- --arch all --type all          # 当前平台全部架构 + 全部包类型
pnpm package:macos -- --arch all --type all    # macOS 全架构 + dmg/zip
pnpm package:windows -- --type portable        # 只重建 Windows 绿色版
```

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

- `--arch` / `-A` 可选 `x64` / `i386` / `arm64` / `armhf` / `riscv64` / `loongarch64`，`--type` / `-T` 可选 `deb` / `rpm` / `tgz`（便携版 tar.gz）；两者都支持 `all`，默认全打。两边都支持空格分隔、逗号分隔或重复传入：Shell 如 `--arch x64 arm64` / `--arch x64,arm64` / `--arch x64 --arch arm64`，PowerShell 如 `-Arch x64 arm64` / `-Arch x64,arm64` / `-Arch x64 -Arch arm64`（PowerShell 参数由脚本手工解析，不受 `-File` 绑定限制）。loongarch64 的 deb/rpm 均由手工脚本从便携版 tar.gz 构造（rpm 使用 rpmbuild，BuildArch 为 loongarch64），六种架构现在都产出 deb / rpm / tar.gz。
- 直接运行即可，不再需要显式设置 `--package-only`（旧参数会被忽略并提示）：工具或镜像缺失时才联网下载，已齐备时全流程可离线完成；无网络会给出明确提示。
- `releases/` 中同名安装包**默认覆盖**，重复打包无需手动删除旧文件；构建前也会清理 tauri bundle 目录里的旧 deb/rpm，避免误取过期产物。
- 旧的 `-Args @('--arch','arm64')` 转发方式仍可用，但现在有等价的 `-Arch` / `-Type` 专用参数。
- 加速参数：`BILI_BUILD_JOBS`（同时构建的架构镜像数）和 `BILI_DOWNLOAD_JOBS`（单个镜像内并发下载线程数）；两边都支持正整数或 `auto`，优先级为命令行 > 环境变量 > 自动推导。未指定时自动推导：构建并发取 CPU 核数的一半（上限 4，并按约 4 GB/并发受内存限制，最少 1），下载线程取 CPU 核数 ×2（限制在 4～8，避免镜像站限流）。PowerShell 对应 `-BuildJobs` / `-B` 与 `-DownloadJobs` / `-D`，`build.sh` 对应 `--build-jobs` / `-B` 与 `--download-jobs` / `-D`。loongarch64 的 .deb 下载按 Size/SHA256 校验，单次构建内的重试/补漏会命中缓存；其中运行时依赖包会保留到镜像 `/opt/loong64-runtime-debs/`（约 460 MB），供 tar.gz 自包含收集使用，不是可以删掉的旧包。
- 镜像源多候选自动探测（`scripts/container/lib/mirrors.sh`，USTC 已因整机 IP 403 降至末位兜底）：apt / loong64 索引 / `.deb` 候选顺序为清华 → 阿里云 → 北外 → 华为 → USTC；crates 候选为清华 → rsproxy → 阿里云 → 华为 → USTC；rustup 为 rsproxy → 官方源 → USTC。各类均可用 `BILI_APT_MIRROR` / `BILI_CARGO_REGISTRY` / `BILI_RUSTUP_SET` 覆盖首选源，探测到的第一个可达源才实际使用。镜像齐全时不会联网。
- 容器脚本按用途整理在 `scripts/container/{linux,macos,lib}/`；根目录的 `build.sh` / `build.ps1` 保留为兼容转发，旧命令路径仍有效。

产出 6 个架构：`x64` / `i386` / `arm64` / `armhf` / `riscv64` / `loongarch64`，每个包包含 GUI、Rust CLI 与 Web 前端，目标机无需 Node.js。方案通过容器隔离各架构的 GUI dev 依赖，打包时断网、不依赖 Docker Hub，镜像由脚本在本地按需自构建（不分发）。

**tar.gz 是自包含绿色版**：包内内置目标架构的 GTK/WebKitGTK/GStreamer 运行库与数据（GSettings schema、图标、主题、MIME、字体、CA 证书）以及裁剪版 FFmpeg，解压即用，无需安装 GTK/WebKit/GStreamer/FFmpeg/Node.js；`deb` / `rpm` 仍依赖系统包提供这些运行库。最小系统前提：内核 ≥ 4.x（loongarch64 ≥ 6.1）、glibc ≥ 2.41（loongarch64 ≥ 2.43，Debian 13+/Ubuntu 25.04+）、可用 X11/Wayland 会话；GPU 驱动、D-Bus 与字体体验取决于宿主。

完整设计、镜像分层、依赖来源与排障见 [`docs/LINUX-PACKAGE.md`](docs/LINUX-PACKAGE.md)。

### macOS 分发包（纯 Linux 容器交叉打包）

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

产出 `bili-dl_<版本>_macos_{arm64,x64,universal}_setup.dmg` 与 `bili-dl_<版本>_macos_{arm64,x64,universal}_portable.zip`（dmg 不可用时降级为 portable zip），命名规则与 Win/Linux 同步；另有 `SHA256SUMS`、`BUILD_REPORT.md` 与安装说明。ad-hoc 签名，无需 Apple ID，首次打开右键「打开」→「仍要打开」。macOS 数据写在 `~/Library/Application Support/com.bilidler.qisato`，不写进已签名的 bundle。方案、约束与验收清单见 [`docs/MACOS-PACKAGE.md`](docs/MACOS-PACKAGE.md)。

## 依赖

- Node.js ≥ 20、pnpm ≥ 10（仓库锁定 `packageManager: pnpm@12.23.0`）——**仅源码构建/开发需要**，发布包不需要
- Rust 工具链（编译 CLI 与桌面桥接）
- FFmpeg（合成音视频；发布包已内置裁剪版 `ffmpeg.exe`，源码开发时可用 `config ffmpegPath <路径>` 指定，否则自动探测 PATH 与 WinGet 安装位置）
- 图形界面额外需要 **Webview2 Runtime**：Windows 11 通常已内置；若缺失会从应用内报错，需先安装 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)

> `pnpm-workspace.yaml` 已通过 `allowBuilds` 放行 esbuild 的构建脚本。全新环境直接 `pnpm install` 即可，无需手动执行 `pnpm approve-builds`；若报 `ERR_PNPM_IGNORED_BUILDS`，说明本地 pnpm 版本过旧，请升级到与 `packageManager` 一致的版本。

## 选项

| 选项 | 说明 |
|---|---|
| `-d, --dir <path>` | 下载目录，默认 `./download` |
| `--concurrency <n>` | 并发数，默认取配置文件（初始 2）；必须是正整数 |
| `-dc, --codec <codec...>` | 视频编码优先级：`avc`（默认）/ `hevc` / `av1`，可跟多个按顺序回退，如 `-dc av1 hevc` |
| `-q, --quality <level>` | 清晰度档位：`360` / `480` / `720` / `1080` / `1080+` / `4k`；不填 = 实际最高规格 |
| `-p, --pages <spec>` | 选择下载项（见下方语法），不加默认全下 |
| `--all-pages` | 兼容旧用法；现在不加 `-p` 也默认全下 |
| `--dry-run` | 只解析不下载 |
| `-f, --force` | 强制重新下载并覆盖已存在文件（旧版 360P 文件用它重下） |
| `--guest` | 跳过登录提示 |
| `--json` | NDJSON 输出（供 GUI 消费） |
| `--max-pages <n>` | 用户空间最多翻页数 |

## 清晰度（-q）

| 写法 | 目标档位 | 说明 |
|---|---|---|
| 不填 / `0` / `auto` | 实际最高规格 | 取该视频可下载的最高档（含 4K / 8K 等，若片源支持） |
| `360` / `480` | 360P / 480P | |
| `720` | 720P | 若有 720P60 则自动取 60 帧 |
| `1080` | 1080P | 若有 1080P60 则自动取 60 帧 |
| `1080+` | 1080P 高码率 / 60 帧 | |
| `4k` | 4K | 含 HDR / 杜比视界变体 |

- 帧率**不用指定**：同一档位自动取最高帧率（如 720P60 优先于 720P30）。
- 所选档位无片源时**自动升一级**：例如 `480` 缺失则下到 `720`；一直升到该视频的最高档。
- 旧的数字写法（`16/32/64/80/112/120` 等）仍兼容，会映射到对应档位。
- 编码默认 AVC（H.264），可用 `-dc` 明确指定；取舍见下方与 `docs/CDP-CODEC-REPORT.md`。

```bash
node packages/cli/dist/index.js video BV号 -q 1080
node packages/cli/dist/index.js config quality 720
```

## 编码（-dc）

| 值 | 编码 | 说明 |
|---|---|---|
| `avc`（默认） | H.264 | 兼容性最好，所有抽样片源都有 |
| `hevc` | H.265 | 体积通常比 AVC 小 30~50% |
| `av1` | AV1 | 高分辨率省码率最明显；仅部分片源提供，需播放器/系统支持解码 |

- 请求统一使用 `fnval=4048`，否则接口不会下发 AV1 流；对没有 AV1 的普通视频，结果与原来的 `fnval=16` 一致。
- 与 `-q` 独立：`-q` 决定档位，`-dc` 决定该档位下的编码，同档仍自动取最高帧率。
- `-dc` 可以跟多个值，按**从左到右**的优先级选流；`AVC` 始终作为最后兜底自动追加，不用写出来。例：`-dc av1 hevc` = 先试 AV1，没有则 HEVC，再没有才 AVC。
- 每一档都按这个顺序尝试；整档都没有指定编码时也不会偷偷降档，日志会给出回退提示。
- 文件名不含编码，同一视频换编码重下需加 `-f`，或用 `-d` 分目录保留不同版本。
- `-c` 已废弃：传 `-c av1` 会直接报错并提示改用 `-dc`；并发只能用 `--concurrency`。

```bash
node packages/cli/dist/index.js video BV号 -dc av1 hevc -q 4k
node packages/cli/dist/index.js config codec hevc avc
```

## 下载缓存与写入缓冲

两个概念分开：

1. **写入缓冲（双缓冲）**：Rust 下载器边下载边落盘，每片用两块 1MB 缓冲区轮流「一块写磁盘、一块继续收数据」，内存占用恒定，不再把整片流读进内存后才写文件。
2. **下载缓存**：以 CDN 流路径（去掉每次请求都变化的鉴权查询参数）为 key，把已下载的流保存在**进程内存**中（LRU 淘汰）；同一进程内再次请求相同流时直接写盘，不再走网络。它只用于复用，不是写盘缓冲区，不落盘，退出进程即释放。

| 配置项 | 默认值 | 说明 |
|---|---|---|
| `downloadCacheMB` | `256` | 缓存上限（MB）；`0` 表示关闭 |

运行时上限 = `min(配置值, 系统物理内存 × 20%)`。配置过大时日志会告警并自动锁定在 20%，不会写回配置文件。单个流大于上限时不缓存。

图形界面的「内存下载缓存」输入框以系统内存 20% 为可填最大值，超限会提示「数值无效」且不写盘；设置项修改后自动保存，无需点保存按钮。

```bash
node packages/cli/dist/index.js config downloadCacheMB 512
node packages/cli/dist/index.js config downloadCacheMB 0   # 关闭
```

## 选择下载项（-p）

`-p` 语法（序号从 1 开始）：

| 写法 | 含义 |
|---|---|
| `4` | 单个 |
| `4,5,6` | 列表 |
| `4-6` | 连续范围 |
| `4(2)` | 第 4 项的第 2 分 P |
| `4(1,3-5)` | 第 4 项的第 1、3、4、5 分 P |
| `4,5(2)` | 第 4 项全部分 P + 第 5 项的第 2 分 P |
| `4-6(2)` | 第 4~6 项各自第 2 分 P |

语义随命令变化：

- `season` / `series` / `user`：序号是**视频在列表中的位置**，括号是该视频的分 P。例：下载合集第 4、5、6 个视频 `-p 4-6`；下载第 4 个视频全部分 P + 第 5 个视频的第 2 P `-p 4,5(2)`。season 与 series 的 ID 会重合，必须按对应命令/选项卡选择，不能混用。
- `video`（单 BV）：序号是**分 P 号**。例：下载第 4、5、6 P `-p 4-6`。
- 不加 `-p`：默认全下（合集下全部视频、多 P 视频下全部分 P）。

```bash
node packages/cli/dist/index.js season <合集链接> -p 4-6
node packages/cli/dist/index.js season <合集链接> -p '4,5(2)'
node packages/cli/dist/index.js video BV1VV4y1U7Kn -p 4-6
node packages/cli/dist/index.js series <系列链接> -p 4-6 --dry-run   # 先看选中的是哪些
```

不存在的分 P 会被自动忽略并提示；`-p` 指定的序号超出集合范围时，只下载范围内存在的视频。

## 下载目录结构

成品按来源自动分目录：

| 来源 | 目录 | 说明 |
|---|---|---|
| 单 P 视频 | `下载根/` | 直接放根目录，文件名**不带** `_1` |
| 多 P 视频 | `下载根/{title}_{bvid}_{owner}/` | 每个分 P 一个文件，文件名含分 P 标题与 `_1`/`_2` 等页码 |
| 合集 / 系列 / 用户 | `下载根/{名称}_{id}/` | 该来源下全部视频放此目录 |

三种命名模板均可在配置中修改。渲染后会自动清洗文件名/目录名：去掉 Windows 非法字符与控制字符、剥离 HTML 标签、处理 `CON`/`NUL`/`COM1` 等保留设备名，并限制单段长度。

| 配置项 | 默认值 | 可用变量 |
|---|---|---|
| `namingTemplate`（文件名） | `{title}_{bvid}_{owner}_{page}.mp4` | title / bvid / aid / owner / ownerMid / page / part / quality / cid |
| `multiPageDirTemplate`（多 P 目录） | `{title}_{bvid}_{owner}` | title / bvid / aid / owner / ownerMid |
| `collectionDirTemplate`（集合目录） | `{name}_{id}` | name / id / kind |

```bash
node packages/cli/dist/index.js config
node packages/cli/dist/index.js config namingTemplate '{title}_{bvid}.mp4'
node packages/cli/dist/index.js config collectionDirTemplate '{kind}_{id}_{name}'
node packages/cli/dist/index.js config multiPageDirTemplate '{bvid}_{title}'
node packages/cli/dist/index.js config concurrency 4
```

并发数的默认值从配置文件读取（初始 2），命令行不传 `--concurrency` 时就按配置文件执行。

## 中断清理

合成前先写 `目标.part.mp4`，成功后才原子替换成正式文件名，不会留下半截的 `.mp4`。按 Ctrl+C 时会同步清理正在下载的工作目录与 `.part` 文件；即使进程被强制结束，下次启动也会清空项目临时目录中的残留分片。

## 项目结构

```
packages/core/     TypeScript 业务逻辑（resolver / bili / auth / scheduler / engine）
packages/cli/      commander 命令行入口 + 终端 Reporter
packages/native/   napi-rs 绑定（Rust → Node）
crates/bili-core/  Rust 下载引擎（分片下载 / 校验 / FFmpeg 合成）
apps/desktop/      Tauri + Vue 图形界面（已实现，见 docs/GUI-DESIGN.md）
docs/DESIGN.md     CLI / core 设计文档与踩坑记录
docs/GUI-DESIGN.md 桌面端架构、登录、SQLite、三类解析与样式体系
docs/LINUX-PACKAGE.md Linux 多架构容器化打包（镜像分层、离线构建、loongarch64）
data/              运行时配置、Cookie、状态、临时文件（不提交）
download/          默认成品目录（不提交）
tests/             测试用例（不提交）
```

## 许可证

本项目采用 [Mozilla Public License 2.0（MPL-2.0）](LICENSE)。MPL-2.0 是文件级弱 copyleft：修改本项目的源文件需以 MPL-2.0 开源这些文件，但可与其他许可证代码组合使用，无需开源整个衍生作品。

项目分发的部分平台随包内置了第三方组件（FFmpeg 及其依赖），它们使用各自的许可证，不属于 MPL-2.0。完整清单与许可证全文见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)；应用内也可在「设置 → 开源许可」查看。

## 说明

- DASH 流按清晰度**降序**返回，选流必须按清晰度代码 `id` 匹配，取数组末尾会拿到最低的 360P；同档优先 H.264，音频优先 AAC 最高码率（30280）。修复前已下载的低画质文件需加 `-f` 重新下载。
- 访问 B 站直连，不使用代理
- 所有状态在项目目录内，不写系统环境
- 测试用例与运行时数据均不提交到仓库
