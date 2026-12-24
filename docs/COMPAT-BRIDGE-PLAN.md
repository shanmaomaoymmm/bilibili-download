# 统一兼容版实施方案（照鸿蒙模式）

> 状态：**已实施；x86 包已在 XP / Vista x64 / Win7 x64 三系统实测通过，x64 包已在 Vista x64 / Win7 x64 复验通过**。
> 目标：XP / Vista / Win7 共用一个兼容版内核与一条打包链路，窗口交系统窗口管理器、不自绘。
>
> 实施补充：XP 上 tokio/mio 的 Winsock 路径会触发 `WSAEPROTONOSUPPORT(10041)` /
> `WSAEINVAL(10022)`，因此 compat 本机服务改用 `std::net::TcpListener` 阻塞线程
> （`crates/bili-cli/src/compat_http.rs`），命令仍复用 `NativeRuntime` 与 tokio runtime。
>
> 出站 HTTPS 补充（2026-12-17）：reqwest/hyper 的 socket2 建 socket 同样在 XP/Vista 报
> `WSAEINVAL(10022)`，导致解析链接/下载 API 失败。老系统（Windows build < 7600）改用
> `crates/bili-cli/src/legacy_http.rs` 的 `std::net::TcpStream` + rustls 同步 GET
> （按 build 号切换，Win7+ 与通用版仍走 reqwest），XP 实机解析链接 5/5 通过。

## 1. 为什么照鸿蒙，而不是照 Web 远程

鸿蒙版（`apps/harmony`）解决的本质问题是：**同一份 Vue dist，在不跑 Tauri 的环境里，让前端以为自己还在 Tauri**。手段是三件套：

1. `tauri-bridge.js` 在 Vue 脚本执行前注入，伪造 `__TAURI_INTERNALS__` / `__TAURI__`；
2. 所有 `invoke` 改道到 `window.__BiliNative.invoke(payload)`，异步命令用 `__asyncKey` + `poll_result` 轮询；
3. 后端就是 Rust CLI 核心，事件经 `__biliEmit` 泵回页面。**完全不经过本机 HTTP 登录页。**

这正好绕开 Web 远程那套 WebGate 登录、`/api/session`、`--serve-local` 免密会话等一大堆改动——那些是上一版方案的痛点。

### 分层照搬的边界

| 层 | 鸿蒙（嵌入式 WebView） | 兼容版（Supermium 独立进程） | 能否照搬 |
| --- | --- | --- | --- |
| 前端桥协议 | `tauri-bridge.js` 逐字复用 | 同一个脚本，只把 `nativeInvoke` 从同步调 JSProxy 改成 fetch 本机端点 | ✅ 近乎逐字 |
| 事件泵 | `setInterval` 调 NAPI `takeEvents()` → `__biliEmit` | `EventSource('/api/events')` → `__biliEmit` | ✅ 同形 |
| 业务后端 | NAPI `.so` 进程内 `invoke` | CLI 本机回环 HTTP `invoke` | ⚠️ 换通道，不改语义 |
| 承载窗口 | ArkWeb 嵌入组件 | 标准 Win32 `WS_OVERLAPPEDWINDOW` 外壳 + 嵌入 Supermium `--app=` 窗口 | ✅ 标题栏/按钮由系统 WM 绘制 |

**关键约束**：前端 `IS_HARMONY`（`bridge.ts:15`）会因注入 `__BiliNative` 自动置 true，从而 `nativeDecorations=true`、`PLATFORM_OPAQUE=true`，`<TitleBar>` 不渲染。但 Supermium 的 `--app=` 窗口自身会用 Chromium Views 画一条浅蓝扁平标题栏（与记事本的 Aero 原生标题栏明显不同），所以仅靠前端设置不够。launcher 现在创建一个标准 Win32 `WS_OVERLAPPEDWINDOW`，把 Supermium 窗口改成子窗口并上移隐藏其自绘标题栏——真正由系统 WM 绘制标题栏、按钮、边框与缩放。外壳还会：

- 用包内 `app.ico`（传统 BMP 格式，XP 不识别主项目的 PNG 压缩 ICO）通过 `WM_SETICON` 设置标题栏与任务栏图标；
- `TOP_GAP=8` 与 `CAP_PAD=2` 只用于把 Chromium 自绘标题栏完全移出可视区并把外阴影留在可视区外；**不能增大该值，否则会把自绘标题栏重新露出来**。可见留白改由 `compat-bridge.js` 注入的 `.app-shell.native-decorations > .body { padding-top: 24px }` 提供，三端实测标题栏与内容卡片之间有清晰间隙；
- 在 XP 上给本机 URL 加 `?bili-xp=1`，桥脚本据此把页面大字号与 `--font-display` 切到黑体（SimHei），避免 XP 回退到宋体后大字发虚；
- 通过 `RtlGetVersion` 识别 Windows 10+，启动前提示当前是兼容版并建议改用通用版；XP/Vista/Win7 不提示。

## 2. 目标运行形态

```
用户双击 bili-desktop.exe (C launcher, 无 CRT: /NODEFAULTLIB + /ENTRY:compat_main)
  ├─ 启动 bili-dl.exe --serve-local --port-file <path>
  │    → 只绑 127.0.0.1，随机端口，无鉴权，端口写入文件
  └─ 轮询端口文件 → 启动 Supermium\chrome.exe
       --app=http://127.0.0.1:<port>/
       --user-data-dir=<包内可写目录> --no-sandbox --disable-gpu
       → 页面加载内联了 compat-bridge.js 的 dist/index.html
       → invoke 走 fetch('/api/compat/invoke')，事件走 SSE /api/events
  launcher 创建标准 Win32 窗口 → 按进程 ID 找到 Supermium app 窗口
       → 改为子窗口并上移隐藏 Chromium 自绘标题栏
       → 系统 WM 绘制标题栏/按钮/边框，WM_SIZE 同步子窗口尺寸
       → WM_SETICON 设置 app.ico，标题栏下留 8px 空白；XP 时 URL 附 ?bili-xp=1
  launcher 消息循环直到原生窗口关闭或浏览器退出 → 结束 CLI 进程
```

一个 `wincompat` 代码分支、两个架构产物（XP 是 32 位，无法合成单 exe）：
- `bili-dl_<ver>_wincompat_x86_portable.zip` → XP / Vista / Win7 的 32 位系统
- `bili-dl_<ver>_wincompat_x64_portable.zip` → Vista / Win7 的 64 位系统

## 3. 前端桥脚本（compat-bridge.js）

从 `apps/harmony/entry/src/main/resources/rawfile/www/tauri-bridge.js` 派生，**只改 3 处**：

1. `nativeInvoke(payload)`：`window.__BiliNative.invoke(payload)` 同步返回 JSON 字符串 → 改为
   `fetch('/api/compat/invoke', {method:'POST', body:payload}).then(finish)`。
   本机端点返回与鸿蒙 NAPI 完全一致的信封 `{ok:true,data}` / `{ok:false,error}`，`finish()` 不用改。
2. `asyncInvoke()` 里的 `poll_result` 同样改走上面的 fetch（它本来就在 Promise 链里，无感）。
3. window 命令（`window_start_move` / `minimize` / `toggleMaximize` / `isMaximized`）：
   compat 走原生装饰，前端不渲染自绘标题栏，这些不会被调用；保留空实现即可。
   另补 `system_accent_color` 返回 `undefined`（照鸿蒙 `TauriBridge.dispatch`），避免平台识别改动后触发报错。

新增事件泵（脚本尾部）：

```js
const es = new EventSource('/api/events');
es.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);        // { event, payload }
  if (msg.event) window.__biliEmit(msg.event, JSON.stringify(msg.payload));
});
```

`plugin:event|listen/unlisten`、`transformCallback`、事件表、`__TAURI_EVENT_PLUGIN_INTERNALS__` 全部照搬，不改。

### 前端微小改动（bridge.ts，约 3 行）

 compat 也注入 `__BiliNative`，`IS_HARMONY=true` 会让平台标签显示「HarmonyOS」。加一个区分标志：

```ts
export const IS_COMPAT = IS_HARMONY && typeof (window as any).__BILI_COMPAT__ !== 'undefined';
export const OS_PLATFORM: OsPlatform = IS_HARMONY
  ? (IS_COMPAT ? 'windows' : 'harmony')
  : /* 其余分支不变 */;
```

`nativeDecorations` 初始值保持 `OS_PLATFORM === 'linux' || IS_HARMONY`（`useAppState.ts:127`），compat 仍为 true，不自绘标题栏。`supportsAccent` 因平台变 windows 而置 true，靠上面补的 `system_accent_color` 空实现兜底。

## 4. CLI 改动（crates/bili-cli）

### 4.1 本机无鉴权服务

- `runtime.rs`：新增全局参数 `--serve-local`（与 `--serve` 互斥）、`--port-file <path>`。
- `web.rs`：
  - `bind_web_listener` 增加 local 变体：绑 `127.0.0.1`，端口 0 时让 OS 分配真随机端口（不改现有 `serve()` 的 0→2636 行为）。
  - 新增 `WebState.local_only: bool`；`authorized()` 在 `local_only` 时短路为 true。
  - 新增端点 `POST /api/compat/invoke`：入参 JSON 字符串信封 `{cmd,args}`，内部调现成的 `state.invoke(cmd, &args)`，包成 `{ok:true,data}` / `{ok:false,error}` 返回。**只此一个端点绕过鉴权**，其余 `/api/setup` `/api/login` 等在 local 模式不作为入口。
  - 启动后把实际端口写入 `--port-file` 指定文件；`serve_listener` 已支持关闭信号，launcher 退出时可优雅停止。
- 静态资源：`web_dir()` 已指向包内 `web/`，`fallback(static_handler)` 直接可用，无需改。

> 安全：只绑回环 + 随机端口；本机任意进程仍可访问是残余风险，用随机端口缓解。如要求更强隔离，后续可加 launcher↔CLI 随机 token（本轮不做）。

### 4.2 XP CLI 修复（复用 Win7 的 PE patch 机制，扩展覆盖 Vista+ 层）

用户指出：XP 的 `0xC0000139`（入口点未找到）与当初 Win7 是**同源问题**——Rust ≥ 1.78 的 std 静态导入了高版本系统 API，加载器在 IAT 阶段找不到入口点，业务代码根本没机会执行。现有兼容版已用 `scripts/win7-compat/patch_pe.py` 的「构建后导入表字符串原地改写 + shim DLL」解决 Win7。这套机制不改 Rust 源码、不降工具链，**可直接复用**；XP 只是需要的覆盖面更大。

**为什么现有 patch 在 XP 上仍失败**（实测 x86 `bili-dl.exe` 导入表，非推测）：

- 现有 patch 只覆盖 **Win8+** 层：`bcryptprimitives.dll`→`bili_compat.dll`、`api-ms-win-core-synch-l1-2-0.dll`→`bili_compat.dll`、`combase.dll`→`ole32.dll`、`GetSystemTimePreciseAsFileTime`→`GetSystemTimeAsFileTime`。`patch_pe.py --check` 显示 x86 包已套用、无需再改。
- XP(5.1) 比 Win7(6.1) 多缺一整层 **Vista+ API**，现有映射表没覆盖，实测缺：
  - **可原地改名降级**（长度相同/更短，无栈签名风险）：`FlsAlloc/FlsFree/FlsGetValue/FlsSetValue` → `TlsAlloc/TlsFree/TlsGetValue/TlsSetValue`（Rust 不用纤程，语义等价）。
  - **需 shim 提供等价导出**：`InitializeCriticalSectionEx`、`GetFinalPathNameByHandleW`、`GetFileInformationByHandleEx`、`SetFileInformationByHandle`、`SetFileCompletionNotificationModes`、`GetQueuedCompletionStatusEx`、`SetThreadStackGuarantee`(no-op)、`SHGetKnownFolderPath`→`SHGetFolderPathW`、`bcrypt.dll!BCryptGenRandom`→`RtlGenRandom`。
- **最隐蔽的坑**：现有 `bili_compat.dll` 自身导入了 `InitializeConditionVariable` / `WakeConditionVariable` / `WakeAllConditionVariable` / `SleepConditionVariableCS` / `Fls*`（全是 Vista+）。XP 加载 shim 时就会因这些入口点失败，连带主程序崩溃。**XP 版 shim 必须用 XP 原生原语（`CRITICAL_SECTION` + `Sleep`/`Event`）重写 `WaitOnAddress` 系列，不能依赖条件变量**，且 `_WIN32_WINNT` 设为 `0x0501`。

**实施**（仍走原地改写框架，与 Win7 共用 patch 脚本与打包分支）：

1. `patch_pe.py` 扩展 `FUNC_RENAMES`（Fls*→Tls* 原名改写）与 `DLL_RENAMES`；需 shim 的函数名映射到 XP shim 导出的同长/更短名字。
2. 新增 `bili_compat_xp.c`：XP 专用 shim，实现上述等价函数 + `CRITICAL_SECTION` 版 `WaitOnAddress`；`bili_compat.def` 增加对应导出。
3. PE `MajorSubsystemVersion` / `MajorOperatingSystemVersion` 6.0 → 5.1（`0x0501`）作保险（XP loader 对子系统版本较宽松，主因仍是 IAT 入口点）。
4. 打包时：x86 CLI 跑扩展 patch + XP shim；x64（Win7）沿用现有 patch + 现有 shim。
5. 在 XP 虚拟机验证 `bili-dl.exe --version`，通过后验完整界面与下载。

这样 XP 从「暂缓风险」变为「同一机制的扩展工作量」，不再是独立硬骨头。

## 5. 打包链路（scripts/compat）

新增 `scripts/compat/`，替代 `scripts/win7-compat` 的 GUI 构建部分：

| 文件 | 职责 |
| --- | --- |
| `build-compat.mjs` | 统一组装：构建同一份桌面 Vue dist + PE-patched CLI + Supermium + launcher + `compat-bridge.js`；产出 `wincompat_{x64,x86}` 的绿色版 zip 与 NSIS exe / MSI 安装版。不再下载 WebView2 CAB、不再构建 Tauri GUI。 |
| `config.mjs` | Supermium 150 下载地址、x86 SHA256（`00677d17…2bc5`）、x64 SHA256（`50498112…a007`）、缓存路径、架构映射。 |
| `compat-bridge.js` | 见第 3 节，构建时内联进 `web/index.html`。 |
| `launcher.c` | C 启动器，无 CRT（`/NODEFAULTLIB /ENTRY:compat_main /GS-`），PE 版本降到 5.1；拉起 CLI + Supermium、轮询端口、创建标准 Win32 外壳隐藏 Chromium 自绘标题栏、设置 `app.ico` 图标、标题栏下留白、XP 标记 URL、生命周期联动。 |
| `app.ico` | 由主项目 32×32 PNG 生成的传统 BMP 格式 ICO（16/32/48），供 XP/Vista/Win7 原生外壳使用；主项目 `icon.ico` 的 PNG 压缩图标 XP 无法识别。 |
| `compat-bridge.js` | 伪 Tauri IPC 桥；XP 标记下注入黑体样式，覆盖大字号标题与 `--font-display`。 |

桥注入方式：把 `compat-bridge.js` 复制到 `web/`，并在 `index.html` 的 Vue 模块脚本前插入 `<script src="/compat-bridge.js">`。compat 通过 `http://127.0.0.1` 加载，不存在 `file://` 的 CORS 限制，因此不做鸿蒙那样的单文件内联。

`package.json` 增加 `package:compat` / `package:compat:installers`（保留 `package:winlegacy*` 作回退参考）；`scripts/package-all.mjs` 与 `docs/PACKAGING.md` 同步步骤名、依赖说明、产物命名。安装版使用通用模块 `scripts/windows-installer.mjs`：NSIS 与 WiX MSI 从同一份绿色包内容生成，统一安装到 `%LOCALAPPDATA%\bilidler`。

## 6. 许可证

`THIRD_PARTY_NOTICES.md` 补 Supermium / Chromium（BSD 风格）与 Legacy Software Corporation 声明；桌面与鸿蒙包现成的 FFmpeg LGPL/MIT 声明继续随包分发。MPL-2.0 主许可证不变。

## 7. 分阶段实施与验证

1. **阶段 A — 后端本机服务（已完成）**：`runtime.rs` / `web.rs` 加 `--serve-local` 与 `/api/compat/invoke`；XP 实测发现 tokio/mio Winsock 不兼容后，增加 `compat_http.rs` 的 `std::net` 服务后端，XP 上成功分配随机端口。
2. **阶段 B — 桥脚本 + 前端（已完成）**：生成 `compat-bridge.js`，`bridge.ts` 加 `IS_COMPAT`；注入后前端完整渲染、平台显示为 Windows、不渲染自绘标题栏。
3. **阶段 C — launcher + 打包（已完成）**：无 CRT launcher、`build-compat.mjs`、XP PE patch 与 `bx.dll` 均已落地；`releases/bili-dl_<ver>_wincompat_{x86,x64}_portable.zip` 两个绿色包与对应 NSIS exe / MSI 安装版均已纳入打包链路。
4. **阶段 D — 虚拟机验证（已完成）**：
   - XP（x86 包）：✅ `bili-dl.exe --version`、`--serve-local`、完整 GUI、系统原生装饰均实测通过。
   - Vista x64（x86 包 / x64 包）：✅ CLI、本机服务、完整 GUI、系统原生装饰均实测通过。
   - Win7 x64（x86 包 / x64 包）：✅ CLI、本机服务、完整 GUI、系统原生装饰均实测通过。
   - **窗口装饰复核**：最初仅凭缩略图误判为原生装饰；用记事本逐系统对照后发现 Supermium `--app=` 是 Chromium 自绘扁平标题栏。现改为 launcher 创建标准 Win32 外壳并隐藏浏览器自绘标题栏，XP / Vista / Win7 实测标题栏与系统记事本一致，单标题栏、无黑边、界面无裁剪。
   - **细节复核（第二轮）**：三端放大截图确认标题栏显示蓝底下载箭头图标（`app.ico`）、标题栏与页面内容之间有 8px 留白；XP 的页面大字已切换为黑体，无宋体衬线发虚。
   - **全功能命令测试（10 项）**：宿主 Win11 10/10；Win7 10/10（含真实网络 `inspect_video`）；XP 10/10、Vista 10/10。`inspect_video` 早期在 XP/Vista 因 reqwest/tokio 的 socket2 报 WSAEINVAL(10022) 失败，已由 `legacy_http.rs`（std::net + rustls，仅老系统启用）修复，XP 实机连跑 5 次解析成功；原始输出 `.deps-cache/vm-test/xpdiag/diag-loop.txt`。其余 `app_platform` / `ffmpeg_version` / `read_config` / `read_gui_config` / `max_download_cache_mb` / `auth_status` / `cli_status` / `web_remote_status` / `list_inspect_history` 三端全部通过。原始输出见 `.deps-cache/vm-test/{full-out-host,xp-full-out,vista-full-out,win7-full-out}.txt`。
5. **阶段 E — 文档与清理（已完成）**：PACKAGING.md、THIRD_PARTY_NOTICES.md、package-all 已同步；`pnpm typecheck` 在干净检出下也可通过（根脚本先构建 `@bili/core`）；旧 `winlegacy` 产物与 WebView2 CAB 依赖不再作为主线。

## 8. 待确认 / 风险清单

- **窗口形态**：Supermium `--app=` 只是无地址栏的浏览器应用窗口，自身仍画 Chromium 风格标题栏；现由 launcher 的标准 Win32 外壳接管，系统 WM 负责装饰。若你希望连"应用窗口"都不要、直接用普通浏览器标签页，需另行确认（本方案按外壳 + `--app=` 做）。
- **XP CLI**：与 Win7 同源、复用 PE patch 机制；扩展 `bx.dll` 后 `--version` 与完整 GUI 均已在 XP 实测通过（关键缺失导出是 `CoTaskMemFree`，已补为 `ole32.CoTaskMemFree` forwarder）。
- **平台标签**：compat 显示为 Windows（`IS_COMPAT`），About 页平台图标沿用 windows。
- **安全**：本机回环无鉴权 + 随机端口；如需 token 隔离追加工作量。
- **目录约定**：安装/解压目录仍统一 `bilidler`，包名规则不变（见项目长期约定）。
