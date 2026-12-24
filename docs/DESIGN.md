# bilibili-download 设计文档

> 本文覆盖 CLI / core 的下载链路与设计决策。Tauri + Vue 桌面端的架构、登录、SQLite 持久化与三类解析交互见 [GUI-DESIGN.md](./GUI-DESIGN.md)。

## 1. 定位

从零编写的独立项目，不依赖 JiJiDownCore 的任何二进制或配置。借鉴其已验证经验（WBI 签名、清晰度降级、风控规避、临时目录隔离），全部逻辑重写。

- CLI 优先，Tauri + Vue 图形界面已实现（见 [GUI-DESIGN.md](./GUI-DESIGN.md)）
- 所有状态落在项目目录 `data/`，不读写 `%APPDATA%` 等系统环境
- 访问B站一律直连，不走代理
- 整个项目目录拷走即可用（FFmpeg 除外，需系统可用或配置指定）

## 2. 技术栈

| 层 | 技术 | 职责 |
|---|---|---|
| 业务逻辑 | Rust（crates/bili-cli + bili-core） | 输入解析、B站 API、WBI 签名、下载调度、配置、命名、CLI |
| 密集计算 | Rust 1.99 + napi-rs | DASH 分片并发下载、SHA-256 校验、DASH 音视频合成 |
| GUI | Tauri 2 + Vue 3 | 桌面界面；经 Tauri 命令调用 CLI 的 `--json` 模式，登录/历史/队列见 [GUI-DESIGN.md](./GUI-DESIGN.md) |

## 3. 架构

```
CLI ─┐
     ├─→ @bili/core (run(command, options, reporter))
GUI ─┘         ├─ resolver  四类输入解析
               ├─ bili      API 客户端 + WBI 签名
               ├─ auth      二维码登录 / 游客模式
               ├─ scheduler 并发调度 + 断点状态 + 命名
               └─ engine → napi → bili-core (Rust)
                              ├─ 分片下载 (HTTP Range)
                              ├─ SHA-256
                              └─ FFmpeg 合成
```

`Reporter` 接口（`log` / `progress` / `ask` / `qrcode`，以及可选的 `plan` / `item` / `progressItem` 附加事件）是 CLI 与 GUI 的解耦点：CLI 打到终端，GUI 把 JSON 事件转发到前端弹窗/进度条。这些可选方法终端 Reporter 不实现，因此普通 CLI 输出完全不变；GUI 的 NDJSON 模式据此输出下载计划（每个分 P 的 bvid/page/title/pic/file/relPath/owner/source/collectionName/collectionKind/index）、单项完成状态与单项字节进度（`progress-item`：percent/stage）。前端任务队列按此扁平化为「每个视频一行」，标注 UP 主、BV 号、Pn 与合集/视频列表来源，并显示逐行下载进度条。进度由 core 层轮询分片落盘字节 + CDN 探测总大小算出（不改 Rust 内核），分阶段加权：视频流 0~78%、音频流 78~96%、合成 96~99%。

## 4. 四类输入

| 输入 | 接口 | 签名 | 实测 |
|---|---|---|---|
| BV 号 / 视频链接 | `x/web-interface/view` + `x/player/playurl` | 否 | ✅ |
| 用户空间 / UID | `x/space/wbi/arc/search` | **必须 WBI** | ✅ 14 个 BV |
| 合集 season | `x/polymer/web-space/seasons_archives_list` | 否 | ✅ 13 个 BV |
| 系列 series | `x/series/archives`（纯 ID 用 `x/series/series` 反查 mid） | 否 | ✅ 10 个 BV |

**输入类型由调用方显式决定，不按数字猜测**：GUI 的五个具体选项卡（`info --kind video|user|season|series|collection`）与 CLI 子命令一一对应；最左侧另有「自动」页签，是用户主动选择的识别入口，只按链接格式判断，纯数字仍不猜。UID、season_id、series_id 都是纯数字且取值重合，靠输入内容猜类型会串台。链接只负责提取对应 ID：user 取 `space.bilibili.com/<mid>`，season/series 取 `/lists/<id>`，video 取 BV 号；手动页签格式不匹配时弹窗询问用户是否切换，不自动改类型，提取不到 ID 或接口返回空结果仍报「没找到」。

**解析不阻塞 GUI，超时按活动判断**：桌面端 `inspect_video` 是异步 Tauri 命令，CLI 子进程逐行输出 NDJSON，经 `inspect-line` 事件转发给前端。长列表解析每翻一页、视频每探测一个分 P 都会发 `progress` 事件；GUI 只在「最后活动时间」超过阈值（45 秒，大于 CLI 单次请求 25 秒超时）时取消进程并报「网络超时」。因此大合集可以正常解析很久，不会被固定墙钟超时误杀；真正的网络超时由 CLI 的 reqwest 错误明确映射为「网络超时」。

**season 与 series 不可合并**：底层是两个互不兼容的 API（`seasons_archives_list` 只认 season_id，`x/series/archives` + `x/series/series` 只认 series_id），各自独立的 `resolveSeason()` / `resolveSeries()`，CLI 也是独立子命令，没有任何“统一入口”或按接口试错的分支。

**实测：season_id 与 series_id 数值空间重合**：`1701588` 同时是 mid=96575424 的合集「马戏团说游戏」和 mid=119739368 的视频列表「南京师范大学」；`1591573`、`1591575` 也是双有效且分属不同用户。因此纯数字的含义只能由选项卡/子命令决定：合集 tab / `season` 按 season_id，视频列表 tab / `series` 按 series_id。两个选项卡的链接也可以带 `?type=season` / `?type=series` 明确格式，格式不匹配直接报「没找到」，绝不静默切到另一个接口。

`detectKind()` 仅作为不传类型时的兼容回退，其顺序为：BV 号 → `/lists/<id>` → `type=` → space → 裸 UID；`/lists/<id>` 必须先于 space 判断，避免裸合集链接被当成 UP 主。

## 5. WBI 签名

独立模块 `packages/core/src/bili/wbi.ts`，与登录凭据完全解耦：

- mixin key：从 `nav` 的 `img_key`/`sub_key`（**公开**，游客也可获取）经 64 位表重排后**取前 32 位**
- 签名：`wts` 时间戳 → 过滤值中的 `!'()*` → 按 key 排序 → `URLSearchParams` 编码 → `md5(query + mixin)` 得 `w_rid`
- 缓存 30 分钟；风控码 `-352/-412` 时刷新 key 重试

三个必须固化的坑（已逐项验证）：
1. mixin 取前 32 位，不是 64 位
2. 过滤作用在**参数值**上
3. 排序后再编码，且编码必须用 `URLSearchParams`（`encodeURIComponent` 会把 `/` 编码为 `%2F`，与 Python `urlencode` 不一致）

**签名不发送登录凭据**：签名输入只有参数 + 时间戳 + 公开 key。登录态通过独立的 `Cookie` 请求头注入，两者互不影响。游客态照样能正确签名。

## 6. 登录

- 首次运行未登录时：终端显示 ASCII 二维码 + 三选项（扫码登录 / 游客继续 / 退出），并说明游客限制
- 扫码端点：`passport.bilibili.com/x/passport-login/web/qrcode/generate` + `poll`（`api.bilibili.com` 同路径返回错误页）
- Cookie 从 poll 响应的 `Set-Cookie` 提取，保存到 `data/cookies.json`
- `--guest` 跳过提示，适合 CI/非交互环境
- `--json` 模式输出 `ask` 事件供 GUI 弹窗

## 7. 下载链路

1. `videoInfo` 取 aid/cid/分 P/作者；`playUrl` 取 `support_formats` 与 DASH 流
2. 清晰度：`-q` 接受语义档位 360/480/720/1080/1080+/4k/8k，不填取实际最高规格；解析与「缺档升一级」在 `quality.ts`，候选 qn 按优先级传入 `playUrl`。DASH 视频流按 id 降序返回，必须显式按候选 qn 匹配，不能取数组末尾；同档内先按 `-dc` 指定编码过滤（缺失则回退 AVC），再取最高 `frameRate` 与高码率
3. 视频/音频流分别下载到 `data/tmp/{bvid}_p{N}/`，分片并发 + `maxRetries`；每片用双缓冲（1MB×2）边收边写，一块落盘时另一块继续接收，不再整片驻留内存
4. **CDN 轮换**：主 URL 403 时依次尝试 `backupUrl`（实测某视频主 CDN 稳定 403，备用 CDN 成功）
5. FFmpeg stream copy 合成到 `目标.part.mp4`，成功后原子重命名为正式文件，避免半截成品
6. **断点续传**：分片文件 `.partN` 本身就是状态载体。续传时 `stat` 已落盘字节，用 `Range: bytes=<start+completed>-<end>` 请求剩余区间并 append 写入；校验响应 `Content-Range` 与请求一致，服务端忽略 Range（返回 200）则清空分片从头下。合并前逐片校验大小，合并后校验总大小，再原子重命名。借鉴 JiJiDownCore（`JiJiDownCore-win64.exe` / Go `pkg/jdm`）的分片状态思路。
7. Ctrl+C / 失败时只删合成到一半的临时成品，**保留 work 目录里的分片**供下次续传；下次启动只清理 `data/tmp` 中不含分片的空目录。`-f` 强制下载时先清空旧分片。
7. 完成后清理临时目录，状态写入 `data/state.json`

## 8. 关键实现发现（踩坑记录）

| 问题 | 原因 | 解决 |
|---|---|---|
| 原生 `https.request` 全部 412 | TLS 指纹被B站识别 | 改用 Node 内置 `fetch`(undici) |
| 带 `Origin` 头更易 412 | 风控策略 | 空间接口只带 `Referer` |
| 签名 w_rid 不匹配 | `encodeURIComponent` 与 `urlencode` 编码差异 | 用 `URLSearchParams` |
| 高频请求 IP 临时封禁 |B站按出口 IP 限流 | 退避重试；实测等待后恢复 |
| 游客部分视频 CDN 403 | 主 CDN 节点拒绝 | 使用 `backupUrl` 轮换 |
| `ffmpeg-next` 无法链接 | 本机 gyan FFmpeg 无开发库 | Rust 层封装 FFmpeg 可执行文件调用 |
| 成品只有 360P（state 却记录 120） | `dash.video` 按清晰度降序排列，代码取 `vids[len-1]` 命中最低档；`d.quality` 只是请求值 | 按流 `id` 选不超过目标档位的最高档，同档优先 AVC；`state.quality` 记录真实流 id |
| 音频偶尔只有 64kbps | `dash.audio` 顺序不保证，取末尾可能命中 30216 | 显式选 AAC（mp4a）中带宽最高者（通常 30280） |
| 旧低画质文件不会重下 | 目标文件存在即跳过 | 新增 `-f/--force`，覆盖重新下载 |
| `-c av1` 后并发 NaN、0 下载 | `-c` 同时是并发短选项，`parseInt('av1')` 得 NaN，`Array.from({length:NaN})` 为空 | 废弃 `-c` 并给出明确提示；并发只用 `--concurrency`，启动前校验正整数 |
| 下载缓存被误当作写盘缓冲 | 原实现整片下载完再读入内存 | Rust 分片下载改为双缓冲流式落盘；内存缓存只做同进程复用 |

## 9. 关于 aria2（调研结论：不引入）

aria2 只覆盖"URL→文件"下载这一段，而本项目 90% 逻辑（解析、签名、清晰度、DASH 获取、合并、命名）它都不负责；引入它会造成职责错配、外部 exe 依赖（破坏可移植性）、多连接分片加剧风控、以及 Node+Rust+aria2 三方状态同步复杂度。Rust 下载层已覆盖分片与断点续传能力。

## 10. 配置

`data/config.json`（首次运行自动创建）：

```json
{
  "downloadDir": "./download",
  "namingTemplate": "{title}_{bvid}_{owner}_{page}.mp4",
  "multiPageDirTemplate": "{title}_{bvid}_{owner}",
  "collectionDirTemplate": "{name}_{id}",
  "concurrency": 2,
  "quality": 0,
  "codec": "avc",
  "downloadCacheMB": 256,
  "allPages": false,
  "autoQualityFallback": true,
  "ffmpegPath": ""
}
```

三个命名模板均可配置：

- `namingTemplate`（文件名）：变量 `title` / `bvid` / `aid` / `owner` / `ownerMid` / `page` / `part` / `quality` / `cid`。
- `multiPageDirTemplate`（单个 BV 含多 P 时的子目录）：变量 `title` / `bvid` / `aid` / `owner` / `ownerMid`。
- `collectionDirTemplate`（合集/系列/用户的子目录）：变量 `name` / `id` / `kind`。

命名清洗在 `scheduler/naming.ts`：先剥 HTML 标签，再替换非法字符与控制字符，清掉首尾点/空白，并给 `CON`/`PRN`/`AUX`/`NUL`/`COM1-9`/`LPT1-9` 等保留设备名加前缀；单段长度受限以避开超长路径。单 P 视频渲染时 `{page}` 为空并去掉紧贴它的 `_`，因此默认模板不再产生 `_1`；多 P 视频（包括只选其中一 P）保留 `_1`/`_2`。

`downloadCacheMB` 默认 256，控制进程内下载内容 LRU 缓存；运行时上限被钳制为 `min(配置值, os.totalmem() × 20%)`，配置过大时日志告警但不写回配置文件。命中缓存时跳过网络下载、直接把内存中的流写盘。

目录生成规则（`resolveTargetDir`）：
- 来自 user/season/series 的 `VideoRef` 携带 `collection`（名称 + id），落入 `下载根/{collectionDirTemplate}`；
- 单 BV 多 P 落入 `下载根/{multiPageDirTemplate}`，各分 P 以 `namingTemplate` 命名；
- 单 BV 单 P 直接落入下载根目录。

为避免 Windows MAX_PATH（260）限制：目录名截断到 60 字符、文件名主体 90 字符且后缀在截断后追加；tmp 工作目录改用 task key 的 SHA-256 前 20 位，彻底避开中文长标题导致的超长路径。

## 11. 命令

```bash
bili-dl video   <BV号|链接>       [-p N]
bili-dl user    <UID|空间链接>
bili-dl season  <season_id|链接>
bili-dl series  <series_id|链接>
bili-dl login
bili-dl config [key] [value]
```

全局选项：`-d/--dir`、`--concurrency`、`-dc/--codec`、`-q/--quality`、`-p/--pages`、`--all-pages`、`--dry-run`、`-f/--force`、`--guest`、`--json`、`--max-pages`。并发数默认值来自配置文件而不是命令行硬编码，命令行值必须是正整数；`-c` 已废弃，传入时直接报错提示改用 `-dc` / `--concurrency`。

### -q 清晰度档位

`360 / 480 / 720 / 1080 / 1080+ / 4k / 8k`，不填（或 `0`/`auto`）取实际最高规格。全局选项行里的 `--concurrency` 与 `-dc/--codec` 均以实际帮助输出为准；`-dc` 是可变参数，可跟多个编码值。解析在 `packages/core/src/quality.ts`：

| 档位 | 主 qn | 同档候选（高帧率优先） |
|---|---|---|
| 360 | 16 | 16 |
| 480 | 32 | 32 |
| 720 | 64 | 74(720P60) → 64 |
| 1080 | 80 | 116(1080P60) → 80 |
| 1080+ | 112 | 116 → 112 |
| 4k | 120 | 120 → 125(HDR) → 126(杜比) |
| 8k | 127 | 127 |

候选列表 = 本档变体 + 所有更高档位变体，首个命中的 qn 胜出，因此「480 无片源 → 720」自动成立。旧数字 qn 映射回最近档位；非法输入列出可选值。实测：高帧率片源 `-q 1080` 得到 qn=116 @60fps，无 116 时落到 qn=80。

### -dc 视频编码

`packages/core/src/codec.ts` 解析 `avc`（默认）/ `hevc` / `av1`，非法值列出可选项；`parseCodecs()` 支持空格/逗号分隔或数组，去重后自动把 `avc` 追加到末尾作为兜底。`playUrl` 统一请求 `fnval=4048`（`fnval=16` 不下发 AV1；4048 对无 AV1 视频是超集），并按 `codecid` 7/12/13 过滤同档流：

- 按 `-dc` 给出的编码优先级从左到右尝试：`-dc av1 hevc` 先找 AV1，该档没有则找 HEVC，再没有才 AVC，最后才是任意编码。
- 同一编码内按最高 `frameRate`、高码率排序；不跨档降级，日志与 `state.codec` 记录实际编码。
- 默认 `avc` 的行为与修复前一致：`fnval=4048` 只是多返回 AV1 候选，过滤后仍选 AVC。

并发只能用 `--concurrency`，`-c` 已废弃并给出明确提示，避免 `-c av1` 被 `parseInt` 成 `NaN` 导致 worker 数为 0。编码不写入文件名，换编码重下需 `-f` 或 `-d` 分目录。实测 `-dc av1 -q 480` 得到 `av1,852,480`；无 AV1 片源加 `-dc av1` 会回退 AVC。

### -p 选择语法

`packages/core/src/scheduler/selection.ts` 解析，统一模型为「选择器列表」，每项 `{ from, to, pages? }`，支持列表、范围与括号混合：`4,5,6` / `4-6` / `4(1,3-5)` / `4,5(2)` / `4-6(2)`。按顶层逗号切分（忽略括号内逗号），括号未闭合、范围倒置、序号为 0 均报错。

应用规则（`runDownload`）：
- 集合来源（user/season/series 的 `VideoRef` 带 `collection` 与 `index`）：`selectedIndices` 按序号筛选视频；`pagesForIndex` 取该序号括号内的分 P 覆盖，无括号则全部分 P。
- 单 BV：选择序号即分 P 号，过滤视频实际分 P。
- 无 `-p`：默认全下（全部分 P / 全部视频）；URL 带 `?p=N` 时仅下该 P。
- 越界分 P 自动忽略并告警。

实测：合集 `-p 4,5(2)` 精确选中第 4 项（全部 P）与第 5 项（第 2 P）；系列 `-p 4-6` 选中 3 项；多 P BV `-p 5-6` 在干净目录只产出第 5、6 P 两个文件。

### 构建

CLI 已完全 Rust 化：`pnpm build:cli:rust`（`cargo build -p bili-cli --release`）产出独立二进制 `target/release/bili-dl(.exe)`，直接复用 `crates/bili-core` 的分片下载与 FFmpeg 合成，不再生成 `packages/*/dist` 或 `.node`。旧 TypeScript CLI 与 core 已备份到 `backup/cli-ts-0.1.0/`，并打上 git 标签 `pre-rust-cli`，仅用于回滚参考。

桌面开发时 `pnpm dev:gui` / `tauri dev` 已通过 `beforeDevCommand` 自动串入 `cargo build -p bili-cli`；纯前端 `pnpm --filter @bili/desktop dev` 不会重编 CLI。Tauri 桥接通过 `cli_binary()` 定位二进制（发布包在 exe 同级，开发模式在 `target/debug` / `target/release`），所有业务仍走 NDJSON 事件流。

Web 远程由 `bili-cli` 的 `web` 模块提供 axum HTTP 服务，`bili-dl -s --port 2636` 启动，监听 `0.0.0.0` 方便手机访问。前端通过 `src/bridge.ts` 把 Tauri invoke/event 映射到 `/api/invoke` 与 SSE `/api/events`，所以业务代码仍是一套。首次浏览器访问进入账户初始化，用户名与密码哈希写入 `data/config.json`（`webPasswordHash` 为 `salt$sha256(salt:password)`，不存明文），会话令牌只在服务进程内存中保存。桌面端设置页的远程开关通过 `web_remote_start/stop` 启停同一个 CLI 的 `-s` 进程；Web 端不暴露开关，只提供用户名/密码修改。Web 端下载目录改为文本输入，外观主题与主题色存浏览器 localStorage（不写入主机 config.json），队列打开文件走 `/files/*` 浏览器播放且隐藏「打开文件夹」，并增加窄屏布局。

发布由 `pnpm package`（`scripts/package.mjs`）完成：默认依次尝试 `x64`（`x86_64-pc-windows-msvc`）、`x86`（`i686-pc-windows-msvc`）、`arm64`（`aarch64-pc-windows-msvc`），也可通过位置参数只打指定架构。脚本先按目标 triple 编译 Rust CLI 与桌面前端，再把 `bili-dl.exe`、桌面前端 `web/`、`bili-dl.json` 标记和英文名 `CLI-USAGE.md` 放到每轮独立的 `.stage-<版本>-<架构>-*` 目录；随后 Tauri NSIS 通过临时 config 把该目录作为 `bundle.resources` 安装到 exe 同级，并额外产出同内容的绿色版 zip。产物命名为 `bili-dl_<版本>_win_<架构>_setup.exe` 与 `bili-dl_<版本>_win_<架构>_portable.zip`。发布包通过 `bili-dl.json` 标记根目录，GUI 与 CLI 脱离仓库后仍共用同一份 `data/`，且不再需要 Node.js。

## 12. 测试

测试链接与用例放在 `tests/`，已加入 `.gitignore`，不提交到仓库。
