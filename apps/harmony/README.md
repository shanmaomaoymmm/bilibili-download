# BiliDL 鸿蒙端

在 HarmonyOS 上**本地运行桌面端那一套 Vue 界面**：不依赖 PC 上的 Web 远程服务，也不重写业务逻辑。界面照旧是 `apps/desktop/dist`，后端直接复用项目的 Rust CLI 核心 `bili-cli` + `bili-core`。

## 为什么可以直接复用 Rust 核心

项目本来就是「Rust CLI core + Tauri GUI」两层解耦结构：

- `bili-desktop` 对 `bili-cli` / `bili-core` **零 Rust 依赖**，桌面端只是把 `bili-dl` 当独立子进程启动，靠 NDJSON 事件通信（`apps/desktop/src-tauri/src/main.rs:157-274`）。
- `bili-cli` 只依赖 `bili-core`，没有 tauri、WebView 或桌面插件。
- `bili-cli/src/web.rs` 已经有一份与 Tauri 同名的命令分发表（`dispatch`），前端命令语义不需要 ArkTS 重写。

鸿蒙端不能简单 `exec` 一个 CLI 二进制（应用沙箱禁止 fork/exec 第三方可执行文件），因此把同一份 Rust 核心封成 NAPI 动态库，在 App 进程内执行：

```
ArkTS Web 组件 (Index.ets)
   │  加载 $rawfile('www/index.html') —— 桌面端 dist 的自包含版本
   ▼
tauri-bridge.js (内联在 index.html)
   │  注入 window.__TAURI_INTERNALS__，让 Vue 以为运行在 Tauri 中
   │  invoke → window.__BiliNative.invoke / 轮询 poll_result
   ▼
NativeBridge.ets (JSProxy)
   │  异步 Promise 转 __asyncKey + 轮询；事件泵回 WebView
   ▼
libbili_native.so  (packages/native, ohos-rs / napi-ohos)
   │  invoke(cmd, args_json) → NativeRuntime.invoke
   ▼
bili-cli::runtime::run_with_args / bili-cli::web::dispatch
   │  与桌面端同一套解析、下载、登录、配置、队列实现
   ▼
bili-core → B 站 API / Rust 分片下载 → 应用 filesDir
```

ArkTS 侧 `TauriBridge.ets` 现在只保留少量职责：提供应用私有目录、事件推送到 WebView、以及 `choose_download_dir` / `shutdown_app` 这类纯 GUI 命令；不再重复实现解析与下载逻辑。

## 关键实现点

- `resource://rawfile/` 协议下相对路径 JS/CSS 会被 CORS 拦截，因此 `www/index.html` 是**内联了 CSS + JS + bridge 的单文件**。`assets/` 与 `tauri-bridge.js` 只是再生成用的源文件。
- 鸿蒙 JSProxy 的 `asyncMethodList` 方法在 JS 侧返回数字句柄而非 Promise，因此 NAPI 的异步 `invoke` 在 ArkTS 侧被包成 `__asyncKey`，由 JS 轮询 `poll_result`。
- NAPI 必须用 **ohos-rs**（`napi-ohos` / `napi-derive-ohos` / `napi-build-ohos`）。普通 `napi-rs` 编出来的 `.so` 会因 `napi_set_element` 等符号与鸿蒙 N-API 不兼容而加载失败。
- `set_data_dir()` 在启动时注入 `BILI_DATA_DIR=<应用 filesDir>`；`BILI_FORCE_MERGED_MP4=0`，DASH 下载走随包 FFmpeg 的进程内合流。
- Web 远程作为软件功能保留：`NativeRuntime` 实现了 `web_remote_start` / `web_remote_stop` / `web_remote_set_enabled`，在 App 进程内 `tokio::spawn(web::serve_listener(...))`，与本地命令共用 `WebState` 和事件总线；`status/reset/save_config` 仍由 `dispatch` 处理。原始桌面 dist（`www/remote/`）由 ArkTS 在启动时复制到 `filesDir/web`，供远程浏览器加载。
- 下载目录选择使用 `@ohos.file.picker.DocumentViewPicker` 的 `FOLDER` 模式，并通过 `fileShare.persistPermission/activatePermission` 持久化授权。`file://` 目录直接交给 Rust 写；`datashare://` 文档 URI 仍写入沙箱目录，下载完成后由 `NativeBridge` 根据 `done.files` 用 `fs.copy` 复制到用户所选目录。
- `run_cli` 不再 spawn 子进程，而是在应用进程内调用 `bili_cli::runtime::run_with_args`；Reporter 的 NDJSON 事件经 `take_events()` 泵回 WebView。
- 自绘标题栏：鸿蒙电脑（2in1 / pc_all）与 Windows 版一致。`EntryAbility` 在 `loadContent` 后用 `setWindowDecorVisible(false)` / `setWindowDecorHeight(46)` / `setWindowTitleButtonVisible(false, false, false)` 隐藏系统标题栏与三键；前端 46vp 自绘标题栏在 `pointerdown` 时同步调用 `window_start_move`（ArkTS `startMoving()`），三键经 `plugin:window|minimize|toggleMaximize|close` 转发到窗口 API。手机/平板仍用系统标题栏，不受影响。

## 从桌面端 dist 再生 www/index.html

当 `apps/desktop` 前端有改动时：

1. 在 `apps/desktop` 执行 `npm run build`。
2. 把 `dist/` 内容覆盖到本目录 `entry/src/main/resources/rawfile/www/`（`assets/`、`index.html`）。
3. 按自包含方式重新内联（Python 片段）：

```python
from pathlib import Path
base = Path('entry/src/main/resources/rawfile/www')
css = next((base / 'assets').glob('*.css')).read_text(encoding='utf-8')
js = next((base / 'assets').glob('*.js')).read_text(encoding='utf-8')
br = (base / 'tauri-bridge.js').read_text(encoding='utf-8')
html = ('<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8" />'
        '<meta name="viewport" content="width=device-width, initial-scale=1.0" />'
        '<title>Bilibili Downloader</title>'
        '<style>' + css + '</style><script>' + br + '</script>'
        '<script type="module">' + js + '</script></head>'
        '<body><div id="app"></div></body></html>')
(base / 'index.html').write_text(html, encoding='utf-8')
```

4. 重新构建 NAPI / HAP（见下）。

## 构建 Rust NAPI 模块

路径中的 `<DevEco>` 例如 `C:\Program Files\Huawei\DevEco Studio`。`OHOS_NDK_HOME` 指向 `<DevEco>\sdk\default\openharmony\native`。Windows 上若路径含空格，可用 8.3 短路径（如 `C:\PROGRA~1\Huawei\DEVECO~1\...`）避免 `RUSTFLAGS` 被空格切断。

```bash
export OHOS_NDK_HOME="<DevEco>/sdk/default/openharmony/native"
export CARGO_TARGET_X86_64_UNKNOWN_LINUX_OHOS_LINKER="$OHOS_NDK_HOME/llvm/bin/clang.exe"
export CC_x86_64_unknown_linux_ohos="$OHOS_NDK_HOME/llvm/bin/clang.exe"
export AR_x86_64_unknown_linux_ohos="$OHOS_NDK_HOME/llvm/bin/llvm-ar.exe"
export RUSTFLAGS='-C link-arg=--target=x86_64-unknown-linux-ohos -C link-arg=--sysroot=<无空格的 sysroot 路径> -C link-arg=-fuse-ld=lld'

cargo build -p bili-native --release --target x86_64-unknown-linux-ohos
cp target/x86_64-unknown-linux-ohos/release/libbili_native.so \
   apps/harmony/entry/libs/x86_64/libbili_native.so
```

真机是 `aarch64-unknown-linux-ohos`，把上面 triple 和 `x86_64` 目录换成 `aarch64` / `arm64-v8a` 即可。只构建 CLI 二进制验证核心：

```bash
cargo build -p bili-cli --bin bili-dl --release --target x86_64-unknown-linux-ohos
```

FFmpeg 来自 `third_party/ffmpeg-ohos/`，由 `crates/bili-core/build.rs` 在 OHOS target 下自动加入链接路径；若该目录缺失，下载 v0.3.2 的 `ffmpeg-n9.0-ohos-{x86_64,arm64-v8a}.zip` 并解压到同名子目录即可。绑定文件 `crates/bili-core/src/ffmpeg_ohos_bindings.rs` 由 bindgen 从 `third_party/ffmpeg-ohos/ffiwrapper.h` 生成。

## 一键打包鸿蒙电脑（2in1 / arm64）

打包脚本会自动探测 DevEco Studio（`C:\Program Files\Huawei\DevEco Studio`）或独立 command-line-tools 的 `node` / `hvigor` / `sdk` 布局，无需硬编码个人路径。也可用 `BILI_HARMONY_TOOLS` 环境变量或 `--tools <dir>` 显式指定；sysroot 含空格时会自动转换为 8.3 短路径供 `RUSTFLAGS` 使用。

在仓库根目录执行：

```bash
pnpm package:harmony                 # arm64 / release / 未签名 HAP（鸿蒙电脑）
pnpm package:harmony -- --type app   # 打 .app（应用市场分发）
pnpm package:harmony -- --dry-run    # 只看执行计划，不写文件
```

脚本会依次：同步 `apps/desktop/dist` 到 `rawfile/www` 并重建内联 `index.html`（保留 `tauri-bridge.js` 与 `remote/`）→ 构建 `aarch64-unknown-linux-ohos` 的 `libbili_native.so` 并放入 `entry/libs/arm64-v8a/` → 调用 hvigor `assembleHap`（或 `assembleApp`）→ 把产物复制到 `releases/bili-dl_<版本>_harmony_pc_arm64_release_unsigned.hap`。

首次运行需要 OHOS Rust target：`rustup target add aarch64-unknown-linux-ohos`，或给脚本加 `--install-target` 自动安装。可用 `--skip-native` / `--skip-web` 跳过已完成的步骤，`--arch x86_64` 构建模拟器包，`--build-mode debug` 切调试模式。

真机/鸿蒙电脑需要签名：先设置 `HARMONY_SIGN_STORE_FILE`（.p12）、`HARMONY_SIGN_STORE_PASSWORD`、`HARMONY_SIGN_KEY_ALIAS`、`HARMONY_SIGN_KEY_PASSWORD`、`HARMONY_SIGN_CERT`（.cer）、`HARMONY_SIGN_PROFILE`（.p7b），再执行 `pnpm package:harmony -- --sign`。脚本会临时把签名材料注入 `build-profile.json5`，构建结束后自动恢复原文件。

安装到鸿蒙电脑（脚本结束时会打印完整命令）：

```bash
hdc list targets
hdc -t <设备ID> app install -r releases/bili-dl_<版本>_harmony_pc_arm64_release_unsigned.hap
```

## 构建与运行到模拟器

```bash
export DEVECO_SDK_HOME="<DevEco>/sdk"
export NODE_HOME="<DevEco>/tools/node"
cd apps/harmony
"<DevEco>/tools/node/node.exe" "<DevEco>/tools/hvigor/bin/hvigorw.js" \
  --mode module -p product=default assembleHap --no-daemon

HDC="<DevEco>/sdk/default/openharmony/toolchains/hdc.exe"
"$HDC" -t 127.0.0.1:5555 app install -r \
  'entry/build/default/outputs/default/entry-default-unsigned.hap'
"$HDC" -t 127.0.0.1:5555 shell aa start -a EntryAbility -b com.bilidler.harmony
```

HAP 未配置签名，模拟器可直接安装；真机需在 `build-profile.json5` 配置 signingConfigs。

## 调试功能（构建期可控）

调试能力由 `ets/service/DebugConfig.ets` 统一控制，按构建模式自动切换：

| 构建方式 | WebView/CDP | 页面调试面板 |
| --- | --- | --- |
| `--build-mode debug` | 开启 | 开启 |
| `--build-mode release`（默认） | 关闭 | 关闭 |
| release + `--web-debug` | 开启 | 关闭 |
| release + `--debug-panel` | 关闭 | 开启 |
| release + `--web-debug --debug-panel` | 开启 | 开启 |

```bash
pnpm package:harmony -- --build-mode debug                 # 调试 HAP
pnpm package:harmony -- --web-debug --debug-panel          # release 包临时排障
```

页面调试面板位于左上角标题栏下方，点击「调试信息」展开，显示构建模式、CDP 状态、应用数据目录以及桥接命令/错误/事件计数；只汇总计数和路径，不打印 Cookie 等鉴权参数。`NativeBridge` 在 debug 模式下会把命令名与失败原因写入 hilog（tag `BiliDL-Debug`）。打包脚本会在构建前临时打开对应开关，结束后恢复 `DebugConfig.ets` 原文件，正式包不会带调试入口。

### 使用 CDP 调试 / 自动化

debug 模式（或 release + `--web-debug`）下 ArkWeb 会开启 DevTools/CDP，可以用 Chrome DevTools Protocol 直接驱动 WebView 里的 Vue 页面。

```bash
HDC="<DevEco>/sdk/default/openharmony/toolchains/hdc.exe"

# 1. 找到 ArkWeb 的 domain socket，末尾是应用进程号（重启后会变）
"$HDC" -t 127.0.0.1:5555 shell 'cat /proc/net/unix | grep devtools'

# 2. 转发到本机端口
"$HDC" -t 127.0.0.1:5555 fport tcp:9222 localabstract:webview_devtools_remote_<PID>
"$HDC" -t 127.0.0.1:5555 fport ls

# 3. Chrome 打开 chrome://inspect/#devices，Configure 填 localhost:9222
```

连接后可用任意 CDP 客户端（Playwright `connectOverCDP`、Chrome DevTools）在页面上下文里直接调桥，例如：

```js
await page.evaluate(() => window.__TAURI_INTERNALS__.invoke('web_remote_status', {}));
```

这比模拟点击稳定得多。注意：CDP 只能控制 WebView 页面；`DocumentViewPicker` 这类 ArkTS 原生弹窗仍需 `hdc shell uitest uiInput click <x> <y>` 操作。模拟器截图用 `snapshot_display -f /data/local/tmp/screen.jpeg` 再 `hdc file recv`。

## 已知取舍

- 业务命令已全部走 Rust CLI 核心：视频/UP 主/合集/视频列表解析、扫码登录、WebAuthn、配置、历史、下载队列均由 `bili-cli` 实现，不再是 ArkTS 中性桩。
- Web 远程已启用并实测：设置用户名/密码后调用 `web_remote_start`，`/api/session`、`/api/login`、`/api/invoke` 与 `/assets/*.js` 均返回 200。端口默认 2636，远程浏览器需能访问鸿蒙设备的局域网 IP。
- FFmpeg：使用 `Sirius-Ji/ffmpeg-for-HarmonyOS` v0.3.2 的 LGPL 预编译库，放在 `entry/libs/x86_64` 与 `entry/libs/arm64-v8a`。Rust 侧通过 `#[cfg(target_env = "ohos")]` 的 libav* FFI 在进程内 stream-copy 合流（不 fork/exec）。已实测下载事件包含 `stage=video/audio/merge` 且 `cli-done code=0`。高清晰度仍需登录态 Cookie。
- `open_video_file` / `open_user_space` / `show_in_folder` 等依赖桌面 shell 的命令在鸿蒙端返回中性值。
- 默认下载目录为 `filesDir/download`；用户可通过设置页“下载目录”选择系统目录。选择结果会同步写入 Rust 的 `config.json`（`downloadDir` + `downloadDirUri`），重启后由 `fileShare.activatePermission` 恢复授权。文档 URI 无法直接写盘，会先写沙箱再流式复制到所选目录；`file://docs/...` 必须先剥掉 scheme+authority 变成纯路径，且打开目标文件要用 `READ_WRITE`（单独 `WRITE_ONLY` 会被拒绝）。
- `fileIo.mkdirSync(path, true)` 在目录已存在时会抛 `File exists`，因此资源目录初始化统一走 `ensureDir()` 容错，否则 Web 远程静态资源复制会整体跳过。
