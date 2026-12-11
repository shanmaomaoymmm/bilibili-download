# 桌面端（GUI）设计与实现

本文记录 Tauri + Vue 桌面端的架构、登录、数据持久化、三类解析交互与样式体系。CLI / core 的下载链路与踩坑记录见 [DESIGN.md](./DESIGN.md)，编码选型调研见 [CDP-CODEC-REPORT.md](./CDP-CODEC-REPORT.md)。

## 1. 定位与边界

桌面端不是另一套下载器，而是 CLI 的一层外壳：

- **业务逻辑复用 core**：解析、登录、调度都在 `@bili/core`；CLI 把它们暴露成子命令，GUI 通过 Tauri 命令以 `--json`（NDJSON）方式调用。GUI 里没有第二份 HTTP / WBI 签名 / 下载实现。
- **GUI 独有的数据**：解析历史与下载队列存在本地 SQLite，**CLI 不读写**这两张表（历史对命令行意义不大）。
- **状态仍落在项目目录**：配置、Cookie、状态、SQLite 都在 `data/`，不写 `%APPDATA__`；整个项目目录拷走即可用。
- 视觉目标：Windows 11 Fluent / Mica，自定义标题栏、浅色/深色主题。
- 应用标识：`productName = "Bilibili Downloader"`、`identifier = "com.bilidler.qisato"`；窗口标题与自定义标题栏品牌文字同为 `Bilibili Downloader`。
- 应用图标：取自 `fluentui-emoji` 的 `flat/down-arrow.svg`（蓝色圆角方块 + 白色向下箭头），用 `tauri icon` 从该 SVG 生成全平台图标（PNG / ICO / ICNS / StoreLogo / Android / iOS）到 `src-tauri/icons/`；窗口左上角的品牌图标使用 `src/assets/app-icon.png`，为 `icons/icon.png`（512×512）的副本，与普通 DPI / 高分屏下的界面显示尺寸匹配，避免放大后发糊。

## 2. 技术栈与目录

| 层 | 技术 | 职责 |
|---|---|---|
| 界面 | Vue 3 + TypeScript + Vite | 组件、交互、状态（单一 composable） |
| 桥接 | Tauri 2（Rust） | 调用 CLI、管理子进程、读写 SQLite、打开浏览器 |
| 业务 | `crates/bili-cli` + `crates/bili-core` | 解析、登录、下载（Rust，与终端共用） |
| 存储 | rusqlite（bundled SQLite） | `inspect_history` / `download_queue` |

**运行模型与产物一致性（必须遵守）**：GUI 本身不实现业务逻辑，所有解析/登录/下载都由 Tauri 命令拉起 Rust CLI 可执行文件 `bili-dl`（NDJSON 事件流）完成。CLI 源码在 `crates/bili-cli`，复用 `crates/bili-core` 的下载/合成能力；不再依赖 Node.js 或 `packages/*/dist`。

- `pnpm dev:gui` / `pnpm --filter @bili/desktop tauri dev`：`beforeDevCommand` 已串入 `cargo build -p bili-cli && pnpm dev`，每次启动自动重编 Rust CLI。
- `pnpm --filter @bili/desktop dev`：仅 Vite 前端预览，不启动 Tauri，也不重编 CLI。
- 旧 TypeScript CLI 已完整备份到 `backup/cli-ts-0.1.0/` 与 git 标签 `pre-rust-cli`，仅作回滚参考，不参与构建。

```
apps/desktop/
├── src/
│   ├── App.vue                     # 根组件：引入 SCSS、挂载登录弹窗
│   ├── main.ts
│   ├── composables/useAppState.ts  # 全局状态与全部业务动作（核心）
│   ├── constants.ts / types.ts
│   ├── styles/
│   │   ├── _tokens.scss            # CSS 变量 + Sass 变量/mixin
│   │   ├── fluent.scss             # 全局重置 + 跨组件控件
│   │   └── layout.scss             # 跨组件布局
│   └── components/
│       ├── TitleBar.vue / NavPane.vue / QueuePage.vue
│       ├── SettingsPage.vue / ToastMessage.vue / LoginDialog.vue
│       ├── FluentIcon.vue           # 官方 Fluent System Icons 适配层
│       └── download/
│           ├── DownloadPage.vue    # 方式切换 + 两阶段路由
│           ├── BvParsePanel.vue    # 解析前：输入框 + 全局历史
│           ├── BvResultView.vue    # 视频解析后：分 P 列表
│           ├── ListResultView.vue  # UP 主 / 合集解析后容器
│           ├── ListInfoCard.vue    # 信息卡（头像/封面）
│           ├── ListItemCard.vue    # 列表项（封面 + 分 P 下拉）
│           ├── VideoInfoCard.vue / PagesCard.vue / BatchCard.vue
│           ├── QueueMiniCard.vue / QuickDownload.vue
└── src-tauri/src/main.rs           # 所有 Tauri 命令与 SQLite
```

## 3. 分层与事件流

```
Vue 组件 ──► useAppState ──invoke──► Tauri 命令 ──┬─► CLI (--json, NDJSON)
     ▲            │                             └─► SQLite (data/app.sqlite)
     │            └─listen──── cli-line / cli-done 事件 ◄── CLI 子进程 stdout
     └──────────────── invoke 返回（解析结果 / 登录态 / 历史 / 队列）
```

- 下载类动作调用 `run_cli`，CLI 每输出一行由 Rust emit `cli-line`，前端 `handleCliLine` 转成日志/进度；子进程结束 emit `cli-done`。
- CLI 在 `--json` 模式**附加**三类事件（终端模式静默，命令参数与类型判断不变）：`plan`（解析完成后，每个分 P 一项：`bvid/page/title/pic/file/relPath/owner/source/collectionName/collectionKind/index`，封面统一用视频主封面，并携带 UP 主、来源类型与相对下载根的路径）、`item`（单个分 P 完成：`bvid/page/file/status`）与 `progress-item`（单个分 P 进度：`bvid/page/file/percent/stage`）。GUI 据此把任务队列展开成「每个视频文件一行」，并逐行更新状态与进度条。`progress-item` 的 `stage` 除 `video/audio/merge` 外，每个分 P 在解析播放地址/连接 CDN 之前还会先发一条 `stage=connect, percent=0`，GUI 据此把该行标为 `connecting`（连接中），与真正等待调度的 `queued`（排队中）区分；收到带字节进度的事件后再转为 `running`。收藏集下载同样发该事件。
- 解析、登录、历史/队列是**同步请求-响应式**命令，直接 `invoke` 拿返回值，不走事件流。
- `run_cli` 在 Windows 用 `CREATE_NO_WINDOW` 启动，避免额外弹出控制台；**同一时刻只允许一个子进程**，但不是「新启动 kill 旧的」——新任务进入队列排队，由调度器在当前任务结束后接上（见 3.1）。取消走 `cancel_cli`，Rust 侧轮询 `try_wait` 而不是持锁阻塞。

### 3.1 职责边界：下载页只发起，任务队列负责管理

**下载与任务队列必须保持功能独立、不互相耦合。** 下载页只负责「解析 → 选择 → 发起下载」，发起之后如何处理任务它一概不再过问；任务的运行与管理是任务队列页的唯一职责。

| 职责 | 下载页（`download/*`） | 任务队列页（`QueuePage.vue`） |
|---|---|---|
| 解析、选择、点「下载」 | ✅ 通过 `launchDownload()` 生成任务即结束 | — |
| 运行状态 / 进度 / 日志 | ❌ 不读取、不展示、不据此决策 | ✅ 独占展示 |
| 暂停 / 继续 / 重新下载 / 删除 / 批量 | ❌ 一律不提供入口 | ✅ 独占管理（`pauseTask` / `resumeTask` / `redownloadTask` / `deleteTasks`） |
| 停止当前下载 | ❌ **不提供「停止」按钮**（已移除 `stopDownload`） | ✅ 由「暂停」经 `cancel_cli` 终止当前进程 |

落地约束（改动时务必遵守）：

- **下载页不得因 `running` 让任何下载按钮变灰，也不得拦截用户连续发起。** 下载按钮的禁用条件只与「当前项是否被选中 / 是否选了分 P」有关（`ListItemCard` / `PagesCard` / `BatchCard`），与是否有任务在跑无关。「发起下载后就地管理/停止任务」属于越俎代庖。
- **连续发起 = 排队，不是拒绝、不是打断。** `launchDownload()` 发现已有任务在跑（`running`），就把新任务标为 `queued` 入队并提示「已加入下载队列」，不启动、不 kill 当前任务；新任务 `unshift` 到顶部展示。
- **调度集中在一个调度器**：`pumpQueue()` 是唯一的任务启动闸门，仅在无运行任务时取最早的 `queued`（数组倒序第一个）启动，保证 FIFO 且一次只跑一个 CLI 进程。它由任务结束（`done` / `error`）、进程异常退出（`cli-done`）、暂停当前任务、删除当前任务等处调用；`running` + `activeRunId` 只是调度器内部标志，不是 UI 交互依据。
- **队列页的「继续 / 重新下载」同样走排队**：有任务在跑时不拒绝，改为标 `queued` 等待 `pumpQueue()` 接上。
- 两页仅通过「任务」这条数据（`tasks` + Tauri 的 `download_queue` 表）解耦：下载页只写入新任务，队列页读写任务状态。

## 4. Tauri 命令清单

定义在 `src-tauri/src/main.rs`，统一在 `generate_handler!` 注册。

| 命令 | 参数 | 作用 |
|---|---|---|
| `run_cli` | `args: string[]`, `run_id` | 启动 CLI `--json`，逐行 emit `cli-line`，结束 emit `cli-done`；一次一个子进程，多任务由前端排队（见 3.1） |
| `cancel_cli` | — | 终止当前 CLI 子进程 |
| `read_config` / `save_config` | `value?` | 读写 `data/config.json`；首次缺失时委托 CLI 生成默认配置，避免默认值漂移。默认下载目录由 Rust `dirs::download_dir()`（Windows 跟随 OneDrive 重定向）在 config 生成时一次性写入，之后前端只读配置、不再动态探测；已有配置不变 |
| `choose_download_dir` | — | 弹出系统文件夹选择框，返回选中的目录；取消返回 null，由前端写 config |
| `choose_image_file` | — | 弹出图片选择框，返回收藏集分享二维码路径；Web 远程模式返回 null |
| `decode_collection_qr` | `path` | 调用 CLI `qr-decode --json`，把本地二维码图片解码成分享链接文本；GUI 拿到链接后填回输入框并直接发起解析，用户能看到真实链接。Web 远程 / 鸿蒙模式隐藏二维码按钮 |
| `max_download_cache_mb` | — | 用 `sysinfo` 读系统物理内存的 20%，返回下载缓存可填上限（MB），供设置页数字输入校验 |
| `cache_cover` | `url: string` | 下载封面到项目 `data/cache/covers`（FNV-1a 命名），命中直接读缓存，返回 `data:image/jpeg;base64,...`；失败返回空串由前端回退原 URL。前端 `useImageCache` 做内存级去重 |
| `open_video_file` | `dir`, `rel` | 用系统默认程序打开已下载视频/图片：`dir` 为下载根目录，`rel` 为相对根路径（含集合子目录）；拼路径前把 `rel` 的 `/` 规范化为平台原生分隔符，校验文件存在 |
| `show_in_folder` | `dir`, `rel` | 在资源管理器中打开所在目录并选中文件（Windows `explorer /select,`、macOS `open -R`、Linux 打开父目录）；同样规范化 `rel` 分隔符 |
| `system_accent_color` | — | 读取 Windows 当前强调色（Explorer `AccentColorMenu`，DWM `AccentColor` 兜底），ABGR DWORD 转 `#RRGGBB`；非 Windows 返回 null |
| `cli_path` | — | 返回 Rust CLI 可执行文件 `bili-dl` 路径（设置页展示） |
| `inspect_video` | `target`, `kind?`, `request_id?` | 异步启动 `info --kind <选项卡类型> --json`，子进程 NDJSON 逐行通过 `inspect-line` 事件转发；命令不占 Tauri 主线程。kind 为 video/user/season/series/collection 之一。collection 由 CLI 解析分享链接/二维码/ID 后返回 `InspectCollection` |
| `cancel_inspect` | `request_id?` | 按 request_id 取消指定（或当前）解析子进程；前端活动超时时调用，与下载进程互不干扰 |
| `list_inspect_history` | `limit?` | 读取解析历史（按时间倒序） |
| `push_inspect_history` | `HistoryRecord` | 写入/更新解析历史，按 `bvid` upsert，保留最近 50 条 |
| `delete_inspect_history` | `bvid: string` | 删除单条解析历史；前端在条目悬停时显示删除图标 |
| `clear_inspect_history` | — | 清空解析历史，不影响下载队列；前端在历史记录标题栏右侧提供灰色「全部删除」 |
| `list_download_queue` | — | 读取下载队列（含 args/dir/files） |
| `upsert_download_queue` | `TaskRecord` | 按任务 id upsert 队列项 |
| `clear_download_queue` | `keepIds: string[]` | 清空队列，保留仍在运行的任务 |
| `delete_download_tasks` | `ids: string[]` | 按 id 批量删除队列项（单项/批量删除任务） |
| `remove_task_files` | `paths: string[]` | 删除已下载成品文件（删除任务时可选，前端拼绝对路径） |
| `clean_partial_files` | — | 清空 `data/tmp` 下所有未完成分片（删除任务时一律清理半截文件） |
| `auth_status` | — | 调用 CLI `auth status`，返回登录态 |
| `auth_qr_start` | — | 调用 CLI `auth qr-start`，返回 `key` / `url` / `qrDataUrl` |
| `auth_qr_poll` | `key` | 调用 CLI `auth qr-poll`，返回 `pending` / `success` / `expired` |
| `auth_logout` | — | 调用 CLI `auth logout` 清除本地 Cookie（设置页「退出登录」） |
| `open_user_space` | `mid` | 用系统默认浏览器打开 `https://space.bilibili.com/<mid>` |

## 5. 登录与用户态

- **core 抽出三个函数**：`getLoginState`、`createQrLogin`、`pollQrLogin`，与终端 `login` 命令共用同一套扫码流程（生成 → 2 秒轮询 → Cookie 落 `data/cookies.json`）。`LoginState` 增加 `face` 字段供头像展示。
- **CLI 子命令**：`auth status` / `auth qr-start` / `auth qr-poll <key>`，以 NDJSON 输出 `auth-status` / `auth-qr`（含 `qrDataUrl`）/ `auth-poll` 事件。GUI 的扫码登录没有另写 HTTP 流程。
- **导航用户区**（`NavPane.vue`）：已登录显示当前用户头像（`face`）与昵称（`uname`），未登录昵称显示「登录」；移除了旧的「N 个已完成」字样。
  - 已登录点击 → `open_user_space(mid)`，用系统默认浏览器打开该用户B站主页。
  - 未登录点击 → 弹出 `LoginDialog.vue`：展示二维码图片，2 秒轮询扫码状态，3 分钟过期后可刷新；扫码成功自动刷新登录态并关闭弹窗。
- **凭据失效检测**：`LoginState` / `LoginProfile` 带 `hasCredentials`（本地是否存有 SESSDATA/bili_jct 等）。登录态一律以 `nav` 接口实测为准，不依赖 Cookie 本地过期时间（服务端可提前踢下线）。`isLogin=false && hasCredentials=true` 即「凭据已失效」，应用启动时（`init()` 末尾、外观应用后）自动弹出登录提醒并打开扫码弹窗；主动退出登录（Cookie 已删、`hasCredentials=false`）不打扰。CDP 探测结论见 [CDP-AUTH-REPORT.md](./CDP-AUTH-REPORT.md)：B站网页端可用 `ac_time_value`（refresh_token）经 5 步静默续期，但本项目二维码登录拿不到该令牌，故选择「失效提醒重登」而非自动续期。
- **设置页账号卡片**：展示当前头像/昵称与登录状态；已登录提供「查看个人空间」（`open_user_space`）、「退出登录」（`auth_logout`，只清 Cookie，不动成品与队列）；未登录/失效提供「扫码登录 / 重新登录」。

## 6. 数据持久化（SQLite）

数据库文件 `data/app.sqlite`，使用 bundled `rusqlite`，两张表**职责完全分开**。

### 6.1 `inspect_history` —— 解析链接的历史

| 字段 | 说明 |
|---|---|
| `input` | 用户输入的链接 / BV / UID / 合集链接 |
| `title` / `owner` | 标题与作者 |
| `bvid` | 唯一标识：视频为 BVID，用户为 `uid:<mid>`，合集为 `season:<id>`，视频列表为 `series:<id>`，装扮收藏集为 `collection:<actId>:<lotteryId>` |
| `at` | Unix 毫秒时间戳 |
| `kind` | `video` / `user` / `season` / `series` / `collection`（五类各占一个选项卡） |
| `result` | 完整解析结果 `InspectResult` 的 JSON，供点击历史项时秒级恢复界面 |

- 按 `bvid` upsert（同一目标再次解析会更新时间并置顶），SQL 侧只保留最近 50 条，界面展示 12 条。
- `owner` 对**所有类型**都写入来源标识：视频取 `InspectVideo.owner`，合集 / 视频列表 / UP 主取 `InspectList.owner`，装扮收藏集固定写 `装扮收藏集`。历史项副标题统一显示 `目标 · UP 主`。旧版本把列表类的 `owner` 写死为空，`loadHistory()` 会从 `result` 缓存兜底恢复，无需重新解析即可补齐。
- 旧结构（缺 `result` 列）不做字段级迁移：`open_db` 用 `PRAGMA table_info` 检测后直接删表重建。旧记录没有缓存结果，留着也无法秒开，故一并清空。

### 6.2 `download_queue` —— 下载队列记录

- 按任务 id upsert，与解析历史**分表**；演示任务不入库。
- 字段：`id` / `title` / `bvid` / `quality` / `codec` / `status` / `progress` / `detail`，以及任务控制用的 `args`（CLI 启动参数 JSON）、`dir`（下载根目录）、`files`（产物相对路径 JSON）、`items`（下载计划 JSON：每个视频文件一行，含 `bvid/page/title/videoTitle/part/pic/file/relPath/owner/source/collectionName/collectionKind/index/status`；`videoTitle` 是视频主标题、`part` 是分 P 标题，旧记录缺省，供队列分组时兜底）。旧表缺 `args/dir/files/items` 时 `open_db` 用 `PRAGMA table_info` 检测后逐列 `ALTER TABLE` 补齐。
- 状态：`connecting`（连接中）/ `running`（下载中）/ `queued`（排队中）/ `paused` / `done` / `failed`。`connecting` 是单行级状态：CLI 开始解析播放地址即上报 `stage=connect`，在拿到首字节之前显示「连接中」，区别于仍在队列里等待的「排队中」；父节点聚合时「连接中」按活跃态显示。**一次只跑一个 CLI 进程**：下载页连续发起的任务标为 `queued` 排队，当前任务结束后由 `pumpQueue()` 按 FIFO 自动接上（职责边界见 3.1）。暂停的任务保留 `args`，「继续」时用原参数重启 CLI 走断点续传，「重新下载」追加 `-f` 强制覆盖；两者在忙时也排队而非拒绝。
- **下载完成系统通知**：整个任务完成（`done` 事件）时前端调用 `notify_download_complete(title, body)`，正文为任务标题、标题为「下载完成」。Windows / macOS / Linux 通用版走 `tauri-plugin-notification` 的系统通知（需 `notification:allow-notify` 权限）；Win7 兼容版（`win7-compat` feature）走 `Shell_NotifyIconW` 托盘气球，不依赖 Win10 toast。通知失败一律静默，不影响下载。
- 「清空队列」调用 `clear_download_queue` 并保留仍在运行的任务；单项/批量删除走 `delete_download_tasks`，弹窗二次确认，可勾选「同时删除已下载文件」（默认不勾），无论是否勾选都会调 `clean_partial_files` 清理半截分片。
- CLI 的 `done` 事件**附加** `files` / `dir` 字段（纯附加，不改命令参数与类型判断），GUI 据此在删除任务时定位已下载成品。
- 任务队列按发起的任务合并成**集合树**：多视频任务（UP 主 / 合集 / 视频列表 / 装扮收藏集）显示一个集合根节点，其下每个视频一行；单个多 P 视频以视频为根节点。集合与视频都可折叠，**点击卡片任意空白处即可展开/收起**（勾选框、暂停/删除等操作按钮不触发），层级为「集合 → 视频 → 分 P」（最多两次折叠）；展开/收起用 Fluent 2 动效：200ms `grid-template-rows: 0fr↔1fr` + 160ms 透明度 + `translateY(-4px)→0`，均走 `--curveDecelerateMid`（`cubic-bezier(0.1,0.9,0.2,1)`），箭头同曲线同时长旋转，与设置页手风琴一致；系统开启「减少动态效果」时自动关闭动画；单视频单 P 保持一行，不额外套层。集合/视频节点显示封面（走 `cache_cover` 本地缓存），**分 P 不显示封面**，只用 `Pn` 占位；所有封面/缩略图的垫底渐变统一用 `_tokens.scss` 的 `--cover-grad`（`linear-gradient(150deg, var(--accent-soft), var(--accent-ring))`），跟随当前强调色与明暗主题，不再用固定的绿（完成）/红（失败）色——完成与失败状态改由徽章与进度条表达；分 P 标题取 `plan` 的 `part`，视频主标题取 `videoTitle`（旧数据从 `title` 推断）。集合/视频节点的状态与进度按子树聚合，标题下显示 `UP 主 · N 个视频 · M 个分 P` 等汇总；合集/视频列表/装扮收藏集在视频行用强调色标签标注来源，UP 主集合根节点显示「UP 主」。分隔符 `·` 左右留 6px 间距。旧任务 `items` 缺 owner/relPath/videoTitle/part 时按任务标题与 `task.files` 文件名兜底。没有 `items` 的旧任务显示一行占位。
- 每行标题下方有**细进度条 + 阶段/百分比文案**：core 在下载期间轮询分片 `.partN` 落盘字节，配合 CDN `Content-Range` 探测的总大小算出真实百分比（视频流 0~78%、音频流 78~96%、合成 96~99%、完成 100%），经 `progress-item` 事件逐行更新；失败行不显示进度条。进度百分比随 `items` 一起持久化到数据库，旧数据缺省为 0。不改 Rust、不改 CLI 命令逻辑，纯附加事件（终端模式静默）。
- 已下载（`done`）行右侧提供「打开」与「打开所在目录」操作，通过 `dir + relPath` 拼绝对路径。**集合根节点不提供「打开视频」**（聚合多个视频，没有唯一文件），只保留「打开集合所在目录」。图片资源（装扮收藏集卡面图，按 `file` 扩展名 png/jpg/webp/gif 判定）显示图片图标、文案为「打开图片 / 打开图片所在目录」，视频显示播放图标与「打开视频 / 打开视频所在目录」，两者都用系统默认程序打开（图片走图片查看器）。`open_video_file` / `show_in_folder` 在拼路径前把 `rel` 的 `/` 规范化为平台原生分隔符，兜底早期收藏集任务用正斜杠写入的 relPath（Windows `explorer /select,` 对混合斜杠不可靠）；新下载由 CLI 直接用 `PathBuf::join` 生成原生分隔符路径。
- 勾选粒度为**视频节点**：勾选集合等于勾选内部分 P 全部视频，分 P 不单独勾选；批量暂停/继续/删除映射回各自所属任务（去重，一个 CLI 进程对应一个任务），删除弹窗显示「N 个视频（属于 M 个下载任务）」。页头固定、列表区 `overflow-y:auto` 独立滚动，解决多行队列无法滚动的问题。页头右侧五个批量按钮（暂停/继续/重新下载/删除/清空队列）用 CSS Grid 排列、按宽度断点切换列数（>1180px 为 5 列；≤1180px 为 3 列 → 3+2；≤860px 为 2 列 → 2+2+1；≤600px 为 1 列），换行时每行数量尽量均衡，避免 flex-wrap 按内容宽度自然换行出现 4+1 或逐行单列。列宽用 `minmax(max-content, 1fr)` 且按钮 `white-space: nowrap`，任何窗口宽度下按钮文字都保持一行、不折行不截断。

前端不再用 `localStorage` 存历史 / 队列；`useAppState` 通过上面的命令读写，队列变更由 deep watch 持久化。

### 6.3 历史面板交互

- 五类历史在**同一个全局面板**里一起显示，不随当前选项卡切换。
- **没有筛选按钮**；每条记录的类型徽标（视频 / UP 主 / 合集 / 视频列表 / 收藏集）显示在时间上方，副标题带 UP 主昵称或「装扮收藏集」。
- 点击条目：按 `kind` 切到对应选项卡、回填输入框；先用 `result` 缓存**同步恢复**上次的解析结果与选择态（无空白等待），随后**后台静默重新解析**，数据返回后直接覆盖界面。缓存损坏或后台失败时保留缓存显示，不打断用户。快速连点由递增的 `inspectSeq` 保证只有最新请求能写入界面。

## 7. 五类解析交互

### 7.1 统一的两阶段

视频 / UP 主 / 合集 / 视频列表 / 装扮收藏集都走「**解析 → 选择 → 下载**」，不再有「UP 主/合集直接一键下载」：

1. 解析前：六个选项卡共用 `BvParsePanel.vue`，启动默认选中「自动」页签；切换时只改输入框标签与占位文案，并清空输入框；下方是全局历史面板。最左边的「自动」页签按链接格式识别类型（BV/av 与 b23.tv 短链按视频、`/lists/?type=` 按合集/视频列表、space 链接按 UP 主、带 act_id 按收藏集），解析成功后落到对应页签；纯数字 ID 无法识别，提示手动选择。点击历史项只临时查看结果，解析类型取记录本身，不改动当前页签，返回后与查看前一致。手动页签若检测到链接格式明显不符，弹窗询问是否切换，由用户决定，取消则不解析；真正提取不到 ID 仍然是「没找到」。视频选项卡支持粘贴 b23.tv 短链：CLI 的 `resolve_bvid` 跟随跳转到 BV / av 号（av 号用 `x/web-interface/view?aid=` 换 BV），解析阶段就得到 BV 号，下载参数用解析结果而非短链本身。短链默认按视频解释，收藏集短链需显式切到「装扮收藏集」页签。解析走异步子进程 + NDJSON 事件，不阻塞窗口；CLI 的 `progress`/`log` 事件刷新「最后活动时间」，前端只在持续无活动时判定卡死并取消，大合集正常慢解析不会被误判超时；请求超时由 CLI 明确报「网络超时」。
2. 解析后：视频进入 `BvResultView.vue`（分 P 列表）；UP 主与合集进入 `ListResultView.vue`（投稿/视频列表 + 批量操作）；装扮收藏集进入 `CollectionResultView.vue`（资源清单 + 资源类型勾选）。列表项过多时只在 `.list-body` 内滚动，页面本身不滚动；`.page.download-page` 固定高度是这一约束的前提。卡片需要贴到内容区底边，同时阴影不能被裁切：`.page.download-page` 用 `overflow:clip` + `overflow-clip-margin:10px`（不产生滚动容器，阴影可溢出到 `.body` 的 12px 内边距里），不要用 `overflow:hidden` 或 `padding-bottom` 让卡片缩上去。右栏批量操作卡片把下载目录作为底部页脚，右栏只有一张卡片，底边与左栏列表卡片对齐；列表项选中态只由复选框表达，不再画蓝条。

视图阶段由 `inspectStage`（`input` / `result`）显式决定，**不再用 `inspectResult` 是否为空推断**。因此「重新解析」只刷新数据：旧结果保持可见、按钮显示「解析中…」，失败也留在结果页重试；只有「返回」或切换选项卡才通过 `resetInspect()` 回到输入阶段，并递增 `inspectSeq` 作废在途请求。`resetInspect()` 同时清空输入框 `target`，避免上一次输入残留到下一种类型。

解析前 ↔ 解析后由 `DownloadPage.vue` 的 `<Transition name="view" mode="out-in">` 切换：进入 180ms、退出 110ms，淡入 + 轻微上移（6px / -4px），用 Fluent 2 的 `--curveDecelerateMid` 曲线，与下拉动效共用一套语言；`mode="out-in"` 避免两个 `flex:1` 视图重叠抖动，四个分支各带 `key`，重新解析停在同一视图不触发动画。`prefers-reduced-motion` 下关闭动画。

`inspectSource` 保存本次实际解析目标，与输入框 `target` 解耦：重新解析复用它，不改写输入框；列表批量下载也用它组装 CLI 参数，避免下载目标随输入框内容漂移。

### 7.2 解析数据（core）

`InspectItem` 增加 `pic` / `duration` / `pages`，`InspectList` 增加 `cover` / `ownerMid` / `owner`：

- 列表解析时并发探测前 40 条视频的 `videoInfo`，拿准确时长、封面和各视频的分 P 列表。
- UP 主信息卡用**正方形头像**（`card` 接口取 `face`）；合集/视频列表信息卡用**长方形封面**（取第一条视频的横版 `pic`）。
- 合集/视频列表的 `meta` 不带 UP 昵称，因此通过 `card?mid=<ownerMid>` 取 `name` 并写入 `InspectList.owner`；失败时回退到列表项的 `owner`。封面右侧信息区显示 `UP 主：<昵称>`，与「合集 / 视频列表 · N 个视频」分行展示；UP 主页标题已经是昵称，不重复显示。
- 列表项封面统一为横版缩略图。

### 7.3 列表项与分 P 下拉

`ListItemCard.vue` 结构：`复选框 → 横版封面 → 序号 → 标题/时长/UP 主 → 操作行（清晰度 ▾、编码 ▾、可选「分 P ▾」、下载）`。

- 列表项的选中态**只由左侧复选框表达**，不额外画蓝条。
- 复选框到右侧封面间距 14px（`.item-top` 的 `gap`），整行 `align-items:center` 使复选框相对封面垂直居中。
- 清晰度 / 编码 / 分 P 三个下拉用弹性宽度（`flex:1 1 110px; max-width:180px`）与 BV 分 P 页对齐：单 P 项两个下拉各撑到 180px，多 P 项三项按空间均分，分 P 标签不会被挤成只剩首字。
- 多 P 视频在**编码下拉右侧**出现分 P 下拉（用原生 `details/summary` 实现），里面是复选框列表：第一项「选择全部」默认勾选。
- 分 P 下拉视觉与 BV 下载页的 `FluentSelect` 对齐：触发控件外框 34px、`top:0` 覆盖按钮展开、白色背景 + 透明边框 + 8px 圆角 + 柔和阴影、选项 32px 高且 6px 圆角、选中项灰底高亮、130ms 下拉动画；选择器上同步 `checked` 类用于高亮。
- 单项「下载」按钮与左侧下拉等高：列表项 `.item-download`、BV 分 P 页 `.page-download` 以及自制分 P 触发控件 `.page-summary` 都固定为 34px（`height` + `min-height`），覆盖官方 `size="small"` 的 24px，保持操作行垂直对齐。
- 联动规则：勾选「选择全部」→ 所有分 P 勾选且该项左侧复选框自动勾选；取消「选择全部」→ 所有分 P 清空且该项左侧复选框取消勾选。**单 P 视频不显示该下拉**。
- 状态模型：`listSelected`（按 index 勾选的项）+ `itemPages`（`Record<index, Set<page>>`）+ `itemQuality` / `itemCodec`（`Record<index, ...>`，单项清晰度与编码覆盖）。
- 单项清晰度可选项由 `qualityOptionsForItem()` 合并该项全部分 P 的能力并去重；编码选「跟随批量」时不传单项编码，下载沿用批量栏的 `codecOrder`。单项下载用 `itemQuality` / `itemCodec` 组装 `-q` / `-dc`，与批量栏互不污染。

分 P 选择最终拼成 CLI 原生的 `-p "1(1,2),3(2),5"` 语法（选中项 + 该项所选分 P），详见 [DESIGN.md](./DESIGN.md) 的 `-p 选择语法`，**无需新增下载命令**。

### 7.4 编码优先级拖拽

下载页批量栏与设置页「编码优先级」共用 `components/CodecSort.vue`，交互和视觉完全一致：

- 用 Pointer Events（pointerdown/move/up + 指针捕获），绕开 WebView2 下原生 HTML5 Drag & Drop 鼠标触发不稳定的问题；
- 拾取后显示跟随指针的抬起浮层（1.04 倍 + 双层阴影），原位留虚线占位，目标缝隙显示 3px 品牌色插入线；
- 松手才提交排序，用手动 FLIP + 200ms Fluent 减速曲线滑到新位置，并有短暂品牌色确认闪烁；
- 聚焦卡片后按 ←/→ 可等价调整顺序；`prefers-reduced-motion` 下关闭动画。

设置页拖动后写入 `config.json` 的 `codec` 数组，下载页的 `codecOrder` 与它同源；旧配置 `codec: 'avc'` 会补全为 `['avc', 'hevc', 'av1']` 作为优先级顺序。列表项里的清晰度 / 编码下拉与分 P 下拉都可交互；单项覆盖只作用于该条下载，批量栏仍是批量下载的主控。

界面效果见 [gui-screenshot.png](./gui-screenshot.png)（视频解析后的分 P 选择与批量操作面板，含官方 Fluent 按钮、复选框、下拉与开关）。

### 7.5 装扮收藏集（数字收藏集）

装扮收藏集选项卡复用两阶段流程：资源类型勾选（卡面图片 / 无水印动画 / 水印动画）只放在解析后的 `CollectionResultView.vue`，解析前不再重复显示；解析栏里多一个「选二维码」按钮。二维码交互是**选图 → 解码成链接 → 自动解析**：点按钮选本地二维码图片后，`choose_image_file` 返回路径，`decode_collection_qr` 在 Rust CLI 侧用 `rqrr` + `image` 解出分享链接，填回输入框并立即发起解析，用户能看到真实链接，不必自己去找二维码对应的地址。输入也支持直接粘贴 b23.tv 分享链接、数字收藏集页链接或 `act_id:lottery_id`。Web 远程与鸿蒙模式没有本地选图能力，隐藏二维码按钮，此时仍可粘贴链接解析。

`inspect_video` 把 `kind=collection` 原样透传给 CLI，CLI 跟随短链跳转解析 `act_id/lottery_id`（缺 lottery_id 时用 `act_id+1` 或活动列表兜底），再调 `x/vas/dlc_act/lottery/home_detail/v2`。返回 `InspectCollection`：`kind/source` 固定为 `collection`，`items` 是卡面图与无水印/水印动画的 CDN 直链。解析结果页显示活动名、三类资源计数与清单；下载时按勾选的资源类型组装 `collection <source> --assets image,video[,watermark]`，复用同一个 `launchDownload` / 任务队列，不新增队列机制。

收藏集资产不需要B站登录，也不走清晰度/编码选择（视频是站内已转好的 mp4 直链）。CLI 流式下载并上报 `plan` / `progress-item` / `item` / `done` 事件，队列里按「集合 → 资产」两层展示，标签为「装扮收藏集 · 活动名」。文件按活动名分目录：`img/`（PNG）、`video/`（无水印 MP4）、`watermark_video/`（水印 MP4）。同名且大小相同的文件默认跳过，`-f` 覆盖。

## 8. 样式体系（SCSS + Fluent UI Web Components）

交互控件改用微软官方的 **Fluent UI Web Components**（`@fluentui/web-components` + `@fluentui/tokens`），
图标改用官方 **Fluent UI System Icons**（`@fluentui/svg-icons`，仓库 `microsoft/fluentui-system-icons`）。「视频列表」用 `video_clip_multiple_20_regular`（叠放的视频片段 + 播放三角），映射名为 `series`，与「合集」的 `stack`（`collection`）和「任务队列」的 `list`（`queue`）区分；选项卡、历史徽标与封面兜底图标共用该映射。
左侧导航用 **Fluent Emoji** Color 风格（`fluentui-emoji` npm 包，仓库 `microsoft/fluentui-emoji`，`modern/` 即 Color），
按需 `?raw` 导入、SVG 留在 node_modules 不进仓库。卡片 / 布局 / Mica 材质仍由 SCSS 负责。组件私有样式下沉到各自的 `<style scoped lang="scss">`：

**排版遵循 Fluent 2 / Win11 规范**（见 `_tokens.scss`、`fluent.ts` 的 `fontFamilyBase`）：
- 字体族：正文与小字用 **Segoe UI Variable Text**（`--font`，小字号光学轴更清晰）；标题与行号 / 统计等大数字用 **Segoe UI Variable Display**（`--font-display`）。Fluent 控件通过 `setTheme` 的 `fontFamilyBase` 使用 Text 家族，与 CSS 侧一致。
- 字重：只用 **400 常规 / 600 半粗体**（Fluent 2 的 ramp 仅 400/600；700 Bold 只用于 68px Hero，本项目无此场景，故全部收敛为 600）。
- 数字字形：计数、序号、时长、进度等数据用 `font-variant-numeric: tabular-nums` 等宽对齐。
- 等宽字体：`$font-mono` 为 Cascadia Code，只用于**标识符**（BV 号 / UID / 列表 ID）。人名（历史记录里的 UP 主昵称）和文件路径（下载目录）属于自然语言，必须用正文 Segoe UI Variable Text，不套 `.mono`，否则中文回退后字形与数字割裂。路径里的数字用 `tabular-nums` 保持对齐即可。

| 文件 | 内容 |
|---|---|
| `fluent.ts` | 按需注册所用 `fluent-*` 组件；`resolveAccent()` 从基础色推导整套强调色，`applyAccentVars()` 写 CSS 变量，`applyFluentTheme()` 用 `setTheme` 下发主题与全部品牌 token |
| `_tokens.scss` | 主题 CSS 变量 + Sass 变量 / mixin（`ellipsis`、`card-surface`） |
| `fluent.scss` | 重置、字体、卡片 / 标题 / 徽标 / 工具类（控件样式已移除，交给官方组件） |
| `layout.scss` | 页面骨架与跨组件布局（page / workspace / col / card-head / 任务条目 / path-card） |
| `FluentInput.vue` / `FluentSelect.vue` | 把官方控件的事件模型适配成 Vue `v-model` 的薄封装 |
| `FluentIcon.vue` / `icons/fluentIcons.ts` | 官方 SVG 图标适配层：按名字取 `@fluentui/svg-icons` 的 SVG（`?raw` 按需导入），按 `size` 缩放并继承 `currentColor`；手写拟物图标已弃用 |
| `FluentEmoji.vue` / `icons/fluentEmoji.ts` | Fluent Emoji（Color 风格）适配层：按名字取 `fluentui-emoji/icons/modern/` 的彩色 SVG（`?raw` 按需导入），按 `size` 缩放；自带配色，不继承 `currentColor` |

### 8.1 以实际代码为准（微软文档有误，务必按此实现）

按 `@fluentui/web-components@3.2.5` 与 `@fluentui/tokens@1.0.0-alpha.25` 的真实运行时源码为准（**不要信 JSDoc 注释与 `custom-elements.json`，它们已过期**）：

- **注册方式**：v3 没有旧文档的 `provideFluentDesignSystem().register(...)`。改为各自 `import '@fluentui/web-components/button.js'`（内部执行 `Button.define(definition)`）。标签前缀实际为 `fluent-`。
- **真实标签由各 `*.options.js` 的 `tagName` 常量决定**：
  - option 是 `fluent-option`（`option.options.js`: `tagName = \`${prefix}-option\``，自 3.0.0-rc.16 / PR #36095 起）。`custom-elements.json` 与 `option.js` 的 JSDoc 里写的 `fluent-dropdown-option` 是过期残留 —— 包里根本没有 `dropdown-option/` 目录，运行时不存在这个自定义元素；误用会得到无样式、无 `value` 属性的未升级元素，直接让下拉框失效。
  - textarea 是 `fluent-textarea`（`textarea.options.js`），不是 JSDoc 里的 `fluent-text-area`。
  - 本项目模板实际用到：`fluent-button`、`fluent-toggle-button`、`fluent-checkbox`、`fluent-switch`、`fluent-text-input`、`fluent-dropdown` + `fluent-listbox` + `fluent-option`、`fluent-tablist` + `fluent-tab`。
- **按钮 appearance** 实际取值为 `primary` / `outline` / `subtle` / `transparent`，**没有** `accent`。
- **primary 按钮圆角**：官方 `size="small"` 用 `--borderRadiusSmall`（2px），默认尺寸用 `--borderRadiusMedium`（4px），视觉上方角感明显。为对齐 Win11 设置的 Fluent 2 风格，在全局样式里只对 `fluent-button[appearance='primary']` 覆盖 `--borderRadiusSmall/Medium/Large: 6px`；只改 host 上的 token，不动 shadow DOM，也不影响下拉/标签等其它控件。
- **主题**：`setTheme(theme, node?)` 接受扁平对象，把每个 key 写成 `--<key>` CSS 变量（经 adoptedStyleSheets，能穿透 shadow DOM）。明暗主题对象用 `@fluentui/tokens` 的 `webLightTheme` / `webDarkTheme`；本项目在 `applyFluentTheme` 里覆盖 `colorBrand*` / `colorCompoundBrand*` 全部品牌 token。
- **主题色**：外观主题默认「跟随系统」，下拉可改深色/浅色；主题色默认「自动」（读 Windows 强调色），此时不展示选色面板，切到「手动」才展开。色板为 9×6：以 Windows 11 官方调色板为底，把中性灰位替换成 Windows/Fluent 彩色，共 54 色，避免灰阶过多；浅色块上的对勾自动切深色。还可用原生取色器自定义。设置页不显示缓存上限、主题跟随说明、自动强调色说明和「Windows 颜色」标签。所有组件配色只引用 `--accent` / `--accent-hover` / `--accent-pressed` / `--accent-soft` / `--accent-ring` / `--accent-on` / `--accent-tint`，不得写死品牌蓝；选色板色会进入「最近使用的颜色」（最多 4 个）。外观改动即时生效并静默保存；桌面端写 `config.json`，Web 端写浏览器 `localStorage`（键 `bili-dl.appearance.v1`，服务端 `/api/invoke` 的 `save_config` 会剥离 `themeMode`/`accentMode`/`accentColor`/`recentAccents`，避免外观写入远程主机配置）。标题栏在跟随系统时用 `win.setTheme(null)` 交回系统。
- **设置保存**：设置页没有「保存设置」按钮，所有改动（目录、清晰度、编码、并发、缓存、外观）通过 180ms 防抖自动写 `data/config.json`；载入配置期间抑制 watch，避免用默认值覆盖磁盘。
- **缓存校验**：Tauri 命令 `max_download_cache_mb` 用 `sysinfo` 读系统物理内存并返回 20% 对应的 MB 上限，与 core 的 `MemoryDownloadCache` 一致。输入框 `:max` 绑定该值；超出 0..max 时显示「数值无效」且暂不写盘，不再静默钳制。CLI/运行时仍保留 core 的 20% 兜底钳制。
- **text-input** 用 `current-value` 属性驱动，内部把 input 转成在 host 上派发的 `change`；没有 `input` 事件，故用 `FluentInput.vue` 适配。
- **dropdown** 的 `value` 取选中 option 的 `value`，选中变化派发 `change`；用 `FluentSelect.vue` 适配 `v-model`。两个必须注意的点（源码 `dropdown.base.js` / `listbox.js`）：
  1. 下拉的默认 slot 只接受一个 `<fluent-listbox>`（`slotchangeHandler` 用 `assignedElements().find(isListbox)`），因此 options 必须包在 `fluent-listbox` 里，且 `listbox.js` 要单独注册；直接把 option 放到 dropdown 下不会建立 listbox，`selectedOptions` 恒为空。
  2. 控件显示文本来自 `selectedOptions`（被选中 option 的 `text`），而 `:value` 写到 host 上只映射到 `initialValue`（button 型下拉不读取它）；必须在匹配的 `<fluent-option>` 上绑定 `:selected.prop="..."`，控件才会显示当前值，否则一片空白。
- **tablist** 用 `activeid` 同步选中项，`change` 事件载荷为 `activetab`。
- **布尔属性**（checkbox/switch 的 `checked`、toggle-button 的 `pressed`、button/text-input/dropdown 的 `disabled` 等）在 Vue 里统一用 `.prop` 绑定（`:checked.prop="..."`、`:disabled.prop="..."`）。除了保证用户交互后状态正确回写，还有一个必须避开的坑：Vue 3.5 的 `isSpecialBooleanAttr` 不含 `disabled`，自定义元素上写 `:disabled="false"` 会变成 `disabled="false"` 属性，而 Fluent/FAST 的布尔属性按“属性存在即为 true”解析，结果按钮和输入框启动即灰化（此时按钮文字仍是“解析”而不是“解析中…”，可据此判断是绑定问题而非 `inspecting` 状态问题）。
- **Vite** 需配置 `template.compilerOptions.isCustomElement = (tag) => tag.startsWith('fluent-')`，否则 Vue 会把 `fluent-*` 当未注册组件处理。

明暗切换在 `toggleTheme()` 里同时更新 `data-theme`（Mica 卡片）、`applyFluentTheme`（官方控件）与窗口 `win.setTheme`。
旧的 `.btn` / `.field` / `.chip` / `.switch` / `.segmented` 全局样式已删除。

### 平台外观（windows / macos / linux / harmony）

各平台的标题栏样式、窗口背景材质与「自动」主题色支持由 `bridge.ts` 的 `OS_PLATFORM` 与 Rust 命令共同决定：

| 平台 | 标题栏 | 窗口背景材质 | 自动主题色 |
|------|--------|--------------|------------|
| Windows 11（build ≥ 22000） | 右侧三键 | Mica（`window-vibrancy::apply_mica`，随主题切换重调） | ✅ 注册表 Explorer\Accent |
| Windows 10 | 右侧三键 | 亚克力 Acrylic（`apply_acrylic`，深浅色换蒙版色） | ✅ 同上 |
| macOS | **左侧红绿灯**（自绘 12px 圆点，悬停显示符号） | Under-window 振动（`apply_vibrancy(UnderWindowBackground)`，setup 一次，AppKit 自动跟随外观） | ✅ `defaults read -g AppleAccentColor`（未设置 = 系统蓝 #0a84ff） |
| GNOME 系 Linux | **系统原生标题栏**（`decorations:true`，前端隐藏自绘 TitleBar） | 无材质，不透明底色 `--bg` | ✅ `gsettings get org.gnome.desktop.interface accent-color`（GNOME 47+，九色映射） |
| 其它 Linux | **系统原生标题栏**（同上） | 无材质，不透明底色 `--bg` | ❌ 固定手动，参照 Web |
| 鸿蒙（2in1） | **系统原生标题栏**（前端隐藏自绘 TitleBar） | 无材质，不透明底色 `--bg`（SDK 26 无 `setWindowBackgroundBlur`，HarmonyOS 7.x 才有；系统强调色无公开 API） | ❌ 固定手动，参照 Web |
| Windows 7 兼容版 | **系统原生标题栏**（`decorations:true`，不铺亚克力/不碰 DWM） | 不透明底色 `--bg` | ❌ 固定手动，参照 Web |
| Web | 无（浏览器） | 浏览器底色 `--bg` | ❌ 固定手动 |

实现要点：

- **窗口装饰归属**：Linux、鸿蒙与 Win7 兼容版不再自绘标题栏/阴影/边框/缩放热区，改为 `decorations:true` 交给窗口管理器；Rust 命令 `use_native_decorations` 让前端同步隐藏自绘 `TitleBar`，并给内容区留 12px 顶部间距。通用 Windows 与 macOS 仍保留自绘窗口与原生材质，不受影响。Linux 与 Win7 兼容版的 `transparent/shadow/noRedirectionBitmap` 也在编译期设为 `false`、窗口不透明（见下条），避免窗口内容缺失时透出桌面壁纸。
- **材质由 Rust 动态设置**：`tauri.conf.json` 不再静态配 `windowEffects`；`setup` 钩子按平台调用 `window-vibrancy`（Win11/Win10/macOS），Linux 与鸿蒙不调用即保持不透明。新增命令 `apply_window_material(dark)`：前端 `applyAppearance` 在明暗主题变化时调用（仅 Windows 需要，mica 换 `dark` 参数、acrylic 换蒙版色 `(32,32,32,140)` / `(243,243,243,170)`）。
- **透明/原生窗口配置必须在编译期切换（踩坑）**：`generate_context!` 在**编译期**把 `tauri.conf.json` 的 `transparent/shadow/noRedirectionBitmap/decorations` 嵌入二进制，运行时改配置无效。通用 Windows/macOS 需要透明窗口（否则 `window-vibrancy` 的 Mica/vibrancy 静默失效）；Linux 与 Win7 兼容版则必须不透明 + `decorations:true`。`scripts/lib/ensure-window-config.mjs` 提供 `default` / `native` 两套预设：Linux 打包入口 `scripts/package-linux.mjs` 与 Win7 兼容构建 `scripts/win7-compat/build-win7-gui.mjs` 在编译前切到 `native`，结束后无条件恢复 `default`（不能恢复构建前备份，否则中断残留的 `native` 会一直传递下去）；Windows/macOS 打包入口在编译前调用自愈强制回到 `default`。任一构建被中断都可能残留错误配置，下一次构建启动时会自动纠正。排查材质失效或窗口透出壁纸时，先检查这四项的当前值与对应预设是否一致，再重打包。
- **Win10 双层边框修复**：`decorations: false` + `shadow: true` 时 tao 会保留一圈非客户区来模拟阴影，Win10 把它画成方形灰边，叠在应用圆角表面上就成了「边框外又多一条边框」。`setup` 中 build < 22000 时先 `set_shadow(false)` 移除模拟边框，再用 `DwmExtendFrameIntoClientArea` 左/右/下各延伸 1 物理像素恢复原生投影（顶部留 0，避免原生标题栏复现）；Win11 与其它平台行为不变。
- **自动主题色开关**：新增命令 `supports_system_accent()`——Windows / macOS 恒 true；Linux 按 `XDG_CURRENT_DESKTOP` 判定（gnome/unity/pantheon/cinnamon）；前端 `supportsAccent` 在 `init()` 最先查询（早于 `loadConfig`），`effectiveAccent` 与设置页「主题色」下拉按它分流：不支持的平台固定手动，与 Web 策略一致。色板在所有平台常驻（自动模式也展开，点击色块自动切到手动）。
- **不透明底色**：`_tokens.scss` 新增 `--bg`（浅 #f2f3f5 / 深 #1d1e22），`.app-shell.opaque`（Linux/鸿蒙）与 Web 模式共用；半透明卡片 + `backdrop-filter` 在其上照常渲染。
- **「关于」平台标识**：`OS_PLATFORM`（UA / 原生桥）只做标题栏与材质策略，不再单独决定展示文案。桌面/鸿蒙通过命令 `app_platform` 获取 `{ id, label, icon }`：Linux 由 `bili-cli::platform` 读 `/etc/os-release` 的 `ID` 映射到常见发行版（Ubuntu / Debian / Fedora / Arch / CentOS / Red Hat / openSUSE / SUSE 等，各有 Font Awesome 品牌图标），未收录的发行版统一显示 Linux + 通用图标；Windows / macOS / HarmonyOS 为静态值（HarmonyOS 用 `src/assets/harmonyos.svg`）。Web 模式保持 `Web`，因为界面运行在浏览器，CLI 所在主机系统不代表界面平台。`AboutCard` 先显示静态兜底，再异步覆盖。
- **macOS 红绿灯**：`TitleBar.vue` 按 `OS_PLATFORM` 渲染——macOS 左侧 `.traffic-lights`（红 #ff5f57 关 / 黄 #febc2e 最小化 / 绿 #28c840 最大化，默认纯色圆点，悬停灯组显示符号），Windows / 鸿蒙维持右侧 Fluent 三键。

## 9. 构建与验证

```bash
pnpm build:cli:rust                   # Rust CLI 编译（target/release/bili-dl）
pnpm --filter @bili/desktop build     # 桌面前端 Vite 构建
cargo check -p bili-cli               # Rust CLI 检查
cargo check --manifest-path apps/desktop/src-tauri/Cargo.toml   # Rust 桥接检查
pnpm dev:gui                          # 开发模式（= pnpm --filter @bili/desktop tauri dev）
pnpm package                          # 发布包：安装版 exe + 绿色版 zip（输出到 releases/）
```

注意事项：

- `tauri dev` 的 `beforeDevCommand` 已串入 `cargo build -p bili-cli && pnpm dev`，每次启动都会重编 Rust CLI；纯前端 `pnpm --filter @bili/desktop dev` 不会重编。
- `pnpm package`（`scripts/package.mjs`）先编译 Rust CLI 与桌面前端，再把 `target/release/bili-dl`、桌面前端 `web/`、`bili-dl.json` 标记、CLI 使用说明放入独立运行时目录。Tauri NSIS 通过临时 config 的 `bundle.resources` 把该目录放到安装目录根，因此 GUI 的 `project_root()` 与 Rust CLI 的根定位在脱离仓库后仍指向同一目录。
- 绕过 `tauri build` 直接 `cargo build` GUI 时，必须带 `--features custom-protocol`（`tauri build` 会自动开启）。否则生成的仍是开发版，运行后访问 devUrl `http://localhost:1420`，表现为「Could not connect to localhost: Connection refused」（Linux/WebKit）或 WebView2 的「无法访问此页面」。`package:windows:portable`、Win7 兼容版与 `scripts/package-linux.mjs` 的便携版构建都已内置该参数。
- Win7 兼容版（WebView2 109）没有 CSS Anchor Positioning：Fluent UI 3.2.5 把 tab 选中下划线整块放在 `@supports (anchor-name: --a)` 内，老内核只会显示整块高亮，用 CSS 覆盖 shadow DOM 伪元素不可靠。`DownloadPage.vue` 对 Win7 UA / 不支持 anchor 的内核启用专用样式：量取选中 tab 的实际位置，用独立 DOM 元素画底线，并把 Fluent 的整块高亮透明化；新内核仍走 Fluent 原生指示线。修改 Fluent 版本或 tab 结构时需同步检查这段逻辑。
- 部分环境的 bash `PATH` 里没有 `cargo`，可用 `~/.cargo/bin/cargo.exe`（Windows）。
- `pnpm install` 若报 `ERR_PNPM_IGNORED_BUILDS`，说明本地 pnpm 版本低于仓库锁定的 `packageManager`，升级即可；仓库已通过 `allowBuilds` 放行 esbuild。
- 曾出现过 cargo 残留进程导致的构建锁冲突，确认无残留 `cargo` / `rustc` 进程后重试即可。

## 9.1 Web 远程模式

同一份 Vue 界面通过 `src/bridge.ts` 同时运行于 Tauri 与浏览器：

- 桌面端：`invoke` / `listen` / `getCurrentWindow` 走 `@tauri-apps/api`；Web 端映射到 `/api/invoke` 与 SSE `/api/events`，窗口 API 用空实现代替。所有页面、状态和方法仍是单例 `useAppState()`，不维护第二套 UI。
- Rust CLI 的 `web` 模块监听 `0.0.0.0:2636`（`bili-dl -s --port 2636`），首次浏览器访问要求设置用户名/密码，之后用 HttpOnly Cookie 校验。用户名与 `salt$sha256(salt:password)` 存 `data/config.json`。**会话令牌带 24 小时过期时间戳**（`HashMap<token, expiresAt>`），Cookie `Max-Age=86400`，超时服务端拒绝并要求重新登录；前端 `App.vue` 每 60 秒轮询 `/api/session`，过期即回到 `WebGate`。令牌只在服务进程内存保存，重启即失效。
- 设置页新增「Web 远程」分区：桌面端可开关服务、改端口、改账户密码；Web 端只改账户密码。桌面端开关通过 `web_remote_start/stop` 启停同一个 CLI 的 `-s` 子进程，退出应用时一并清理。Tauri 启动时一律默认关闭 Web 远程：不恢复上次的勾选、不自动拉起服务，并把关闭状态写回 `config.json`；账户与端口设置保留，需用时在设置页手动重新开启。
- **WebAuthn 通行密钥（无密码登录）**：`crates/bili-cli/src/webauthn.rs` 基于 `webauthn-rs-core`，注册/认证各两步（begin 生成 challenge 并存短期 state，finish 验证）。凭据（公钥 + 计数）存 `data/webauthn.json`，CLI/Web/Tauri 三端共用，因此 `bili-dl webauthn list|revoke` 与桌面设置页、Web 设置页都能撤销令牌。登录页 `WebGate` 在浏览器支持且已注册时显示通行密钥入口。`rpId`/`origin` 从请求 Host 与 `X-Forwarded-Proto` 推导，反向代理可走 HTTPS 域名。
  - 安全上下文限制：WebAuthn 要求 `localhost` 或 HTTPS；`http://<局域网IP>:2636` 下浏览器禁用 `navigator.credentials`，`/api/webauthn/capability` 返回 `usable:false`，前端隐藏入口并保留密码登录。手机免密登录需经 HTTPS 域名访问。
- Web 端差异：下载目录用文本输入框（远程主机路径）；外观主题保留下拉，主题色固定手动、不显示「自动 / 手动」来源下拉且色板常驻，偏好只存浏览器 localStorage（不写主机 config.json，也不读取 Windows 系统强调色）；任务队列「打开视频」改为 `/files/*` 浏览器播放（支持 Range），隐藏「打开文件夹」；Web 侧栏品牌置于导航卡片外并位于顶部、用户头像仍在卡片内原位，登录页徽标固定在左上角、卡片内仍保留原用户头像图标，均展示应用图标及 `APP_NAME`（与桌面标题栏同源），手机顶栏为省空间隐藏侧栏品牌，三个导航项按内容宽度靠左排列、退出登录图标固定在最右（仅隐藏文字标签，保留门形 Fluent Emoji）；退出 Web 登录从右上角文字按钮移到左侧导航底部，复用导航项外观（门形 Fluent Emoji + 文字），手机端仍收进顶部图标；`@media (max-width: 720px)` 将导航改为顶部横向条、内容与设置单列全宽；浏览器标签页图标复用 `app-icon.png`。「关于」卡片两个外链在 Web 下用 `window.open`，桌面/鸿蒙调用 `open_download_page` 走系统默认浏览器（鸿蒙端暂无浏览器能力时返回中性值）。
- 发布包把 `apps/desktop/dist` 作为 `web/` 一起放进 runtime，因此安装版和绿色版都能直接 `-s` 启动 Web 远程，无需 Node.js。

## 10. 已知边界

- 列表项清晰度只列该项分 P 实际支持的档位；编码选「跟随批量」时按批量栏顺序执行。
- `QuickDownload.vue` 与 `startDownload` 保留但不再由 `DownloadPage` 渲染（三类统一走解析式）。
- 合集链接若B站接口对游客态返回 `-404`（需登录或已失效），属既有接口行为；其封面 / 时长 / 分 P 填充逻辑与 UP 主分支共用，已通过 UP 主解析实测覆盖。
- 解析类型以选项卡为准：`info --kind video|user|season|series|collection`，五个具体选项卡与五个 CLI 子命令一一对应（收藏集下载走 `collection` 子命令）；最左侧「自动」页签是显式入口，按链接格式识别后透传对应 kind，纯数字 ID 不猜。手动页签检测到格式明显不符时弹窗让用户决定是否切换，不自动改类型；链接只提取对应 ID，提取不到就是「没找到」。Tauri 侧由 `inspect_video` 异步命令透传 kind，并配套 `cancel_inspect` 取消当前解析进程。
- 装扮收藏集依赖B站公开接口 `x/vas/dlc_act/lottery/home_detail/v2`，接口字段曾在 `item_list` / `collect_list.collect_infos` / 数字键 `collect_list` 之间变动，CLI 三种结构都兼容；若活动下架或接口再次改版，解析会明确报错而不是静默下载空列表。二维码图片需在本地文件系统中，Web 远程模式不支持选择本机图片。
- **season 与 series 不可合并**：实测 season_id 与 series_id 数值空间重合（`1701588` 同时是两个不同用户的有效合集/列表 ID），底层也是两个互不兼容的 API。core 保持 `resolveSeason()` / `resolveSeries()` 两个独立函数，CLI 保持 `season` / `series` 两个独立子命令，GUI 提供「合集」与「视频列表」两个独立选项卡；任何自动试接口或合并入口都会静默下载到错误集合。曾因裸 `/lists/<id>` 被误判为 user 导致「合集解析出来是 UP 主投稿」，现已从根上改为显式类型。Tauri 运行时调用 `bili-dl` Rust 可执行文件，改 `crates/bili-cli` / `crates/bili-core` 源码后必须重编才会生效；`pnpm dev:gui` / `tauri dev` 已自动串入 `cargo build -p bili-cli`，纯前端 `pnpm --filter @bili/desktop dev` 不会重编。


## 11. 多语言（i18n）

- GUI 支持 7 种界面语言：英语、简体中文、繁体中文、日语、韩语、法语、西班牙语，外加「自动」（默认）跟随系统语言；系统语言不支持时回退英语。语言选择器位于设置页「性能与外观」卡片最底部，label 格式为「当前显示语言的‘语言’ + (Language)」，英语自身不追加后缀。
- 文案表是 JSON 文件：`apps/desktop/src/i18n/locales/*.json`，键为界面原文；模板用 `$t('原文')`，脚本用 `t('原文', { 参数 })`，选项标签用 `tOptions()` 转换。未收录条目回退英文，再回退原文。
- CLI 只支持中英双语，语言由 `data/config.json` 的 `language`（`auto` / `zh-CN` / `en`，默认 auto）决定；译文在 `crates/bili-cli/src/i18n/*.json`，启动时由 `runtime::run_with_args` 初始化。用户输入（如 `--assets 图片`）不参与翻译，只有输出文案会本地化。
- GUI 专属偏好单独存 `data/config.gui.json`（`read_gui_config` / `save_gui_config`），包含界面语言、主题、主题色与最近颜色；旧版写在 `config.json` 顶层的这些字段会在首次读取时迁移。Web 远程模式仍把语言与外观只存当前浏览器 localStorage，不写远程主机。鸿蒙端用 `prefs` 的 `guiConfig` 键保存同一份 JSON。
