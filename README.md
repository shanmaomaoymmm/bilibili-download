# bilibili-download

可移植的 B 站下载命令行工具：TypeScript 处理业务逻辑，Rust 处理下载与音视频合成，预留 Tauri + Vue 图形界面。

## 快速开始

```bash
# 1. 安装依赖并编译
pnpm install
pnpm native:build          # 编译 Rust 下载引擎
cp target/release/bili_native.dll packages/native/bili_native.node
pnpm build                 # 编译 TypeScript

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
| `--all-pages` | 下载多 P 视频全部分 P |
| `--dry-run` | 只解析不下载 |
| `--guest` | 跳过登录提示 |
| `--json` | NDJSON 输出（供 GUI 消费） |
| `--max-pages <n>` | 用户空间最多翻页数 |

## 配置

`data/config.json`，默认命名模板 `{title}_{bvid}_{owner}_{page}.mp4`，可用变量见 [设计文档](docs/DESIGN.md)。

```bash
node packages/cli/dist/index.js config
node packages/cli/dist/index.js config namingTemplate '{title}_{bvid}.mp4'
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
