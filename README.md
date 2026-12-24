# bilibili-download

![GitHub](https://img.shields.io/github/license/shanmaomaoymmm/bilibili-download)
![GitHub release (latest by date including pre-releases)](https://img.shields.io/github/v/release/shanmaomaoymmm/bilibili-download?include_prereleases)
![GitHub issues](https://img.shields.io/github/issues/shanmaomaoymmm/bilibili-download)
![GitHub repo size](https://img.shields.io/github/repo-size/shanmaomaoymmm/bilibili-download)
![GitHub Repo stars](https://img.shields.io/github/stars/shanmaomaoymmm/bilibili-download?style=social)

多功能哔哩哔哩下载器，面向哔哩哔哩视频、合集与装扮收藏集提供批量解析与下载能力。  
A versatile Bilibili downloader with batch parsing and downloading for videos, collections, and costume sets.

<img src="apps/desktop/src/assets/app-icon.png" width="120" alt="应用 Logo | App Logo" />

支持通过视频链接、BV 号或 UP 主主页定位内容，覆盖单视频与多 P、投稿、合集、系列及装扮收藏集；可按列表选择目标、指定清晰度与编码，登录后可解锁高清与大会员内容，并通过分片并发、断点续传和 DASH 音视频合成生成 MP4。  
Locate content by video link, BV ID, or creator profile, covering single and multi-part videos, uploads, seasons, series, and costume sets. Pick targets from a list, set resolution and codec priorities, unlock HD and premium content after login, and produce MP4 files through concurrent segmented downloads, resume support, and DASH audio-video merging.

核心解析、下载与合成由同一套 Rust 实现，提供命令行工具、Tauri + Vue 桌面界面（Windows 11 Fluent / Mica）、局域网 Web 远程界面与 HarmonyOS 原生应用；GUI 支持七种界面语言及系统语言自动识别，CLI 提供中英双语输出。  
Parsing, downloading, and merging all run on one Rust core, exposed as a CLI, a Tauri + Vue desktop app (Fluent / Mica), a LAN Web remote interface, and a native HarmonyOS app. The GUI supports seven languages with system-language auto-detection, and the CLI provides Chinese and English output.

<p>
  <img src="docs/gui-screenshot.png" alt="图形界面截图：视频下载页 | GUI screenshot: video download page" width="760" />
  <br />
</p>

<img src="docs/qisatoLogo.svg" width="100" alt="品牌 Logo | Brand Logo" />

## 目录 | Table of Contents

- [bilibili-download](#bilibili-download)
  - [目录 | Table of Contents](#目录--table-of-contents)
  - [功能 | Features](#功能--features)
  - [快速开始 | Quick Start](#快速开始--quick-start)
    - [1. 编译 CLI | Build the CLI](#1-编译-cli--build-the-cli)
    - [2. 下载 | Download](#2-下载--download)
    - [3. 登录（可选） | Login (Optional)](#3-登录可选--login-optional)
  - [图形界面 | GUI](#图形界面--gui)
    - [开发模式 | Development Mode](#开发模式--development-mode)
    - [仅预览前端 | Frontend Preview Only](#仅预览前端--frontend-preview-only)
  - [语言 | Languages](#语言--languages)
  - [Web 远程 | Web Remote](#web-远程--web-remote)
  - [HarmonyOS](#harmonyos)
  - [发布包 | Release Packages](#发布包--release-packages)
  - [依赖 | Dependencies](#依赖--dependencies)
  - [项目结构 | Project Structure](#项目结构--project-structure)
  - [文档 | Documentation](#文档--documentation)
  - [许可证 | License](#许可证--license)
  - [说明 | Notes](#说明--notes)

## 功能 | Features

| 能力 \| Capability       | 说明 \| Description                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 下载目标 \| Targets      | 单视频（BV 号 / 链接 / b23.tv 短链）、UP 主投稿、合集（season）、视频列表（series）、装扮收藏集（卡面图与动画，无需登录） \| Single videos (BV ID / link / b23.tv short link), creator uploads, seasons, series, and costume sets (card art and animations, no login required) |
| 选择与控制 \| Selection  | 解析后按列表勾选视频；多 P 视频支持分 P 多选（`-p "1(1,2),3(2)"`）；360P～8K 清晰度与 AVC / HEVC / AV1 编码优先级可调 \| Tick videos from the parsed list; multi-part videos support selecting individual parts; adjustable resolution and AVC / HEVC / AV1 codec priority |
| 下载可靠性 \| Reliability | 分片并发、断点续传、Content-Range 强校验、进程内 LRU 缓存；FFmpeg 将 DASH 音视频原子合成为 MP4 \| Concurrent segmented downloads, resumable transfers, strict Content-Range validation, in-process LRU cache; FFmpeg atomically merges DASH audio and video into MP4 |
| 登录 \| Login            | 扫码登录解锁高清与大会员内容；游客模式最高约 480P \| QR-code login unlocks HD and premium content; guest mode offers limited resolution |
| 图形界面 \| GUI          | Windows 11 Mica 云母材质、自定义标题栏、明暗与主题色、Fluent 控件与图标；显示当前登录用户头像与昵称（点击跳转个人主页） \| Mica material, custom title bar, light/dark themes and accent colors, Fluent controls and icons; shows the signed-in user's avatar and nickname (click to open the profile) |
| 队列与历史 \| Queue      | 三类记录统一历史面板与独立下载队列，存于 `data/app.sqlite`；实时进度与日志，任务可随时取消 \| Three record types share one history panel alongside a separate download queue, stored in `data/app.sqlite`; live progress and logs, tasks can be cancelled anytime |
| Web 远程 \| Web remote   | 局域网手机或另一台电脑复用桌面界面；支持用户名密码与 WebAuthn 通行密钥免密登录 \| Reuse the desktop UI on a phone or another computer over LAN; supports username/password and passwordless WebAuthn passkeys |
| 多语言 \| Languages      | GUI 7 语言 + 自动跟随系统；CLI 中英双语，详见下方「语言」 \| GUI languages plus system auto-detection; bilingual CLI, see Languages below |

## 快速开始 | Quick Start

### 1. 编译 CLI | Build the CLI

```bash
pnpm install
pnpm build:cli:rust     # 产物：target/release/bili-dl(.exe) | Output: target/release/bili-dl(.exe)
```

### 2. 下载 | Download

```bash
target/release/bili-dl video BV17AKg6CEYH
target/release/bili-dl user https://space.bilibili.com/23441875
target/release/bili-dl season "https://space.bilibili.com/96575424/lists/1701588?type=season"
target/release/bili-dl series "https://space.bilibili.com/96575424/lists/1591574?type=series"
```

### 3. 登录（可选） | Login (Optional)

```bash
target/release/bili-dl login
```

首次运行未登录时会显示二维码，可选择扫码登录或游客模式。CLI 命令、参数、清晰度、编码、分 P 语法与命名模板详见 [`docs/CLI-USAGE.md`](docs/CLI-USAGE.md) 与 [`docs/DESIGN.md`](docs/DESIGN.md)。  
On first run without a login, a QR code is shown; you can scan it to sign in or continue as a guest. See [`docs/CLI-USAGE.md`](docs/CLI-USAGE.md) and [`docs/DESIGN.md`](docs/DESIGN.md) for CLI commands, options, resolution, codecs, multi-part syntax, and naming templates.

## 图形界面 | GUI

### 开发模式 | Development Mode

Vite + Tauri；启动前会自动运行 `cargo build -p bili-cli`。  
Vite + Tauri; `cargo build -p bili-cli` runs automatically before startup.

```bash
pnpm dev:gui
# 等价于 | Equivalent to
pnpm --filter @bili/desktop tauri dev
```

### 仅预览前端 | Frontend Preview Only

不启动 Tauri，也不会重编 CLI。  
Starts without Tauri and does not rebuild the CLI.

```bash
pnpm --filter @bili/desktop dev
```

> [!NOTE]
> 桌面端与 CLI 共用 `data/config.json` 和 `data/state.json`；GUI 专属偏好（界面语言、主题、主题色、最近颜色）单独存 `data/config.gui.json`，两者互不覆盖。「关于」卡片显示版本号、运行平台与精简的 FFmpeg 版本号。平台带图标：Windows 按内部版本号细分（Windows 7 / 8 / 8.1 / 10 / 11，Server 单独标识），macOS / Web / HarmonyOS，Linux 从 `/etc/os-release` 识别常见发行版（如 Ubuntu Linux、Debian Linux、Arch Linux），未知发行版只显示 Linux。  
> The desktop app and CLI share `data/config.json` and `data/state.json`; GUI-only preferences (language, theme, accent color, recent colors) live in `data/config.gui.json` and never overwrite each other. The About card shows the version, platform, and a trimmed FFmpeg version. Platforms have icons: Windows is split by build number, with Server marked separately, alongside macOS / Web / HarmonyOS; Linux distributions are detected from `/etc/os-release` (e.g. Ubuntu Linux, Debian Linux, Arch Linux), and unknown ones simply show Linux.

GUI 架构、登录与用户态、SQLite、五类解析交互、样式体系与多语言见 [`docs/GUI-DESIGN.md`](docs/GUI-DESIGN.md)。  
See [`docs/GUI-DESIGN.md`](docs/GUI-DESIGN.md) for the GUI architecture, login and user state, SQLite, five parsing flows, styling system, and localization.

## 语言 | Languages

GUI 与 CLI 的语言能力刻意分开：  
GUI and CLI language support are intentionally separate:

| 端 \| End | 语言 \| Languages                                                                                            | 配置位置 \| Config location                  | 默认值 \| Default |
| --------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------- |
| GUI       | 英语 / 简体中文 / 繁体中文 / 日语 / 韩语 / 法语 / 西班牙语 + 自动 \| English, Simplified Chinese, Traditional Chinese, Japanese, Korean, French, Spanish, plus auto | `data/config.gui.json` 的 `language` \| `language` in `data/config.gui.json` | `auto` |
| CLI       | 简体中文 / 英文 + 自动 \| Simplified Chinese, English, plus auto                                               | `data/config.json` 的 `language` \| `language` in `data/config.json`        | `auto` |

`auto` 跟随系统语言，系统语言不在支持列表时回退英语。GUI 的界面语言与主题偏好不会写进 CLI 配置；Web 远程模式下这些偏好只存当前浏览器 localStorage，不写远程主机。语言选择器在设置页「性能与外观」卡片最底部。CLI 示例：  
`auto` follows the system language and falls back to English when the system language is unsupported. GUI language and theme preferences are never written to the CLI config; in Web remote mode they are stored only in the current browser's localStorage, not on the remote host. The language selector is at the bottom of the Performance & Appearance card in Settings. CLI examples:

```bash
bili-dl config language zh-CN
bili-dl config language en
bili-dl config language auto
```

> [!NOTE]
> CLI 的本地化只作用于输出文案，命令行参数（如 `--assets 图片`）仍按原样解析。  
> CLI localization only affects output text; command-line arguments (such as `--assets 图片`) are still parsed as written.

## Web 远程 | Web Remote

```bash
target/release/bili-dl -s
target/release/bili-dl -s --port 2636
```

- **访问 | Access**：服务监听 `0.0.0.0`，同一局域网访问 `http://<主机IP>:2636`。 | The service listens on `0.0.0.0`; on the same LAN, visit `http://<host-IP>:2636`.
- **账户 | Account**：CLI 启动无需预先设置账户，首次浏览器打开时在页面内设置用户名与密码；桌面端需先设置账户才能勾选开启远程。清空远程用户名并保存会弹框确认，随后删除 Web 登录用户与全部通行密钥，恢复首次设置状态（`bili-dl web-remote reset` 等价）。 | The CLI needs no preconfigured account: set the username and password in the page on first browser open; the desktop app requires an account before remote access can be enabled. Clearing the remote username and saving prompts for confirmation, then removes the Web login user and all passkeys to restore the first-run state (equivalent to `bili-dl web-remote reset`).
- **会话 | Session**：有效期 24 小时；局域网 HTTP 下通行密钥会被浏览器禁用，可用密码登录。 | Sessions expire after a day; browsers disable passkeys over plain LAN HTTP, so password login is available.
- **界面差异 | UI differences**：下载目录改为文本输入、外观偏好只存浏览器 localStorage、任务队列改为浏览器播放并隐藏「打开文件夹」，并已适配手机窄屏。 | The download directory becomes a text field, appearance preferences are stored only in browser localStorage, the task queue is played back in the browser with Open Folder hidden, and the layout adapts to narrow phone screens.

详见 [`docs/CLI-USAGE.md`](docs/CLI-USAGE.md) 与 [`docs/GUI-DESIGN.md`](docs/GUI-DESIGN.md)。

See [`docs/CLI-USAGE.md`](docs/CLI-USAGE.md) and [`docs/GUI-DESIGN.md`](docs/GUI-DESIGN.md) for details.

## HarmonyOS

鸿蒙端在应用进程内直接复用同一套 Rust 核心（`bili-cli` / `bili-core` 封成 NAPI 动态库），加载与桌面端相同的 Vue 界面，不依赖 PC 上的 Web 远程服务，也无需重写业务逻辑。鸿蒙端同样支持界面语言与主题偏好（`prefs` 的 `guiConfig` 键）。  
The HarmonyOS app reuses the same Rust core in-process (`bili-cli` / `bili-core` wrapped as a NAPI dynamic library) and loads the same Vue UI as the desktop app, with no dependency on a PC Web remote service and no need to rewrite business logic. It also supports language and theme preferences (`guiConfig` key in `prefs`).

```bash
pnpm package:harmony                 # arm64 / release / 未签名 HAP（鸿蒙电脑） | unsigned HAP (HarmonyOS PC)
pnpm package:harmony -- --type app   # 打 .app（应用市场分发） | build .app for app marketplace distribution
pnpm package:harmony -- --sign       # 用环境变量提供的证书签名 | sign with a certificate from environment variables
```

脚本自动探测 DevEco Studio，同步桌面前端并重建内联 `index.html`，构建 `libbili_native.so` 后调用 hvigor 产出 HAP。默认产物为 `releases/bili-dl_<版本>_harmony_pc_arm64_release_unsigned.hap`，未签名包可直接装模拟器，真机需签名。架构、调试开关、CDP 与已知取舍见 [`apps/harmony/README.md`](apps/harmony/README.md)。  
The script auto-detects DevEco Studio, syncs the desktop frontend and rebuilds the inlined `index.html`, builds `libbili_native.so`, then calls hvigor to produce the HAP. The default output is `releases/bili-dl_<version>_harmony_pc_arm64_release_unsigned.hap`; unsigned packages install directly on the emulator, while real devices need signing. See [`apps/harmony/README.md`](apps/harmony/README.md) for architecture, debug switches, CDP, and known trade-offs.

## 发布包 | Release Packages

四个平台共产出 50 个发布文件，均在 `releases/`；旧版本整体归档在 `releases/history/<版本号>/`：  
Release files are produced across four platforms, all under `releases/`; older versions are archived under `releases/history/<version>/`:

| 平台 \| Platform | 产物数 \| Files | 说明 \| Description                                                                                            |
| ---------------- | --------------- | ------------------------------------------------------------------------------------------------------------- |
| Windows          | 12              | x64/x86/arm64 各 NSIS exe、MSI、内置环境绿色版与不带环境绿色版 \| NSIS exe, MSI, bundled-env and no-env portable per architecture |
| Windows compat   | 6               | XP/Vista/Win7 共用一套内核，x86/x64 各绿色版 + NSIS exe + MSI \| One kernel line for XP/Vista/Win7; portable + NSIS + MSI per architecture |
| Linux            | 25              | 六架构 deb/rpm/tar.gz + 5 个 AppImage + 麒麟 arm64-hw deb \| Six architectures plus AppImages and Kylin deb |
| macOS            | 6               |                                                                                                                   |
| HarmonyOS        | 1               | arm64 未签名 HAP \| unsigned HAP                                                                                |

所有平台均内置裁剪版 FFmpeg 用于 DASH 合流；发布包不需要本机安装 Node.js。  
All platforms bundle a trimmed FFmpeg build for DASH merging; release packages do not require a local Node.js installation.

> [!IMPORTANT]
> `releases/SHA256SUMS` 由 `package:all` 统一汇总当前版本全部产物；历史版本的校验清单与发版文档随包一起放在 `releases/history/<版本号>/`。  
> `releases/SHA256SUMS` is regenerated by `package:all` for all current-version artifacts; checksums and release notes of older versions live with their packages in `releases/history/<version>/`.

打包命令、参数约定、各平台产物明细、WebView2 / FFmpeg 策略与镜像源配置等见 [`docs/PACKAGING.md`](docs/PACKAGING.md)；Linux 容器化打包与 loongarch64 见 [`docs/LINUX-PACKAGE.md`](docs/LINUX-PACKAGE.md)，macOS 交叉打包见 [`docs/MACOS-PACKAGE.md`](docs/MACOS-PACKAGE.md)。  
See [`docs/PACKAGING.md`](docs/PACKAGING.md) for packaging commands, option conventions, per-platform artifact details, WebView2 / FFmpeg strategy, and mirror configuration; [`docs/LINUX-PACKAGE.md`](docs/LINUX-PACKAGE.md) for containerized Linux packaging and loongarch64, and [`docs/MACOS-PACKAGE.md`](docs/MACOS-PACKAGE.md) for macOS cross-packaging.

## 依赖 | Dependencies

| 依赖 \| Dependency          | 用途 \| Purpose                          | 说明 \| Notes                                                                                                                                                                                                            |
| --------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js ≥ 20、pnpm ≥ 10     | 源码构建/开发 \| Build from source       | 仓库锁定 `packageManager: pnpm@12.23.0`；发布包不需要 \| The repo pins `packageManager`; not needed for release packages                                                                                               |
| Rust 工具链 \| Rust toolchain | 编译 CLI 与桌面桥接 \| Build CLI and desktop bridge |                                                                                                                                                                                                                        |
| FFmpeg                      | 合成音视频 \| Merge audio and video      | 发布包已内置裁剪版 `ffmpeg.exe`；源码开发可用 `config ffmpegPath <路径>` 指定，否则自动探测 PATH 与 WinGet 安装位置 \| Release packages bundle a trimmed `ffmpeg.exe`; for source builds, set `config ffmpegPath <path>` or let it auto-detect PATH and WinGet installs |
| WebView2 Runtime            | 图形界面 \| GUI                           | Windows 11 通常已内置；若缺失需安装 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) \| Usually preinstalled on modern Windows; otherwise install [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) |

> [!TIP]
> `pnpm-workspace.yaml` 已通过 `allowBuilds` 放行 esbuild 的构建脚本。全新环境直接 `pnpm install` 即可，无需手动执行 `pnpm approve-builds`；若报 `ERR_PNPM_IGNORED_BUILDS`，说明本地 pnpm 版本过旧，请升级到与 `packageManager` 一致的版本。  
> `pnpm-workspace.yaml` already allows esbuild's build script via `allowBuilds`. On a fresh environment, just run `pnpm install`; no manual `pnpm approve-builds` is needed. If you see `ERR_PNPM_IGNORED_BUILDS`, your local pnpm is too old — upgrade to the version pinned in `packageManager`.

## 项目结构 | Project Structure

```text
packages/core/      TypeScript 业务逻辑（resolver / bili / auth / scheduler / engine，历史实现） | TypeScript business logic (legacy)
packages/cli/       commander 命令行入口 + 终端 Reporter（TS CLI，历史实现） | commander CLI entry and terminal reporter (legacy)
packages/native/    ohos-rs / napi 绑定（Rust → HarmonyOS） | ohos-rs / napi bindings (Rust to HarmonyOS)
crates/bili-core/   Rust 下载引擎（分片下载 / 断点续传 / 校验 / FFmpeg 合成） | Rust download engine (segments / resume / validation / FFmpeg merge)
crates/bili-cli/    Rust CLI（现行主实现，含 i18n / Web 远程 / GUI 配置读写） | Rust CLI (current main implementation: i18n / Web remote / GUI config)
apps/desktop/       Tauri + Vue 图形界面 | Tauri + Vue GUI
  src/i18n/         GUI JSON 语言包（7 种语言） | GUI JSON locales
apps/harmony/       HarmonyOS 原生壳 + ArkTS 桥接 | HarmonyOS native shell and ArkTS bridge
scripts/package-all.mjs  全平台打包入口；package*.mjs 为各平台脚本 | All-platform packaging entry; package*.mjs are per-platform scripts
docs/               设计、使用与打包文档（见下表） | Design, usage, and packaging docs (see table below)
data/               运行时配置（config.json / config.gui.json）、Cookie、状态、临时文件（不提交） | Runtime config, cookies, state, temp files (not committed)
releases/           发布产物（不提交，仅保留 .gitkeep） | Release artifacts (not committed; only .gitkeep is kept)
download/           默认成品目录（不提交） | Default output directory (not committed)
tests/              测试用例（不提交） | Test cases (not committed)
```

## 文档 | Documentation

| 文档 \| Document                                                                                                 | 内容 \| Content                                                                                        |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [`docs/CLI-USAGE.md`](docs/CLI-USAGE.md)                                                                         | Rust CLI 命令、参数、示例、Web 远程与语言 \| Rust CLI commands, options, examples, Web remote, and languages |
| [`docs/DESIGN.md`](docs/DESIGN.md)                                                                               | CLI / core 设计、四类输入、WBI 签名、下载链路与踩坑 \| CLI / core design, four input kinds, WBI signing, download pipeline, and pitfalls |
| [`docs/GUI-DESIGN.md`](docs/GUI-DESIGN.md)                                                                       | 桌面端架构、登录、SQLite、五类解析、样式与多语言 \| Desktop architecture, login, SQLite, five parsing flows, styling, and localization |
| [`docs/PACKAGING.md`](docs/PACKAGING.md)                                                                         | 四平台打包入口、参数约定与产物明细 \| Packaging entries, option conventions, and artifact details for four platforms |
| [`docs/LINUX-PACKAGE.md`](docs/LINUX-PACKAGE.md)                                                                 | Linux 多架构容器化打包 \| Containerized multi-architecture Linux packaging                             |
| [`docs/MACOS-PACKAGE.md`](docs/MACOS-PACKAGE.md)                                                                 | macOS 纯 Linux 容器交叉打包 \| macOS cross-packaging from Linux containers                             |
| [`docs/CDP-AUTH-REPORT.md`](docs/CDP-AUTH-REPORT.md) / [`docs/CDP-CODEC-REPORT.md`](docs/CDP-CODEC-REPORT.md) | CDP 实测报告：登录凭据有效期 / 编码选择 \| CDP tests: credential lifetime / codec selection            |
| [`apps/harmony/README.md`](apps/harmony/README.md)                                                               | HarmonyOS 端架构、调试与已知取舍 \| HarmonyOS architecture, debugging, and known trade-offs            |

## 许可证 | License

本项目采用 [Mozilla Public License 2.0（MPL-2.0）](LICENSE)。MPL-2.0 是文件级弱 copyleft：修改本项目的源文件需以 MPL-2.0 开源这些文件，但可与其他许可证代码组合使用，无需开源整个衍生作品。  
This project uses the [Mozilla Public License 2.0 (MPL-2.0)](LICENSE). MPL-2.0 is a file-level weak copyleft: modified source files must be released under MPL-2.0, but they can be combined with code under other licenses without open-sourcing the entire derivative work.

项目分发的部分平台随包内置了第三方组件（FFmpeg 及其依赖），它们使用各自的许可证，不属于 MPL-2.0。完整清单与许可证全文见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)；应用内也可在「设置 → 开源许可」查看。  
Some distributed platforms bundle third-party components (FFmpeg and its dependencies) under their own licenses, outside MPL-2.0. The full list and license texts are in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and can also be viewed in-app under Settings → Open Source Licenses.

## 说明 | Notes

- DASH 流按清晰度**降序**返回，选流必须按清晰度代码 `id` 匹配，取数组末尾会拿到最低的 360P；同档优先 H.264，音频优先 AAC 最高码率（30280）。 | DASH streams are returned in **descending** resolution order: select by resolution code `id` — the last array element is the lowest tier. Within the same tier, H.264 is preferred, and audio prefers AAC at the highest bitrate.
- 访问哔哩哔哩直连，不使用代理。 | Bilibili is accessed directly, without a proxy.
- 所有状态在项目目录内，不写系统环境。 | All state stays inside the project directory; nothing is written to the system environment.
- 测试用例与运行时数据均不提交到仓库。 | Test cases and runtime data are not committed to the repository.
