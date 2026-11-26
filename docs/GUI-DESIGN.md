# 桌面端（GUI）设计与实现

本文记录 Tauri + Vue 桌面端的架构、登录、数据持久化、三类解析交互与样式体系。CLI / core 的下载链路与踩坑记录见 [DESIGN.md](./DESIGN.md)，编码选型调研见 [CDP-CODEC-REPORT.md](./CDP-CODEC-REPORT.md)。

## 1. 定位与边界

桌面端不是另一套下载器，而是 CLI 的一层外壳：

- **业务逻辑复用 core**：解析、登录、调度都在 `@bili/core`；CLI 把它们暴露成子命令，GUI 通过 Tauri 命令以 `--json`（NDJSON）方式调用。GUI 里没有第二份 HTTP / WBI 签名 / 下载实现。
- **GUI 独有的数据**：解析历史与下载队列存在本地 SQLite，**CLI 不读写**这两张表（历史对命令行意义不大）。
- **状态仍落在项目目录**：配置、Cookie、状态、SQLite 都在 `data/`，不写 `%APPDATA__`；整个项目目录拷走即可用。
- 视觉目标：Windows 11 Fluent / Mica，自定义标题栏、浅色/深色主题。

## 2. 技术栈与目录

| 层 | 技术 | 职责 |
|---|---|---|
| 界面 | Vue 3 + TypeScript + Vite | 组件、交互、状态（单一 composable） |
| 桥接 | Tauri 2（Rust） | 调用 CLI、管理子进程、读写 SQLite、打开浏览器 |
| 业务 | `@bili/core` + `@bili/cli` | 解析、登录、下载（与终端共用） |
| 存储 | rusqlite（bundled SQLite） | `inspect_history` / `download_queue` |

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
│       ├── FluentIcon.vue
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
- 解析、登录、历史/队列是**同步请求-响应式**命令，直接 `invoke` 拿返回值，不走事件流。
- `run_cli` 在 Windows 用 `CREATE_NO_WINDOW` 启动，避免额外弹出控制台；同一时刻只允许一个子进程，新的启动会先 kill 旧的。取消走 `cancel_cli`，Rust 侧轮询 `try_wait` 而不是持锁阻塞。

## 4. Tauri 命令清单

定义在 `src-tauri/src/main.rs`，统一在 `generate_handler!` 注册。

| 命令 | 参数 | 作用 |
|---|---|---|
| `run_cli` | `args: string[]`, `run_id` | 启动 CLI `--json`，逐行 emit `cli-line`，结束 emit `cli-done` |
| `cancel_cli` | — | 终止当前 CLI 子进程 |
| `read_config` / `save_config` | `value?` | 读写 `data/config.json`；首次缺失时委托 CLI 生成默认配置，避免默认值漂移 |
| `cli_path` | — | 返回 `packages/cli/dist/index.js` 路径（设置页展示） |
| `inspect_video` | `target` | 同步调用 `info --json`，返回结构化解析结果（含封面原始 URL） |
| `list_inspect_history` | `limit?` | 读取解析历史（按时间倒序） |
| `push_inspect_history` | `HistoryRecord` | 写入/更新解析历史，按 `bvid` upsert，保留最近 50 条 |
| `list_download_queue` | — | 读取下载队列 |
| `upsert_download_queue` | `TaskRecord` | 按任务 id upsert 队列项 |
| `clear_download_queue` | `keepIds: string[]` | 清空队列，保留仍在运行的任务 |
| `auth_status` | — | 调用 CLI `auth status`，返回登录态 |
| `auth_qr_start` | — | 调用 CLI `auth qr-start`，返回 `key` / `url` / `qrDataUrl` |
| `auth_qr_poll` | `key` | 调用 CLI `auth qr-poll`，返回 `pending` / `success` / `expired` |
| `open_user_space` | `mid` | 用系统默认浏览器打开 `https://space.bilibili.com/<mid>` |

## 5. 登录与用户态

- **core 抽出三个函数**：`getLoginState`、`createQrLogin`、`pollQrLogin`，与终端 `login` 命令共用同一套扫码流程（生成 → 2 秒轮询 → Cookie 落 `data/cookies.json`）。`LoginState` 增加 `face` 字段供头像展示。
- **CLI 子命令**：`auth status` / `auth qr-start` / `auth qr-poll <key>`，以 NDJSON 输出 `auth-status` / `auth-qr`（含 `qrDataUrl`）/ `auth-poll` 事件。GUI 的扫码登录没有另写 HTTP 流程。
- **导航用户区**（`NavPane.vue`）：已登录显示当前用户头像（`face`）与昵称（`uname`），未登录昵称显示「登录」；移除了旧的「N 个已完成」字样。
  - 已登录点击 → `open_user_space(mid)`，用系统默认浏览器打开该用户 B 站主页。
  - 未登录点击 → 弹出 `LoginDialog.vue`：展示二维码图片，2 秒轮询扫码状态，3 分钟过期后可刷新；扫码成功自动刷新登录态并关闭弹窗。

## 6. 数据持久化（SQLite）

数据库文件 `data/app.sqlite`，使用 bundled `rusqlite`，两张表**职责完全分开**。

### 6.1 `inspect_history` —— 解析链接的历史

| 字段 | 说明 |
|---|---|
| `input` | 用户输入的链接 / BV / UID / 合集链接 |
| `title` / `owner` | 标题与作者 |
| `bvid` | 唯一标识：视频为 BVID，用户为 `uid:<mid>`，合集为 `season:<id>` |
| `at` | Unix 毫秒时间戳 |
| `kind` | `video` / `user` / `season` |
| `result` | 完整解析结果 `InspectResult` 的 JSON，供点击历史项时秒级恢复界面 |

- 按 `bvid` upsert（同一目标再次解析会更新时间并置顶），SQL 侧只保留最近 50 条，界面展示 12 条。
- 旧结构（缺 `result` 列）不做字段级迁移：`open_db` 用 `PRAGMA table_info` 检测后直接删表重建。旧记录没有缓存结果，留着也无法秒开，故一并清空。

### 6.2 `download_queue` —— 下载队列记录

- 按任务 id upsert，与解析历史**分表**；演示任务不入库。
- 「清空队列」调用 `clear_download_queue` 并保留仍在运行的任务。

前端不再用 `localStorage` 存历史 / 队列；`useAppState` 通过上面的命令读写，队列变更由 deep watch 持久化。

### 6.3 历史面板交互

- 三类历史在**同一个全局面板**里一起显示，不随当前选项卡切换。
- **没有筛选按钮**；每条记录的类型徽标（视频 / UP 主 / 合集）显示在时间上方。
- 点击条目：按 `kind` 切到对应选项卡、回填输入框；先用 `result` 缓存**同步恢复**上次的解析结果与选择态（无空白等待），随后**后台静默重新解析**，数据返回后直接覆盖界面。缓存损坏或后台失败时保留缓存显示，不打断用户。快速连点由递增的 `inspectSeq` 保证只有最新请求能写入界面。

## 7. 三类解析交互

### 7.1 统一的两阶段

视频 / UP 主 / 合集都走「**解析 → 选择 → 下载**」，不再有「UP 主/合集直接一键下载」：

1. 解析前：三个选项卡共用 `BvParsePanel.vue`，切换时只改输入框标签与占位文案；下方是全局历史面板。
2. 解析后：视频进入 `BvResultView.vue`（分 P 列表）；UP 主与合集进入 `ListResultView.vue`（投稿/视频列表 + 批量操作）。

### 7.2 解析数据（core）

`InspectItem` 增加 `pic` / `duration` / `pages`，`InspectList` 增加 `cover` / `ownerMid`：

- 列表解析时并发探测前 40 条视频的 `videoInfo`，拿准确时长、封面和各视频的分 P 列表。
- UP 主信息卡用**正方形头像**（`card` 接口取 `face`）；合集信息卡用**长方形封面**（取第一条视频的横版 `pic`）。
- 列表项封面统一为横版缩略图。

### 7.3 列表项与分 P 下拉

`ListItemCard.vue` 结构：`复选框 → 横版封面 → 序号 → 标题/时长/UP 主 → 操作行（清晰度 ▾、编码 ▾、可选「分 P ▾」、下载）`。

- 多 P 视频在**编码下拉右侧**出现分 P 下拉（用原生 `details/summary` 实现），里面是复选框列表：第一项「选择全部」默认勾选。
- 联动规则：勾选「选择全部」→ 所有分 P 勾选且该项左侧复选框自动勾选；取消「选择全部」→ 所有分 P 清空且该项左侧复选框取消勾选。**单 P 视频不显示该下拉**。
- 状态模型：`listSelected`（按 index 勾选的项）+ `itemPages`（`Record<index, Set<page>>`）。

分 P 选择最终拼成 CLI 原生的 `-p "1(1,2),3(2),5"` 语法（选中项 + 该项所选分 P），详见 [DESIGN.md](./DESIGN.md) 的 `-p 选择语法`，**无需新增下载命令**。

### 7.4 编码优先级拖拽

批量栏三个编码块可水平拖动重排（`onCodecDragStart` / `onCodecDragOver` / `onCodecDrop` / `endCodecDrag`）。

早期实现在 `dragstart` 里没调用 `dataTransfer.setData()`，在 Tauri 的 WebView2 内核下拖拽不会启动。现在 `dragstart` 设置 `effectAllowed='move'` 与 `setData('text/plain', c)`，`dragover` 设置 `dropEffect='move'`，`drop` 从 dataTransfer 兜底读取来源编码。

列表项里的清晰度 / 编码下拉目前为只读展示，单项下载跟随右侧批量栏参数（批量栏作为全局主控，避免单项与批量语义冲突）；分 P 下拉完全可交互。

界面效果见 [screenshot-fluent.png](./screenshot-fluent.png)（视频解析后的分 P 选择与批量操作面板，含官方 Fluent 按钮、复选框、下拉与开关）。

## 8. 样式体系（SCSS + Fluent UI Web Components）

交互控件改用微软官方的 **Fluent UI Web Components**（`@fluentui/web-components` + `@fluentui/tokens`），
卡片 / 布局 / Mica 材质仍由 SCSS 负责。组件私有样式下沉到各自的 `<style scoped lang="scss">`：

| 文件 | 内容 |
|---|---|
| `fluent.ts` | 按需注册所用 `fluent-*` 组件；`applyFluentTheme(dark)` 用 `setTheme` 下发主题 |
| `_tokens.scss` | 主题 CSS 变量 + Sass 变量 / mixin（`ellipsis`、`card-surface`） |
| `fluent.scss` | 重置、字体、卡片 / 标题 / 徽标 / 工具类（控件样式已移除，交给官方组件） |
| `layout.scss` | 页面骨架与跨组件布局（page / workspace / col / card-head / 任务条目 / path-card） |
| `FluentInput.vue` / `FluentSelect.vue` | 把官方控件的事件模型适配成 Vue `v-model` 的薄封装 |

### 8.1 以实际代码为准（微软文档有误，务必按此实现）

按 `@fluentui/web-components@3.2.5` 与 `@fluentui/tokens@1.0.0-alpha.25` 的真实运行时源码为准（**不要信 JSDoc 注释与 `custom-elements.json`，它们已过期**）：

- **注册方式**：v3 没有旧文档的 `provideFluentDesignSystem().register(...)`。改为各自 `import '@fluentui/web-components/button.js'`（内部执行 `Button.define(definition)`）。标签前缀实际为 `fluent-`。
- **真实标签由各 `*.options.js` 的 `tagName` 常量决定**：
  - option 是 `fluent-option`（`option.options.js`: `tagName = \`${prefix}-option\``，自 3.0.0-rc.16 / PR #36095 起）。`custom-elements.json` 与 `option.js` 的 JSDoc 里写的 `fluent-dropdown-option` 是过期残留 —— 包里根本没有 `dropdown-option/` 目录，运行时不存在这个自定义元素；误用会得到无样式、无 `value` 属性的未升级元素，直接让下拉框失效。
  - textarea 是 `fluent-textarea`（`textarea.options.js`），不是 JSDoc 里的 `fluent-text-area`。
  - 本项目模板实际用到：`fluent-button`、`fluent-toggle-button`、`fluent-checkbox`、`fluent-switch`、`fluent-text-input`、`fluent-dropdown` + `fluent-listbox` + `fluent-option`、`fluent-tablist` + `fluent-tab`。
- **按钮 appearance** 实际取值为 `primary` / `outline` / `subtle` / `transparent`，**没有** `accent`。
- **主题**：`setTheme(theme, node?)` 接受扁平对象，把每个 key 写成 `--<key>` CSS 变量（经 adoptedStyleSheets，能穿透 shadow DOM）。明暗主题对象用 `@fluentui/tokens` 的 `webLightTheme` / `webDarkTheme`；本项目在 `applyFluentTheme` 里覆盖几个品牌色。
- **text-input** 用 `current-value` 属性驱动，内部把 input 转成在 host 上派发的 `change`；没有 `input` 事件，故用 `FluentInput.vue` 适配。
- **dropdown** 的 `value` 取选中 option 的 `value`，选中变化派发 `change`；用 `FluentSelect.vue` 适配 `v-model`。两个必须注意的点（源码 `dropdown.base.js` / `listbox.js`）：
  1. 下拉的默认 slot 只接受一个 `<fluent-listbox>`（`slotchangeHandler` 用 `assignedElements().find(isListbox)`），因此 options 必须包在 `fluent-listbox` 里，且 `listbox.js` 要单独注册；直接把 option 放到 dropdown 下不会建立 listbox，`selectedOptions` 恒为空。
  2. 控件显示文本来自 `selectedOptions`（被选中 option 的 `text`），而 `:value` 写到 host 上只映射到 `initialValue`（button 型下拉不读取它）；必须在匹配的 `<fluent-option>` 上绑定 `:selected.prop="..."`，控件才会显示当前值，否则一片空白。
- **tablist** 用 `activeid` 同步选中项，`change` 事件载荷为 `activetab`。
- **布尔属性**（checkbox/switch 的 `checked`、toggle-button 的 `pressed`）在 Vue 里用 `.prop` 绑定（`:checked.prop="..."`），保证用户交互后状态能正确回写。
- **Vite** 需配置 `template.compilerOptions.isCustomElement = (tag) => tag.startsWith('fluent-')`，否则 Vue 会把 `fluent-*` 当未注册组件处理。

明暗切换在 `toggleTheme()` 里同时更新 `data-theme`（Mica 卡片）、`applyFluentTheme`（官方控件）与窗口 `win.setTheme`。
旧的 `.btn` / `.field` / `.chip` / `.switch` / `.segmented` 全局样式已删除。

## 9. 构建与验证

```bash
pnpm --filter @bili/core build        # core 类型检查 + 编译
pnpm --filter @bili/cli build         # CLI 类型检查 + 编译
pnpm --filter @bili/desktop build     # 桌面前端 Vite 构建
cargo check --manifest-path apps/desktop/src-tauri/Cargo.toml   # Rust 桥接检查
pnpm --filter @bili/desktop tauri dev # 开发模式
```

注意事项：

- 部分环境的 bash `PATH` 里没有 `cargo`，可用 `~/.cargo/bin/cargo.exe`（Windows）。
- `pnpm install` 若报 `ERR_PNPM_IGNORED_BUILDS`，说明本地 pnpm 版本低于仓库锁定的 `packageManager`，升级即可；仓库已通过 `allowBuilds` 放行 esbuild。
- 曾出现过 cargo 残留进程导致的构建锁冲突，确认无残留 `cargo` / `rustc` 进程后重试即可。

## 10. 已知边界

- 列表项的清晰度 / 编码下拉为只读（见 7.4）。
- `QuickDownload.vue` 与 `startDownload` 保留但不再由 `DownloadPage` 渲染（三类统一走解析式）。
- 合集链接若 B 站接口对游客态返回 `-404`（需登录或已失效），属既有接口行为；其封面 / 时长 / 分 P 填充逻辑与 UP 主分支共用，已通过 UP 主解析实测覆盖。
