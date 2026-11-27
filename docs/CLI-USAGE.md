# CLI 使用说明（随发布包附带）

发布包已内置 Node 运行时和全部依赖，**不需要在电脑上安装 Node.js**。以下操作均在发布包根目录（与 `bili-dl.cmd`、`node.exe` 同级的目录）执行。

## 启动方式

Windows 命令行（cmd / PowerShell）：

```bat
bili-dl.cmd --help
bili-dl.cmd video BV17AKg6CEYH
```

也可以直接调用内置 Node：

```bat
node.exe packages\cli\dist\index.js --help
```

首次运行会在包根目录创建 `data\`，其中 `config.json`、`cookies.json`、`state.json` 与下载缓存都保存在这里。绿色版请放在可写目录；安装版默认装到 `%LOCALAPPDATA%`，可正常写入。

## 命令

| 命令 | 用途 |
|---|---|
| `video <BV号或链接...>` | 下载单个/多个视频 |
| `user <空间链接或UID...>` | 下载 UP 主全部投稿 |
| `season <合集链接或season_id...>` | 下载合集（与 series 的 ID 会重合，必须显式选） |
| `series <列表链接或series_id...>` | 下载视频列表（与 season 的 ID 会重合，必须显式选） |
| `info <目标>` | 只解析信息，不下载 |
| `items <BV号...>` | 批量查询分 P / 时长 / 大小 / 封面 |
| `login` | 扫码登录并保存 Cookie |
| `auth status` | 查看登录状态 |
| `auth qr-start` / `auth qr-poll <key>` | 二维码登录 |
| `auth logout` | 退出登录并清除本地 Cookie |
| `config [键] [值...]` | 查看或修改配置 |

## 常用参数

| 参数 | 说明 |
|---|---|
| `-q, --quality <档位>` | 清晰度：360 / 480 / 720 / 1080 / 1080+ / 4k |
| `-dc, --codec <编码...>` | 编码优先级，如 `-dc av1 hevc avc` |
| `-p, --pages <范围>` | 选择项：合集按视频序号，单 BV 按分 P 号，如 `4-6`、`4,5(2)` |
| `--all-pages` | 下载多 P 视频的全部分 P |
| `-d, --dir <路径>` | 下载目录（默认 `./download`） |
| `--concurrency <n>` | 并发数 |
| `--guest` | 跳过登录提示，以游客模式下载（最高约 480P） |
| `--dry-run` | 只解析，不下载 |
| `-f, --force` | 强制重新下载并覆盖 |
| `--json` | 以 NDJSON 输出（GUI 内部使用） |

## 示例

```bat
bili-dl.cmd login
bili-dl.cmd video BV17AKg6CEYH -q 1080
bili-dl.cmd video BV1VV4y1U7Kn -p 4-6
bili-dl.cmd user https://space.bilibili.com/23441875
bili-dl.cmd season "https://space.bilibili.com/96575424/lists/1701588?type=season"
bili-dl.cmd series "https://space.bilibili.com/96575424/lists/1591574?type=series"
bili-dl.cmd config
bili-dl.cmd config concurrency 4
bili-dl.cmd auth logout
```

游客模式无需登录，但清晰度受限，充电/大会员内容不可下载。GUI 与 CLI 共用同一份 `data\`，登录一次两边都可用。
