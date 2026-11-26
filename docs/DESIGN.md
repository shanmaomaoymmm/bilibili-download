# bilibili-download 设计文档

## 1. 定位

从零编写的独立项目，不依赖 JiJiDownCore 的任何二进制或配置。借鉴其已验证经验（WBI 签名、清晰度降级、风控规避、临时目录隔离），全部逻辑重写。

- CLI 优先，Tauri + Vue 界面预留
- 所有状态落在项目目录 `data/`，不读写 `%APPDATA%` 等系统环境
- 访问 B 站一律直连，不走代理
- 整个项目目录拷走即可用（FFmpeg 除外，需系统可用或配置指定）

## 2. 技术栈

| 层 | 技术 | 职责 |
|---|---|---|
| 业务逻辑 | Node.js 22 + TypeScript 5 | 输入解析、B 站 API、WBI 签名、调度、配置、命名、CLI |
| 密集计算 | Rust 1.99 + napi-rs | DASH 分片并发下载、SHA-256 校验、DASH 音视频合成 |
| GUI 预留 | Tauri 2 + Vue 3 | 骨架；后期经 sidecar 调用 CLI 的 `--json` 模式 |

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

`Reporter` 接口（`log` / `progress` / `ask` / `qrcode`）是 CLI 与 GUI 的解耦点：CLI 打到终端，GUI 把 JSON 事件转发到前端弹窗/进度条。

## 4. 四类输入

| 输入 | 接口 | 签名 | 实测 |
|---|---|---|---|
| BV 号 / 视频链接 | `x/web-interface/view` + `x/player/playurl` | 否 | ✅ |
| 用户空间 / UID | `x/space/wbi/arc/search` | **必须 WBI** | ✅ 14 个 BV |
| 合集 season | `x/polymer/web-space/seasons_archives_list` | 否 | ✅ 13 个 BV |
| 系列 series | `x/series/archives`（纯 ID 用 `x/series/series` 反查 mid） | 否 | ✅ 10 个 BV |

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
2. 清晰度：优先配置值，否则自动取视频支持的最高档（120→112→100→64 降级）
3. 视频/音频流分别下载到 `data/tmp/{bvid}_p{N}/`，分片并发 + `maxRetries`
4. **CDN 轮换**：主 URL 403 时依次尝试 `backupUrl`（实测某视频主 CDN 稳定 403，备用 CDN 成功）
5. FFmpeg stream copy 合成 MP4，输出目录原子写入
6. 完成后清理临时目录，状态写入 `data/state.json`

## 8. 关键实现发现（踩坑记录）

| 问题 | 原因 | 解决 |
|---|---|---|
| 原生 `https.request` 全部 412 | TLS 指纹被 B 站识别 | 改用 Node 内置 `fetch`(undici) |
| 带 `Origin` 头更易 412 | 风控策略 | 空间接口只带 `Referer` |
| 签名 w_rid 不匹配 | `encodeURIComponent` 与 `urlencode` 编码差异 | 用 `URLSearchParams` |
| 高频请求 IP 临时封禁 | B 站按出口 IP 限流 | 退避重试；实测等待后恢复 |
| 游客部分视频 CDN 403 | 主 CDN 节点拒绝 | 使用 `backupUrl` 轮换 |
| `ffmpeg-next` 无法链接 | 本机 gyan FFmpeg 无开发库 | Rust 层封装 FFmpeg 可执行文件调用 |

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
  "allPages": false,
  "autoQualityFallback": true,
  "ffmpegPath": ""
}
```

三个命名模板均可配置：

- `namingTemplate`（文件名）：变量 `title` / `bvid` / `aid` / `owner` / `ownerMid` / `page` / `part` / `quality` / `cid`。
- `multiPageDirTemplate`（单个 BV 含多 P 时的子目录）：变量 `title` / `bvid` / `aid` / `owner` / `ownerMid`。
- `collectionDirTemplate`（合集/系列/用户的子目录）：变量 `name` / `id` / `kind`。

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

全局选项：`-d/--dir`、`-c/--concurrency`、`-q/--quality`、`-p/--pages`、`--all-pages`、`--dry-run`、`--guest`、`--json`、`--max-pages`。

### -p 选择语法

`packages/core/src/scheduler/selection.ts` 解析，统一模型为「选择器列表」，每项 `{ from, to, pages? }`，支持列表、范围与括号混合：`4,5,6` / `4-6` / `4(1,3-5)` / `4,5(2)` / `4-6(2)`。按顶层逗号切分（忽略括号内逗号），括号未闭合、范围倒置、序号为 0 均报错。

应用规则（`runDownload`）：
- 集合来源（user/season/series 的 `VideoRef` 带 `collection` 与 `index`）：`selectedIndices` 按序号筛选视频；`pagesForIndex` 取该序号括号内的分 P 覆盖，无括号则全部分 P。
- 单 BV：选择序号即分 P 号，过滤视频实际分 P。
- 无 `-p`：默认全下（全部分 P / 全部视频）；URL 带 `?p=N` 时仅下该 P。
- 越界分 P 自动忽略并告警。

实测：合集 `-p 4,5(2)` 精确选中第 4 项（全部 P）与第 5 项（第 2 P）；系列 `-p 4-6` 选中 3 项；多 P BV `-p 5-6` 在干净目录只产出第 5、6 P 两个文件。

### 构建

`pnpm build:cli` 一条命令完成全量构建（`scripts/build-cli.mjs`，跨平台不依赖 shell 的 rm/cp）：
1. 清理上次产物（`packages/core/dist`、`packages/cli/dist`、`bili_native.node`）；
2. `cargo build --release` 编译 Rust 引擎；
3. 按平台复制动态库为 `bili_native.node`；
4. 编译 TypeScript（core → cli）。

`pnpm build:cli:fast`（`--no-native`）跳过 Rust 编译与 `.node` 清理，仅重编 TS，适合只改业务逻辑时快速迭代。

## 12. 测试

测试链接与用例放在 `tests/`，已加入 `.gitignore`，不提交到仓库。
