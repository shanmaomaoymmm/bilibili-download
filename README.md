# bilibili-download

![GitHub](https://img.shields.io/github/license/shanmaomaoymmm/bilibili-download)
![GitHub release (latest by date including pre-releases)](https://img.shields.io/github/v/release/shanmaomaoymmm/bilibili-download?include_prereleases)
![GitHub issues](https://img.shields.io/github/issues/shanmaomaoymmm/bilibili-download)
![GitHub repo size](https://img.shields.io/github/repo-size/shanmaomaoymmm/bilibili-download)
![GitHub Repo stars](https://img.shields.io/github/stars/shanmaomaoymmm/bilibili-download?style=social)

多功能哔哩哔哩下载器，面向哔哩哔哩视频、合集与装扮收藏集提供批量解析与下载能力。

<img src="apps/desktop/src/assets/app-icon.png" width="120" alt="应用 Logo" />

支持通过视频链接、BV 号或 UP 主主页定位内容，覆盖单视频与多 P、投稿、合集、系列及装扮收藏集；可按列表选择目标、指定清晰度与编码，登录后可解锁高清与大会员内容，并通过分片并发、断点续传和 DASH 音视频合成生成 MP4。

核心解析、下载与合成由同一套 Rust 实现，提供命令行工具、Tauri + Vue 桌面界面（Windows 11 Fluent / Mica）、局域网 Web 远程界面与 HarmonyOS 原生应用；GUI 支持七种界面语言及系统语言自动识别，CLI 提供中英双语输出。

<p align="center">
  <img src="docs/gui-screenshot.png" alt="图形界面截图：视频下载页" width="760" />
  <br />
</p>

<img src="docs/qisatoLogo.svg" width="100" alt="品牌 Logo" />

## 目录

- [bilibili-download](#bilibili-download)
  - [目录](#目录)
  - [功能](#功能)
  - [快速开始](#快速开始)
    - [1. 编译 CLI](#1-编译-cli)
    - [2. 下载](#2-下载)
    - [3. 登录（可选）](#3-登录可选)
  - [图形界面](#图形界面)
    - [开发模式](#开发模式)
    - [仅预览前端](#仅预览前端)
  - [语言](#语言)
  - [Web 远程](#web-远程)
  - [HarmonyOS](#harmonyos)
  - [发布包](#发布包)
  - [依赖](#依赖)
  - [项目结构](#项目结构)
  - [文档](#文档)
  - [许可证](#许可证)
  - [说明](#说明)

## 功能

| 能力       | 说明                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| 下载目标   | 单视频（BV 号 / 链接 / b23.tv 短链）、UP 主投稿、合集（season）、视频列表（series）、装扮收藏集（卡面图与动画，无需登录） |
| 选择与控制 | 解析后按列表勾选视频；多 P 视频支持分 P 多选（`-p "1(1,2),3(2)"`）；360P～4K 清晰度与 AVC / HEVC / AV1 编码优先级可调     |
| 下载可靠性 | 分片并发、断点续传、Content-Range 强校验、进程内 LRU 缓存；FFmpeg 将 DASH 音视频原子合成为 MP4                            |
| 登录       | 扫码登录解锁高清与大会员内容；游客模式最高约 480P                                                                         |
| 图形界面   | Windows 11 Mica 云母材质、自定义标题栏、明暗与主题色、Fluent 控件与图标；显示当前登录用户头像与昵称（点击跳转个人主页）   |
| 队列与历史 | 三类记录统一历史面板与独立下载队列，存于 `data/app.sqlite`；实时进度与日志，任务可随时取消                                |
| Web 远程   | 局域网手机或另一台电脑复用桌面界面；支持用户名密码与 WebAuthn 通行密钥免密登录                                            |
| 多语言     | GUI 7 语言 + 自动跟随系统；CLI 中英双语，详见下方「语言」                                                                 |

## 快速开始

### 1. 编译 CLI

```bash
pnpm install
pnpm build:cli:rust     # 产物：target/release/bili-dl(.exe)
```

### 2. 下载

```bash
target/release/bili-dl video BV17AKg6CEYH
target/release/bili-dl user https://space.bilibili.com/23441875
target/release/bili-dl season "https://space.bilibili.com/96575424/lists/1701588?type=season"
target/release/bili-dl series "https://space.bilibili.com/96575424/lists/1591574?type=series"
```

### 3. 登录（可选）

```bash
target/release/bili-dl login
```

首次运行未登录时会显示二维码，可选择扫码登录或游客模式。CLI 命令、参数、清晰度、编码、分 P 语法与命名模板详见 [`docs/CLI-USAGE.md`](docs/CLI-USAGE.md) 与 [`docs/DESIGN.md`](docs/DESIGN.md)。

## 图形界面

### 开发模式

Vite + Tauri；启动前会自动运行 `cargo build -p bili-cli`。

```bash
pnpm dev:gui
# 等价于
pnpm --filter @bili/desktop tauri dev
```

### 仅预览前端

不启动 Tauri，也不会重编 CLI。

```bash
pnpm --filter @bili/desktop dev
```

> [!NOTE]
> 桌面端与 CLI 共用 `data/config.json` 和 `data/state.json`；GUI 专属偏好（界面语言、主题、主题色、最近颜色）单独存 `data/config.gui.json`，两者互不覆盖。「关于」卡片显示版本号、运行平台与精简的 FFmpeg 版本号。平台带图标：Windows 按内部版本号细分（Windows 7 / 8 / 8.1 / 10 / 11，Server 单独标识），macOS / Web / HarmonyOS，Linux 从 `/etc/os-release` 识别常见发行版（如 Ubuntu Linux、Debian Linux、Arch Linux），未知发行版只显示 Linux。

GUI 架构、登录与用户态、SQLite、五类解析交互、样式体系与多语言见 [`docs/GUI-DESIGN.md`](docs/GUI-DESIGN.md)。

## 语言

GUI 与 CLI 的语言能力刻意分开：

| 端  | 语言                                                              | 配置位置                             | 默认值 |
| --- | ----------------------------------------------------------------- | ------------------------------------ | ------ |
| GUI | 英语 / 简体中文 / 繁体中文 / 日语 / 韩语 / 法语 / 西班牙语 + 自动 | `data/config.gui.json` 的 `language` | `auto` |
| CLI | 简体中文 / 英文 + 自动                                            | `data/config.json` 的 `language`     | `auto` |

`auto` 跟随系统语言，系统语言不在支持列表时回退英语。GUI 的界面语言与主题偏好不会写进 CLI 配置；Web 远程模式下这些偏好只存当前浏览器 localStorage，不写远程主机。语言选择器在设置页「性能与外观」卡片最底部。CLI 示例：

```bash
bili-dl config language zh-CN
bili-dl config language en
bili-dl config language auto
```

> [!NOTE]
> CLI 的本地化只作用于输出文案，命令行参数（如 `--assets 图片`）仍按原样解析。

## Web 远程

```bash
target/release/bili-dl -s
target/release/bili-dl -s --port 2636
```

- **访问**：服务监听 `0.0.0.0`，同一局域网访问 `http://<主机IP>:2636`。
- **账户**：CLI 启动无需预先设置账户，首次浏览器打开时在页面内设置用户名与密码；桌面端需先设置账户才能勾选开启远程。清空远程用户名并保存会弹框确认，随后删除 Web 登录用户与全部通行密钥，恢复首次设置状态（`bili-dl web-remote reset` 等价）。
- **会话**：有效期 24 小时；局域网 HTTP 下通行密钥会被浏览器禁用，可用密码登录。
- **界面差异**：下载目录改为文本输入、外观偏好只存浏览器 localStorage、任务队列改为浏览器播放并隐藏「打开文件夹」，并已适配手机窄屏。

详见 [`docs/CLI-USAGE.md`](docs/CLI-USAGE.md) 与 [`docs/GUI-DESIGN.md`](docs/GUI-DESIGN.md)。

## HarmonyOS

鸿蒙端在应用进程内直接复用同一套 Rust 核心（`bili-cli` / `bili-core` 封成 NAPI 动态库），加载与桌面端相同的 Vue 界面，不依赖 PC 上的 Web 远程服务，也无需重写业务逻辑。鸿蒙端同样支持界面语言与主题偏好（`prefs` 的 `guiConfig` 键）。

```bash
pnpm package:harmony                 # arm64 / release / 未签名 HAP（鸿蒙电脑）
pnpm package:harmony -- --type app   # 打 .app（应用市场分发）
pnpm package:harmony -- --sign       # 用环境变量提供的证书签名
```

脚本自动探测 DevEco Studio，同步桌面前端并重建内联 `index.html`，构建 `libbili_native.so` 后调用 hvigor 产出 HAP。默认产物为 `releases/bili-dl_<版本>_harmony_pc_arm64_release_unsigned.hap`，未签名包可直接装模拟器，真机需签名。架构、调试开关、CDP 与已知取舍见 [`apps/harmony/README.md`](apps/harmony/README.md)。

## 发布包

四个平台共产出 31 个发布文件，均在 `releases/`：

| 平台      | 产物数 | 说明                                                                   |
| --------- | ------ | ---------------------------------------------------------------------- |
| Windows   | 6      | 绿色版内置固定版本 WebView2，完全离线开箱即用；安装版调用系统 WebView2 |
| Linux     | 18     | 多架构产物                                                             |
| macOS     | 6      |                                                                        |
| HarmonyOS | 1      | arm64 未签名 HAP                                                       |

所有平台均内置裁剪版 FFmpeg 用于 DASH 合流；发布包不需要本机安装 Node.js。

> [!IMPORTANT]
> `SHA256SUMS` / `BUILD_REPORT.md` 目前只覆盖 6 个 macOS 产物。

打包命令、参数约定、各平台产物明细、WebView2 / FFmpeg 策略与镜像源配置等见 [`docs/PACKAGING.md`](docs/PACKAGING.md)；Linux 容器化打包与 loongarch64 见 [`docs/LINUX-PACKAGE.md`](docs/LINUX-PACKAGE.md)，macOS 交叉打包见 [`docs/MACOS-PACKAGE.md`](docs/MACOS-PACKAGE.md)。

## 依赖

| 依赖                    | 用途                | 说明                                                                                                                            |
| ----------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Node.js ≥ 20、pnpm ≥ 10 | 源码构建/开发       | 仓库锁定 `packageManager: pnpm@12.23.0`；发布包不需要                                                                           |
| Rust 工具链             | 编译 CLI 与桌面桥接 |                                                                                                                                 |
| FFmpeg                  | 合成音视频          | 发布包已内置裁剪版 `ffmpeg.exe`；源码开发可用 `config ffmpegPath <路径>` 指定，否则自动探测 PATH 与 WinGet 安装位置             |
| WebView2 Runtime        | 图形界面            | Windows 11 通常已内置；若缺失需安装 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) |

> [!TIP]
> `pnpm-workspace.yaml` 已通过 `allowBuilds` 放行 esbuild 的构建脚本。全新环境直接 `pnpm install` 即可，无需手动执行 `pnpm approve-builds`；若报 `ERR_PNPM_IGNORED_BUILDS`，说明本地 pnpm 版本过旧，请升级到与 `packageManager` 一致的版本。

## 项目结构

```text
packages/core/      TypeScript 业务逻辑（resolver / bili / auth / scheduler / engine，历史实现）
packages/cli/       commander 命令行入口 + 终端 Reporter（TS CLI，历史实现）
packages/native/    ohos-rs / napi 绑定（Rust → HarmonyOS）
crates/bili-core/   Rust 下载引擎（分片下载 / 断点续传 / 校验 / FFmpeg 合成）
crates/bili-cli/    Rust CLI（现行主实现，含 i18n / Web 远程 / GUI 配置读写）
apps/desktop/       Tauri + Vue 图形界面
  src/i18n/         GUI JSON 语言包（7 种语言）
apps/harmony/       HarmonyOS 原生壳 + ArkTS 桥接
scripts/package-all.mjs  全平台打包入口；package*.mjs 为各平台脚本
docs/               设计、使用与打包文档（见下表）
data/               运行时配置（config.json / config.gui.json）、Cookie、状态、临时文件（不提交）
releases/           发布产物（不提交，仅保留 .gitkeep）
download/           默认成品目录（不提交）
tests/              测试用例（不提交）
```

## 文档

| 文档                                                                                                          | 内容                                                |
| ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| [`docs/CLI-USAGE.md`](docs/CLI-USAGE.md)                                                                      | Rust CLI 命令、参数、示例、Web 远程与语言           |
| [`docs/DESIGN.md`](docs/DESIGN.md)                                                                            | CLI / core 设计、四类输入、WBI 签名、下载链路与踩坑 |
| [`docs/GUI-DESIGN.md`](docs/GUI-DESIGN.md)                                                                    | 桌面端架构、登录、SQLite、五类解析、样式与多语言    |
| [`docs/PACKAGING.md`](docs/PACKAGING.md)                                                                      | 四平台打包入口、参数约定与产物明细                  |
| [`docs/LINUX-PACKAGE.md`](docs/LINUX-PACKAGE.md)                                                              | Linux 多架构容器化打包                              |
| [`docs/MACOS-PACKAGE.md`](docs/MACOS-PACKAGE.md)                                                              | macOS 纯 Linux 容器交叉打包                         |
| [`docs/CDP-AUTH-REPORT.md`](docs/CDP-AUTH-REPORT.md) / [`docs/CDP-CODEC-REPORT.md`](docs/CDP-CODEC-REPORT.md) | CDP 实测报告：登录凭据有效期 / 编码选择             |
| [`apps/harmony/README.md`](apps/harmony/README.md)                                                            | HarmonyOS 端架构、调试与已知取舍                    |

## 许可证

本项目采用 [Mozilla Public License 2.0（MPL-2.0）](LICENSE)。MPL-2.0 是文件级弱 copyleft：修改本项目的源文件需以 MPL-2.0 开源这些文件，但可与其他许可证代码组合使用，无需开源整个衍生作品。

项目分发的部分平台随包内置了第三方组件（FFmpeg 及其依赖），它们使用各自的许可证，不属于 MPL-2.0。完整清单与许可证全文见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)；应用内也可在「设置 → 开源许可」查看。

## 说明

- DASH 流按清晰度**降序**返回，选流必须按清晰度代码 `id` 匹配，取数组末尾会拿到最低的 360P；同档优先 H.264，音频优先 AAC 最高码率（30280）。
- 访问哔哩哔哩直连，不使用代理。
- 所有状态在项目目录内，不写系统环境。
- 测试用例与运行时数据均不提交到仓库。
