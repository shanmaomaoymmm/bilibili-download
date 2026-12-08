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
| `collection <分享链接\|二维码图片\|act_id:lottery_id...>` | 下载 B 站数字收藏集（装扮收藏集）的卡面图与动画，无需登录 |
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
| `-q, --quality <档位>` | 清晰度：360 / 480 / 720 / 1080 / 1080+ / 4k |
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


## 语言

CLI 只支持简体中文与英文。语言由 `data/config.json` 的 `language` 字段控制：`auto`（默认，跟随系统语言）、`zh-CN`、`en`；不支持的系统语言回退英文。

示例：

```text
bili-dl.exe config language zh-CN
bili-dl.exe config language en
bili-dl.exe config language auto
```

GUI 的 7 种界面语言与外观偏好保存在独立的 `data/config.gui.json`，不写入 CLI 配置。
