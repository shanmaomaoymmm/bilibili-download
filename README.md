# bilibili-download

可移植的 B 站下载命令行工具：TypeScript 处理业务逻辑，Rust 处理下载与音视频合成，预留 Tauri + Vue 图形界面。

## 快速开始

```bash
# 1. 安装依赖并编译（一条命令完成：清理旧产物 → 编译 Rust → 复制 .node → 编译 TS）
pnpm install
pnpm build:cli
#   仅改了 TS、想跳过 Rust 编译时用：pnpm build:cli:fast

# 2. 下载
node packages/cli/dist/index.js video BV17AKg6CEYH
node packages/cli/dist/index.js user https://space.bilibili.com/23441875
node packages/cli/dist/index.js season https://space.bilibili.com/96575424/lists/1701588?type=season
node packages/cli/dist/index.js series https://space.bilibili.com/96575424/lists/1591574?type=series

# 3. 登录（可选，解锁更高清晰度与大会员内容）
node packages/cli/dist/index.js login
```

首次运行未登录时会显示二维码，可选择扫码登录或游客模式。游客模式最高约 480P，充电/大会员视频不可下载。

## 依赖

- Node.js ≥ 20
- Rust 工具链（编译原生引擎）
- FFmpeg（合成音视频；默认自动探测 PATH 与 WinGet 安装位置，也可用 `config ffmpegPath <路径>` 指定）

## 选项

| 选项 | 说明 |
|---|---|
| `-d, --dir <path>` | 下载目录，默认 `./download` |
| `-c, --concurrency <n>` | 并发数，默认 2 |
| `-q, --quality <n>` | 清晰度，0 = 自动取最高 |
| `-p, --pages <spec>` | 选择下载项（见下方语法），不加默认全下 |
| `--all-pages` | 兼容旧用法；现在不加 `-p` 也默认全下 |
| `--dry-run` | 只解析不下载 |
| `--guest` | 跳过登录提示 |
| `--json` | NDJSON 输出（供 GUI 消费） |
| `--max-pages <n>` | 用户空间最多翻页数 |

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

- `season` / `series` / `user`：序号是**视频在列表中的位置**，括号是该视频的分 P。例：下载合集第 4、5、6 个视频 `-p 4-6`；下载第 4 个视频全部分 P + 第 5 个视频的第 2 P `-p 4,5(2)`。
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
| 单 P 视频 | `下载根/` | 直接放根目录 |
| 多 P 视频 | `下载根/{title}_{bvid}_{owner}/` | 每个分 P 一个文件，文件名含分 P 标题与页码 |
| 合集 / 系列 / 用户 | `下载根/{名称}_{id}/` | 该来源下全部视频放此目录 |

三种命名模板均可在配置中修改：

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

## 项目结构

```
packages/core/     TypeScript 业务逻辑（resolver / bili / auth / scheduler / engine）
packages/cli/      commander 命令行入口 + 终端 Reporter
packages/native/   napi-rs 绑定（Rust → Node）
crates/bili-core/  Rust 下载引擎（分片下载 / 校验 / FFmpeg 合成）
apps/desktop/      Tauri + Vue 界面骨架（后续开发）
docs/DESIGN.md     完整设计文档与踩坑记录
data/              运行时配置、Cookie、状态、临时文件（不提交）
download/          默认成品目录（不提交）
tests/             测试用例（不提交）
```

## 说明

- 访问 B 站直连，不使用代理
- 所有状态在项目目录内，不写系统环境
- 测试用例与运行时数据均不提交到仓库
