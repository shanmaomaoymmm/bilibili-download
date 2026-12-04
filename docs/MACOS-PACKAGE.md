# macOS 分发包方案（纯 Linux / 容器交叉打包）

> 本文是把《Tauri 应用：纯 Linux 打包 macOS 自签分发包 · 执行手册》落到本仓库的**可执行方案**。
> 执行入口：`scripts/container/macos/build.sh`（Linux/WSL）、`scripts/container/macos/build.ps1`（Windows 包装）。
> 容器内主脚本：`scripts/build-macos-from-linux.sh`。

## 1. 结论与边界

**采用路线 A（默认）**：builder 镜像 `bili-macos-builder:local` 由本仓库在本机构建，**基础镜像复用 Linux 侧的 `bili-builder-base:local`**（debootstrap 从国内 Debian 镜像得到，已含 Rust / Node / pnpm / cargo 国内源）。镜像内再追加 zig、`cargo-zigbuild`、`rcodesign` 与一份 macOS SDK（`SDKROOT=/opt/MacOSX11.3.sdk`）。流程是：

```
cargo zigbuild（两架构分别编译）
  → 手动组装 .app
  → 先 lipo 合并 universal
  → rcodesign ad-hoc 递归签名
  → Zapp / genisoimage / zip 封装分发文件
  → SHA256SUMS + BUILD_REPORT.md
```

不使用 `cargo tauri build` 的 bundler；不调用 macOS 专有命令；不使用 Apple ID、Developer ID、公证或 App Store Connect。

> **镜像源铁律**：不依赖 Docker Hub / ghcr.io，尽量用国内服务器（与 `docs/LINUX-PACKAGE.md` 一致）。
> 基础镜像必须本地已有；缺失时构建脚本直接报错并提示先跑 `bash scripts/container/build.sh --images-only`，
> **绝不回退到 ghcr.io**。apt / crates / rustup / npm 走国内候选；zig 走 `pkg.machengine.org`（官方社区镜像）；
> macOS SDK 走国内加速代理 `ghfast.top`（GitHub 直连在国内通常不可达）。所有外部二进制下载都做 SHA256 固定校验，
> 防止镜像站/代理投毒。用户若已开启 GitHub 加速，可用 `BILI_SDK_URL` / `BILI_ZIG_URL` 覆盖为直连 URL。

**SDK 只作为编译输入**：镜像只在本机构建与运行，禁止发布镜像；产物内不得残留 SDK 绝对路径（脚本阶段 F 会 grep 检查，命中即失败）。

本方案**不是零 Apple 文件依赖**：链接 WKWebView / Cocoa 仍需要一份 Apple macOS SDK。SDK 取自 `phracker/MacOSX-SDKs`（从 Xcode 抽取的合法归档），SHA256 固定为 `cd4f08a7...eefcbf4`。报告里必须如实写明 SDK 版本与来源，不能声称“零 Apple 依赖”。云上贵州只运营中国大陆 iCloud 数据，不分发 Xcode/SDK；Apple 官方 `download.developer.apple.com` 返回登录页、需要 Apple ID，两者都不可用于本方案。

## 2. 本仓库现状与针对性适配

| 项目 | 实际值 | 对打包的影响 |
|---|---|---|
| Tauri 配置 | `apps/desktop/src-tauri/tauri.conf.json` | `productName = Bilibili Downloader`，`identifier = com.bilidler.qisato`，`frontendDist = ../dist` |
| Cargo workspace | 根目录 `Cargo.toml`，GUI crate 为 `bili-desktop`，CLI crate 为 `bili-cli` | 交叉编译分别加 `-p bili-desktop --features tauri/custom-protocol`、`-p bili-cli` |
| sidecar | GUI 通过 `std::process::Command` 调用 `bili-dl`（非 Tauri `externalBin`） | 必须把 `bili-dl` 放进 `Contents/MacOS/`，与 GUI 同级；不能依赖 tauri-bundler 的 sidecar 复制 |
| 数据目录 | 原逻辑从 exe 向上找 `bili-dl.json` / workspace 根，写入 `<root>/data` | `.app` 装进 `/Applications` 后，bundle 内不可写且写入会破坏签名密封 → 已加 macOS 专用分支 |
| 图标 | `apps/desktop/src-tauri/icons/icon.icns` 已存在 | 直接复用，不运行 `tauri icon`（避免改写源 PNG） |
| deep link | `tauri.conf.json` 无 `CFBundleURLTypes`，源码无 URL scheme 处理 | Info.plist 不加 URL scheme |
| 包管理器 | pnpm 12，`pnpm-lock.yaml` | 用 `pnpm install --frozen-lockfile` |
| 前端构建 | `pnpm --filter @bili/desktop build` → `apps/desktop/dist` | 与 `frontendDist` 一致；复制进 `Contents/Resources/web/` 供 Web 远程功能使用 |
| 包类型 | `bundle.targets = "all"` | 不使用；Linux 侧脚本只负责容器与仓库挂载，产物由本文脚本生成 |

### 2.1 macOS 运行时目录适配（已落地）

修改文件：

- `apps/desktop/src-tauri/src/main.rs`
- `crates/bili-cli/src/paths.rs`

当 `current_exe()` 位于 `Contents/MacOS/` 时，两处 `project_root()` 都改为返回
`~/Library/Application Support/com.bilidler.qisato` 并自动建目录；开发模式仍沿用原工作区查找逻辑。
GUI 的 `cli_binary()` 额外优先从 exe 同级找 `bili-dl`，CLI 的 `web_dir()` 在 macOS 上优先读
`Contents/Resources/web`。这样配置、Cookie、SQLite、临时下载都写在用户目录，不碰签名后的 bundle。

## 3. 构建环境与容器

- 宿主：Linux x86_64（Windows 走 WSL 专用发行版 `bili-dl-builder`，与 Linux 多架构打包共用）。
- 镜像：`bili-macos-builder:local`，由 `scripts/container/macos/Dockerfile` 在本机构建。
  - 基础镜像：`bili-builder-base:local`（Linux 侧本地构建，debootstrap 国内 Debian 源；**不拉 Docker Hub/ghcr.io**）。缺失时先跑 `bash scripts/container/build.sh --images-only`。
  - 追加：zig 0.15.2（`zig.linus.dev` 社区镜像优先）、`cargo-zigbuild`、`rcodesign`、macOS SDK 11.3（`ghfast.top` 加速，SHA256 校验）、**Zapp v1.7.1**（`ghfast.top` 加速，SHA256 校验，DMG 首选）、`libclang1-19`（bindgen 兼容）、Node 22、genisoimage/zip/python3/file。
  - libclang 说明：cargo-zigbuild 0.24 + zig 0.15+ 的 bindgen 类 crate 需要兼容 libclang，容器只装 `libclang1-19`（约 7MB），由主脚本阶段 A 动态导出 `LIBCLANG_PATH`。x86_64 交叉编译额外加 `-Wl,-headerpad,4096`，否则 rcodesign 报 `insufficient room to write code signature`（ziglang/zig#17000）。
  - 严禁把该镜像 push 到公开仓库：内含 SDK。
- SDK 版本矩阵：默认 SDK 11.3 + `MACOSX_DEPLOYMENT_TARGET=11.0`，覆盖 macOS 11+；若项目后续依赖更新系统 API，需换更高 SDK（`BILI_SDK_URL` 指向新 tarball）并同步提高 deployment target。SDK 26.x 需要 clang 20+，低版本 clang 会因 `__builtin_clzg` 报错。
- 网络：镜像构建需要网络；`--network none` 仅在依赖缓存已预热时可用。默认 `host`。
- 依赖预下载：zig 与 SDK 的 tarball 体积大且国内源普遍很慢（zig 各镜像 4~75 KB/s，SDK 只能走 ghfast.top）。
  `scripts/container/macos/prepare-deps.sh` 在**宿主侧**下载一次到 `.cache/macos-deps/`（gitignore，含 Apple SDK，
  禁止提交），Dockerfile 用 `COPY` 读缓存，`build.sh` 构建镜像前自动调用。缓存命中且校验通过会跳过下载。
  - SDK：SHA256 固定 `cd4f08a7...eefcbf4`，`ghfast.top` 加速 → GitHub 直连兜底。
  - zig：版本固定 0.15.2，`zig.linus.dev`（官方社区镜像，实测最快）→ `pkg.machengine.org` → `ziglang.org`。
  - rcodesign / cargo-zigbuild 走国内 crates 源，在镜像构建时装（`cargo install --locked`）。
- 镜像源：全部由 `scripts/container/lib/mirrors.sh` 统一管理，候选顺序见 `docs/LINUX-PACKAGE.md`：
  - apt 清华 → 阿里 → 北外 → 华为 → USTC（末位兜底）
  - crates 清华 → rsproxy → 阿里 → 华为 → USTC；rustup rsproxy → 官方 → USTC；npm npmmirror → 官方
  - USTC 实测整机 IP 403，已降至末位兜底；`BILI_CARGO_REGISTRY` / `BILI_SDK_URL` / `BILI_ZIG_URL` 可覆盖首选源。
  - 所有二进制下载强制 SHA256 校验（zig 用 xz -t 完整性校验），防止镜像站/代理投毒。

常用命令：

```bash
# Linux / WSL：默认当前架构 + dmg（本机架构不启用 Docker）
# 全架构 + 全部包类型：--arch all --type all
# 首次跨架构构建会先 prepare-deps 下载 zig/SDK 到本地缓存，再构建镜像
bash scripts/container/macos/build.sh

# 仅预下载依赖（大文件慢，可单独先跑，之后构建会命中缓存）
bash scripts/container/macos/prepare-deps.sh

# 只打 Apple Silicon，指定版本
bash scripts/container/macos/build.sh --arch arm64 --version 0.1.0

# 强制重建镜像 / 只看会执行什么
bash scripts/container/macos/build.sh --rebuild-image
bash scripts/container/macos/build.sh --dry-run
```

Windows（PowerShell 5.1 / 7）：

```powershell
pwsh -File scripts/container/macos/build.ps1 -Args @('--arch','arm64','x64')
powershell -ExecutionPolicy Bypass -File scripts/container/macos/build.ps1 -Args @('--rebuild-image')
```

## 4. 阶段化执行（容器主脚本内部）

每个阶段成功打印 `[OK] 阶段X ...`，失败打印 `[FAIL] 阶段X ...` 并立即停止。

### A · 环境与前置检查
读取 `package.json` 版本、`tauri.conf.json` 的 productName / identifier / frontendDist；校验 Linux x86_64、Node 22+、pnpm、cargo-zigbuild、rcodesign、zig、SDK 绝对路径、Rust targets（缺失则 `rustup target add`）。路线 B 需要成对设置 `CC_*`/`AR_*`。记录 SDK 版本与 clang 版本。

### B · 构建前端
`pnpm install --frozen-lockfile` → `pnpm --filter @bili/desktop build`，确认 `frontendDist/index.html` 存在。

### C · 交叉编译
两架构各编译两个 crate：

```bash
SDKROOT=/opt/MacOSX11.3.sdk MACOSX_DEPLOYMENT_TARGET=11.0 \
  cargo zigbuild --release --target aarch64-apple-darwin -p bili-desktop --features tauri/custom-protocol
SDKROOT=/opt/MacOSX11.3.sdk MACOSX_DEPLOYMENT_TARGET=11.0 \
  cargo zigbuild --release --target aarch64-apple-darwin -p bili-cli
# x86_64-apple-darwin 同上
```

`--features tauri/custom-protocol` 是发布包不走 dev-server 的必要条件。`file` 校验每个产物必须是对应架构的 Mach-O。

### D · 组装 `.app`
按架构各建一份 `Bilibili Downloader.app`：

```
Contents/
├── Info.plist                  # CFBundleExecutable=bili-desktop，identifier=com.bilidler.qisato
├── PkgInfo                     # APPL????
├── MacOS/
│   ├── bili-desktop
│   └── bili-dl                 # sidecar，chmod +x；Contents/MacOS/ 下只放 Mach-O
└── Resources/
    ├── icon.icns
    ├── CLI-USAGE.md
    └── web/index.html ...      # 前端 dist，供 Web 远程功能
```

`LSMinimumSystemVersion` = `MACOSX_DEPLOYMENT_TARGET`；无 deep link，不加 `CFBundleURLTypes`；跳过 `Assets.car`（需要 `actool`，不影响启动）。

### E · Universal 合并
`rcodesign macho-universal-create --output <out> <x86_64> <arm64>`（不可用时用 `llvm-lipo -create`）。遍历 `Contents` 下所有 `file` 识别为 Mach-O 的文件逐个合并（主程序 + sidecar；如后续新增 framework/第二个 `[[bin]]` 也会被自动枚举），然后 `llvm-lipo -info` 或 `file` 校验同时含 `x86_64`、`arm64`。**顺序铁律：先合并，后签名。**

### F · 签名
默认 `rcodesign sign <app>`（ad-hoc，递归签所有嵌套 Mach-O）。可选 `--sign-pem` 走自签证书 + `--code-signature-flags runtime`。签名信息子命令从 `rcodesign --help` 输出动态识别（`print-signature-info` 优先），逐个检查 bundle、主二进制与 sidecar。最后扫描产物中是否残留 SDK 绝对路径，命中即失败。

### G · 封装分发文件
优先级与降级链：

1. **Zapp**：`zapp dmg --no-config --app <app> --title ... --icon ... --out ... --no-sign --no-notarize`，纯 Go，无 `hdiutil`。
2. **genisoimage + libdmg-hfsplus `dmg`**：生成 ISO 后转 DMG，读取末尾 512 字节校验 `koly` magic、headerSize、`xmlOffset/xmlLength` 非 0；失败立即降级。
3. **`.app.zip`**：`zip -r -y`，`-y` 保留符号链接，避免签名失效。报告记录未产出 dmg 的原因。

放弃 DMG 的 Finder 背景图/图标坐标（依赖 AppleScript，本约束下不可用），属预期取舍。

### H · 自检与产物清单
`file` / `llvm-lipo -info` / Mach-O 枚举复查；`sha256sum > SHA256SUMS`；写 `BUILD_REPORT.md`（路线、SDK/clang 版本、各阶段状态、降级决策、未验证项）与 `INSTALL-macOS.txt`。

## 5. 产物与验收

产物目录：`releases/`。

命名规则与 Windows/Linux 发行包同步：`bili-dl_<版本>_macos_<架构>_setup.dmg`（安装盘）与 `bili-dl_<版本>_macos_<架构>_portable.zip`（便携版）；架构标签用 `arm64` / `x64` / `universal`，与编译 target 名 `aarch64` / `x86_64` 在脚本内自动映射。

```
bili-dl_<ver>_macos_arm64_setup.dmg       bili-dl_<ver>_macos_arm64_portable.zip
bili-dl_<ver>_macos_x64_setup.dmg         bili-dl_<ver>_macos_x64_portable.zip
bili-dl_<ver>_macos_universal_setup.dmg   bili-dl_<ver>_macos_universal_portable.zip
SHA256SUMS
BUILD_REPORT.md
INSTALL-macOS.txt
```

Linux 侧验收（脚本已实现）：三架构产物、每个 Mach-O 有有效签名、universal 同时含两种架构、dmg 尾部校验或已降级、SHA256SUMS、构建日志无 macOS 专有命令/Apple 账号调用。

Mac 侧验收（**只能由用户人工完成，不得声称已验证**）：

- 挂载 dmg / 解压 zip → 拖入「应用程序」。
- 右键「打开」→「仍要打开」，或 `xattr -cr "/Applications/Bilibili Downloader.app"`。
- 窗口渲染、`bili-desktop → bili-dl` IPC、Web 远程前端正常。
- Apple Silicon 与 Intel 各测一次 universal 版。

下载页 README 文本（与 `INSTALL-macOS.txt` 一致）：

```
安装（macOS）：
下载对应芯片的 dmg，挂载后把 App 拖进「应用程序」。
首次打开请右键 App →「打开」→「仍要打开」；
或在终端执行：xattr -cr "/Applications/Bilibili Downloader.app"
提示「无法验证开发者」属正常现象——本应用未做 Apple 公证，不需要 Apple ID。
数据目录：~/Library/Application Support/com.bilidler.qisato
```

## 6. 已知陷阱对照

| 陷阱 | 规避 |
|---|---|
| 漏 `--features tauri/custom-protocol` | 阶段 C 固定带上 |
| 漏 sidecar `bili-dl` | 阶段 D 固定复制并 `chmod +x`，阶段 F 单独验签 |
| universal 只合并主二进制 | 阶段 E 用 `find ... -exec file` 枚举全部 Mach-O |
| lipo 后没重签 | 严格 E → F 顺序 |
| `universal2-apple-darwin` 捷径导致 x86_64 slice 未签 | 默认不用，采用分别编译 + 手动合并 |
| `libdmg-hfsplus` 的 `koly` 结构错误 | 阶段 G 校验 + 自动降级 |
| 普通 zip 破坏符号链接 | `zip -r -y` |
| 把数据写进已签名 bundle | macOS 分支改到 Application Support |
| 产物残留 SDK 路径 | 阶段 F grep 扫描，命中即失败 |
| 试图生成 `Assets.car` / 加公证 / 用 Developer ID | 明确禁止，不做 |

## 7. 当前状态（2026-11-30 实测）

- 已落地：适配代码、容器 Dockerfile、依赖预下载脚本、WSL/Windows 入口、Linux 容器内主构建脚本、本方案文档。
- **完整构建已成功**：在 WSL 专用发行版 `bili-dl-builder` 中实测 `docker_run_exit=0`，阶段 A–H 全部 `[OK]`。
  三架构 × 两种格式共 6 个产物全部产出：
  - `bili-dl_0.1.0_macos_{arm64,x64,universal}_setup.dmg`（Zapp 生成，9.3M / 9.8M / 19M）
  - `bili-dl_0.1.0_macos_{arm64,x64,universal}_portable.zip`（8.9M / 9.4M / 18M）
  - `SHA256SUMS`（6 条，全部 `sha256sum -c` 通过）、`BUILD_REPORT.md`、`INSTALL-macOS.txt`
- 静态校验：3 个 DMG 尾部 `koly` trailer magic 正确；签名由 `rcodesign print-signature-info` 逐架构校验通过；
  universal 主二进制与 sidecar 均为 `Mach-O universal binary with 2 architectures [x86_64, arm64]`；
  产物内无 SDK 绝对路径残留。
- 全程零 Docker Hub / ghcr.io：base 本地 debootstrap，zig/SDK/Zapp 经国内源或 ghfast 加速并 SHA256 校验。
- **未验证**：本机为 Linux，无法验证 macOS 运行时行为（Gatekeeper「仍要打开」、窗口渲染、IPC、
  Intel/Apple Silicon 实机）——必须由用户人工确认。
