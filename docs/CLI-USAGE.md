# CLI 使用说明（随发布包附带）

CLI 已完全用 Rust 实现，是独立可执行文件，**不需要在电脑上安装 Node.js**。以下操作均在发布包根目录（与 `bili-dl.exe`、`bili-desktop.exe` 同级的目录）执行。

## 启动方式

Windows 命令行（cmd / PowerShell）：

```bat
bili-dl.exe --help
bili-dl.exe video BV17AKg6CEYH
```

首次运行会在包根目录创建 `data\`，其中 `config.json`、`cookies.json`、`state.json`、`webauthn.json` 与下载缓存都保存在这里。绿色版请放在可写目录；安装版默认装到 `%LOCALAPPDATA%`，可正常写入。

## Web 远程模式

```bat
bili-dl.exe -s
bili-dl.exe -s --port 2636
```

`-s` / `--serve` 启动 Web 远程服务，端口默认 `2636`。服务监听 `0.0.0.0`，在同一局域网用手机或另一台电脑访问 `http://<主机IP>:2636`。

CLI 启动服务**不需要预先设置账户**：未设置 `webUsername` / `webPasswordHash` 时，浏览器打开会进入账户初始化页面，在页面内设置用户名和密码；之后需要登录。密码规则：**至少 6 位，且不能全是数字**，首次设置时需要二次确认。用户名/密码保存在 `data\config.json` 的 `webUsername` / `webPasswordHash` 字段，密码只存哈希。桌面端「设置 → Web 远程」也可以修改账户密码（同样需要二次确认）并打开/关闭远程服务；**桌面端必须先设置用户名和密码才能勾选开启 Web 远程**。

Web 界面复用桌面端界面，但有三点差异：下载目录用文本输入框指定远程主机上的路径；外观主题与主题色保存在当前浏览器 localStorage（不写入主机 config.json），主题色固定手动选色、不显示「自动 / 手动」下拉且色板常驻；任务队列的「打开视频」改为浏览器播放，并隐藏「打开文件夹」。

**会话有效期：24 小时。** 登录（密码或通行密钥）后浏览器凭据 24 小时有效，超时自动回到登录页，需要重新登录。

**WebAuthn 通行密钥（无密码登录）**：在 Web 端「设置 → Web 远程 → 通行密钥」注册后，登录页会出现「使用通行密钥登录」，可用指纹 / 人脸 / PIN 免密登录。凭据（公钥）保存在 `data\webauthn.json`，不存私钥。可用 `bili-dl webauthn list` 查看、`bili-dl webauthn revoke <id前缀>` 撤销；桌面端「设置 → Web 远程 → 通行密钥」也可撤销，两端共用同一份凭据库。

**恢复未初始化状态**：在桌面端「设置 → Web 远程」把「远程用户名」清空后点「保存远程设置」，会弹框确认，然后删除 Web 登录用户和全部通行密钥、停止远程服务；CLI 也可用 `bili-dl web-remote reset` 做同样的事。下次浏览器打开会重新进入账户初始化页面。

> 注意：WebAuthn 要求安全上下文，只有 `localhost` 或 HTTPS 域名可用。用 `http://<局域网IP>:2636` 在手机上访问时浏览器会禁用通行密钥，此时仍可用密码登录；如需手机免密登录，请通过 HTTPS（如反向代理配置证书）以域名访问。

## 命令

| 命令 | 用途 |
|---|---|
| `video <BV号或链接...>` | 下载单个/多个视频；支持 b23.tv 短链（跟随跳转到 BV / av 号） |
| `user <空间链接或UID...>` | 下载 UP 主全部投稿 |
| `season <合集链接或season_id...>` | 下载合集（与 series 的 ID 会重合，必须显式选） |
| `series <列表链接或series_id...>` | 下载视频列表（与 season 的 ID 会重合，必须显式选） |
| `collection <分享链接\|二维码图片\|act_id:lottery_id...>` | 下载B站数字收藏集（装扮收藏集）的卡面图与动画，无需登录 |
| `info <目标>` | 只解析信息，不下载；加 `--kind collection` 解析装扮收藏集 |
| `items <BV号...>` | 批量查询分 P / 时长 / 大小 / 封面 |
| `login` | 扫码登录并保存 Cookie |
| `auth status` | 查看登录状态 |
| `auth qr-start` / `auth qr-poll <key>` | 二维码登录 |
| `auth logout` | 退出登录并清除本地 Cookie |
| `config [键] [值...]` | 查看或修改配置 |
| `webauthn list` | 列出已注册的通行密钥 |
| `webauthn revoke <id前缀>` | 撤销指定通行密钥（令牌） |
| `web-remote reset` | 清空 Web 登录账户与全部通行密钥，恢复首次设置状态 |

## 常用参数

| 参数 | 说明 |
|---|---|
| `-q, --quality <档位>` | 清晰度：360 / 480 / 720 / 1080 / 1080+ / 4k / 8k |
| `-dc, --codec <编码...>` | 编码优先级，如 `-dc av1 hevc avc` |
| `-p, --pages <范围>` | 选择项：合集按视频序号，单 BV 按分 P 号，如 `4-6`、`4,5(2)` |
| `--all-pages` | 下载多 P 视频的全部分 P |
| `--assets <类型>` | 仅 `collection` 使用：`image,video,watermark` 或 `all`，逗号分隔，默认 `image,video` |
| `--limit <n>` | 仅 `collection` 使用：只下载前 N 个资产，便于预览/测试 |
| `-d, --dir <路径>` | 下载目录（默认取系统下载目录，在 config 首次生成时写入；已有配置不变） |
| `--concurrency <n>` | 并发数 |
| `--guest` | 跳过登录提示，以游客模式下载（最高约 480P） |
| `--dry-run` | 只解析，不下载 |
| `-f, --force` | 强制重新下载并覆盖 |
| `-s, --serve` | 启动 Web 远程服务（默认端口 2636） |
| `--port <端口>` | Web 远程端口，配合 `-s` 使用 |
| `--json` | 以 NDJSON 输出（GUI 内部使用） |

## 示例

```bat
bili-dl.exe login
bili-dl.exe video BV17AKg6CEYH -q 1080
bili-dl.exe video BV1VV4y1U7Kn -p 4-6
bili-dl.exe video "https://b23.tv/yRRXVZP"      :: b23.tv 短链自动解析为 BV 号
bili-dl.exe user https://space.bilibili.com/23441875
bili-dl.exe season "https://space.bilibili.com/96575424/lists/1701588?type=season"
bili-dl.exe series "https://space.bilibili.com/96575424/lists/1591574?type=series"
bili-dl.exe info "https://b23.tv/SNCyKl8" --kind collection
bili-dl.exe collection "https://b23.tv/SNCyKl8" --assets image,video
bili-dl.exe collection "C:\path\to\qrcode.png" --assets all --limit 5
bili-dl.exe collection 100858:100859 -d .\download
bili-dl.exe config
bili-dl.exe config concurrency 4
bili-dl.exe auth logout
```

装扮收藏集下载不需要登录：`collection` 直接读取公开的收藏集详情接口，视频/图片是 CDN 直链，因此 `-q` / `-dc` 对它无效。分享二维码图片由 CLI 本地解码成链接（内部命令 `qr-decode <图片路径> --json` 只解码不下载，GUI 用它先解出链接再发起解析）；若链接只带 `act_id`，会尝试 `act_id+1` 或活动列表反查 `lottery_id`。下载按活动名分目录：卡面图在 `img/`，无水印动画在 `video/`，水印动画在 `watermark_video/`；同名同大小的文件默认跳过，`-f` 覆盖。

视频链接支持 b23.tv 短链：`video` / `info` 会跟随跳转到 `www.bilibili.com/video/BV…` 或 `av<aid>`，后者由 `x/web-interface/view?aid=` 换成 BV 号；解析阶段就把短链转成 BV 号，下载时不再依赖短链是否仍有效。短链看不出资源类型，默认按视频解释；收藏集短链必须显式加 `--kind collection`（GUI 里选「装扮收藏集」选项卡即如此）。

游客模式无需登录，但清晰度受限，充电/大会员内容不可下载。GUI 与 CLI 共用同一份 `data\`，登录一次两边都可用。

## 清晰度（-q）

| 写法 | 目标档位 | 说明 |
|---|---|---|
| 不填 / `0` / `auto` | 实际最高规格 | 取该视频可下载的最高档（含 4K / 8K 等，若片源支持） |
| `360` / `480` | 360P / 480P | |
| `720` | 720P | 若有 720P60 则自动取 60 帧 |
| `1080` | 1080P | 若有 1080P60 则自动取 60 帧 |
| `1080+` | 1080P 高码率 / 60 帧 | |
| `4k` | 4K | 含 HDR / 杜比视界变体 |
| `8k` | 8K | 需大会员及片源支持 |

- 帧率**不用指定**：同一档位自动取最高帧率（如 720P60 优先于 720P30）。
- 所选档位无片源时**自动升一级**：例如 `480` 缺失则下到 `720`；一直升到该视频的最高档。
- 旧的数字写法（`16/32/64/80/112/120/127` 等）仍兼容，会映射到对应档位。
- 编码默认 AVC（H.264），可用 `-dc` 明确指定；实测依据见 [CDP-CODEC-REPORT.md](./CDP-CODEC-REPORT.md)。

```bat
bili-dl.exe video BV号 -q 1080
bili-dl.exe config quality 720
```

## 编码（-dc）

| 值 | 编码 | 说明 |
|---|---|---|
| `avc`（默认） | H.264 | 兼容性最好，所有抽样片源都有 |
| `hevc` | H.265 | 体积通常比 AVC 小 30~50% |
| `av1` | AV1 | 高分辨率省码率最明显；仅部分片源提供，需播放器/系统支持解码 |

- 请求统一使用 `fnval=4048`，否则接口不会下发 AV1 流；对没有 AV1 的普通视频，结果与原来的 `fnval=16` 一致。
- 与 `-q` 独立：`-q` 决定档位，`-dc` 决定该档位下的编码，同档仍自动取最高帧率。
- `-dc` 可以跟多个值，按**从左到右**的优先级选流；`AVC` 始终作为最后兜底自动追加，不用写出来。例：`-dc av1 hevc` = 先试 AV1，没有则 HEVC，再没有才 AVC。
- 每一档都按这个顺序尝试；整档都没有指定编码时也不会偷偷降档，日志会给出回退提示。
- 文件名不含编码，同一视频换编码重下需加 `-f`，或用 `-d` 分目录保留不同版本。
- `-c` 已废弃：传 `-c av1` 会直接报错并提示改用 `-dc`；并发只能用 `--concurrency`。

```bat
bili-dl.exe video BV号 -dc av1 hevc -q 8k
bili-dl.exe config codec hevc avc
```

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

- `season` / `series` / `user`：序号是**视频在列表中的位置**，括号是该视频的分 P。例：下载合集第 4、5、6 个视频 `-p 4-6`；下载第 4 个视频全部分 P + 第 5 个视频的第 2 P `-p 4,5(2)`。season 与 series 的 ID 会重合，必须按对应命令选择，不能混用。
- `video`（单 BV）：序号是**分 P 号**。例：下载第 4、5、6 P `-p 4-6`。
- 不加 `-p`：默认全下（合集下全部视频、多 P 视频下全部分 P）。

```bat
bili-dl.exe season <合集链接> -p 4-6
bili-dl.exe season <合集链接> -p "4,5(2)"
bili-dl.exe video BV1VV4y1U7Kn -p 4-6
bili-dl.exe series <系列链接> -p 4-6 --dry-run   :: 先看选中的是哪些
```

不存在的分 P 会被自动忽略并提示；`-p` 指定的序号超出集合范围时，只下载范围内存在的视频。

## 下载目录与命名

成品按来源自动分目录：

| 来源 | 目录 | 说明 |
|---|---|---|
| 单 P 视频 | `下载根/` | 直接放根目录，文件名**不带** `_1` |
| 多 P 视频 | `下载根/{title}_{bvid}_{owner}/` | 每个分 P 一个文件，文件名含分 P 标题与 `_1`/`_2` 等页码 |
| 合集 / 系列 / 用户 | `下载根/{名称}_{id}/` | 该来源下全部视频放此目录 |

三种命名模板均可在配置中修改。渲染后会自动清洗文件名/目录名：去掉 Windows 非法字符与控制字符、剥离 HTML 标签、处理 `CON`/`NUL`/`COM1` 等保留设备名，并限制单段长度。

| 配置项 | 默认值 | 可用变量 |
|---|---|---|
| `namingTemplate`（文件名） | `{title}_{bvid}_{owner}_{page}.mp4` | title / bvid / aid / owner / ownerMid / page / part / quality / cid |
| `multiPageDirTemplate`（多 P 目录） | `{title}_{bvid}_{owner}` | title / bvid / aid / owner / ownerMid |
| `collectionDirTemplate`（集合目录） | `{name}_{id}` | name / id / kind |

```bat
bili-dl.exe config namingTemplate "{title}_{bvid}.mp4"
bili-dl.exe config collectionDirTemplate "{kind}_{id}_{name}"
bili-dl.exe config multiPageDirTemplate "{bvid}_{title}"
bili-dl.exe config concurrency 4
```

并发数的默认值从配置文件读取（初始 2），命令行不传 `--concurrency` 时就按配置文件执行。

## 下载缓存与写入缓冲

两个概念分开：

1. **写入缓冲（双缓冲）**：Rust 下载器边下载边落盘，每片用两块 1MB 缓冲区轮流「一块写磁盘、一块继续收数据」，内存占用恒定，不再把整片流读进内存后才写文件。
2. **下载缓存**：以 CDN 流路径（去掉每次请求都变化的鉴权查询参数）为 key，把已下载的流保存在**进程内存**中（LRU 淘汰）；同一进程内再次请求相同流时直接写盘，不再走网络。它只用于复用，不是写盘缓冲区，不落盘，退出进程即释放。

| 配置项 | 默认值 | 说明 |
|---|---|---|
| `downloadCacheMB` | `256` | 缓存上限（MB）；`0` 表示关闭 |

运行时上限 = `min(配置值, 系统物理内存 × 20%)`。配置过大时日志会告警并自动锁定在 20%，不会写回配置文件。单个流大于上限时不缓存。图形界面的「内存下载缓存」输入框以系统内存 20% 为可填最大值，超限会提示「数值无效」且不写盘。

```bat
bili-dl.exe config downloadCacheMB 512
bili-dl.exe config downloadCacheMB 0   :: 关闭
```

## 中断清理

合成前先写 `目标.part.mp4`，成功后才原子替换成正式文件名，不会留下半截的 `.mp4`。下载分片写入 `.partN` 文件并支持断点续传（`Range` 请求 + `Content-Range` 强校验）；按 Ctrl+C 时会同步清理正在下载的工作目录与 `.part` 文件，即使进程被强制结束，下次启动也会清空项目临时目录中的残留分片。

## 语言

CLI 只支持简体中文与英文。语言由 `data/config.json` 的 `language` 字段控制：`auto`（默认，跟随系统语言）、`zh-CN`、`en`；不支持的系统语言回退英文。

示例：

```text
bili-dl.exe config language zh-CN
bili-dl.exe config language en
bili-dl.exe config language auto
```

GUI 的 7 种界面语言与外观偏好保存在独立的 `data/config.gui.json`，不写入 CLI 配置。
