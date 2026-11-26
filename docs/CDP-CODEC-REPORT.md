# CDP 探测报告：B 站视频编码格式（AVC / HEVC / AV1）选择可行性

探测时间：2026-11-26　环境：Chrome 158（headless）+ Chrome DevTools Protocol，注入本项目 `data/cookies.json` 的登录 Cookie。

## 1. 探测方法

1. 用 CDP 启动真实 Chrome，打开 `https://www.bilibili.com/video/<BV>/`，监听 `Network.responseReceived` 捕获播放器实际发出的 `playurl` 请求。
2. 在页面上下文用 `fetch(..., { credentials: 'include' })` 探测不同 `fnval` / `platform` 参数下返回的 DASH 流。
3. 用 B 站站内搜索找带 AV1 的片源，逐档对比 AVC/HEVC/AV1 的码率、帧率、分辨率。
4. 下载同一档位的三种流，用 FFmpeg `-c copy` 封装 MP4 并用 ffprobe 验证。

原始抓包结果保存在 `data/cdp-probe-result.json`（运行时数据，不提交）。

## 2. 关键发现

### 2.1 播放器请求参数

页面 Cookie 中有 `CURRENT_FNVAL=4048`。普通投稿（无 AV1）的页面请求是 `fnval=1`（取 durl）→ `fnval=16`（取 DASH），且这两种 fnval 的流集合相同；但**对带 AV1 的片源，`fnval` 是决定性差异**：

| 片源 | `fnval=16` | `fnval=4048` |
|---|---|---|
| `BV19pW26jEbP`（1080P+） | 10 条：每档 AVC + HEVC | 15 条：每档 AVC + HEVC + **AV1(codecid=13)** |
| `BV1SG4y1o7zp`（4K） | 12 条：每档 AVC + HEVC | 18 条：每档 AVC + HEVC + **AV1(codecid=13)** |

单独传 `1024`/`2048` 拿不到 DASH；加 `platform=html5` 反而只返回游客 480P。除 `fnval` 外，`bvid`/`cid`/`qn`/`fnver`/`fourk`、Cookie、`Referer` 与 CDN 直链格式均无差异 —— AV1 不是靠 qn 或特殊请求头，而是 `fnval` 位开关决定是否下发 `codecid=13` 的流。

→ 当前 CLI 的 `fnval=16` **看不到 AV1 流**；要支持 AV1 必须把请求改成 `fnval=4048`。已验证 4048 在无 AV1 的普通视频上是 16 的超集，不会改变现有选流结果。

### 2.2 编码标识与分布

| codecid | 编码 | `codecs` 前缀 | `mimeType` |
|---|---|---|---|
| 7 | AVC / H.264 | `avc1.` | `video/mp4` |
| 12 | HEVC / H.265 | `hev1.` / `hvc1.` | `video/mp4` |
| 13 | AV1 | `av01.` | `video/mp4` |

- 普通投稿（抽样的 `BV17AKg6CEYH`、`BV1AoHhzwEjA`、`BV1j1tvz2ExG`）只提供 **AVC + HEVC**，每档各一条，共 12 条流。
- 技术类 / 热门投稿（如 `BV1SG4y1o7zp`、`BV19pW26jEbP`、`BV19Y4113788`）提供 **AVC + HEVC + AV1**，每档三条，共 15~18 条流。
- 三种编码的 `frameRate` 字段有效，可直接用于「同档最高帧率」选择；但**不同编码之间帧率略有差异**（如 4K 样本 AVC 62.5 / HEVC 62.5 / AV1 60.15），因此帧率优先级必须在确定编码之后应用，不能跨编码直接取最高帧率。

### 2.3 同档码率对比（实测）

`BV19pW26jEbP`（1080P+，30fps）：

| qn | 分辨率 | AVC | HEVC | AV1 | AV1 相对 AVC |
|---|---|---:|---:|---:|---:|
| 112 | 1920×1080 | 1069 kbps | 723 kbps | 631 kbps | −41% |
| 80 | 1920×1080 | 718 kbps | 380 kbps | 293 kbps | −59% |
| 64 | 1280×720 | 301 kbps | 178 kbps | 142 kbps | −53% |
| 32 | 852×480 | 154 kbps | 100 kbps | 83 kbps | −46% |
| 16 | 640×360 | 103 kbps | 70 kbps | 58 kbps | −44% |

`BV1SG4y1o7zp`（4K）：

| qn | 分辨率 | AVC | HEVC | AV1 | AV1 相对 AVC |
|---|---|---:|---:|---:|---:|
| 120 | 3840×2160 | 5048 kbps | 2336 kbps | 1534 kbps | −70% |
| 116 | 1920×1080 | 1285 kbps | 460 kbps | 485 kbps | −62% |
| 80 | 1920×1080 | 360 kbps | 447 kbps | 357 kbps | ≈持平 |

高分辨率下 AV1 的带宽优势非常明显；低档位/某些 1080P 档优势有限，个别档 HEVC 甚至比 AVC 更耗码率。

### 2.4 封装兼容性实测

下载 `BV19pW26jEbP` 的 480P 三编码流后执行 `ffmpeg -y -i xxx.m4s -c copy -movflags +faststart out.mp4`：

| 编码 | 流大小 | 封装结果 | ffprobe |
|---|---:|---|---|
| AV1 | 7.89 MB | 成功 | `av1,852,480` |
| HEVC | 9.50 MB | 成功 | `hevc,852,480` |
| AVC | 14.58 MB | 成功 | `h264,852,480` |

三种流都能无损 stream-copy 进 MP4，本项目现有的 Rust 下载 + FFmpeg 合成链路**不需要改动**即可支持 AV1/HEVC。

## 3. 可行性结论

| 编码 | 下载可行性 | 播放兼容性 | 体积 | 建议 |
|---|---|---|---|---|
| AVC | ✅ 所有抽样视频都有 | 最好，几乎所有设备 | 最大 | **保持默认**。老设备、通用分享场景首选 |
| HEVC | ✅ 几乎所有视频都有 | 中等，需硬件/软件 HEVC 解码 | 比 AVC 小 30~50% | 可作为可选档；同一 MP4 内兼容现代播放器 |
| AV1 | ⚠️ 仅部分片源提供（技术类/热门较常见） | 最低，Windows 需 AV1 扩展，老显卡无硬解 | 高 @ 4K 可小 60~70% | 只做**显式可选**，不适合默认；片源缺失时必须回退 |

综合判断：**支持选择编码是可行的，但不应把 AVC 默认值改掉**。实现时建议：

1. 把 `playUrl` 的 `fnval=16` 改为 `fnval=4048`（否则接口根本不返回 AV1）；
2. 增加可选参数（如 `--codec avc|hevc|av1`），默认 `avc`；
3. 选流时先按目标档位过滤，再按 `codecid` 过滤（7/12/13）；
4. 若目标编码在该档位不存在，优先回退到 AVC，而不是直接降档；
5. 帧率最高策略只在选定编码的候选集内应用（不同编码帧率不完全一致）；
6. 在 README 中提示 AV1 需要播放器/系统解码支持。

**实现状态**：上述建议已于 2026-11-26 落地。`playUrl` 改用 `fnval=4048`，新增 `-dc/--codec avc|hevc|av1`（默认 `avc`，可变参数，可写多个按序回退，如 `-dc av1 hevc`），按 `codecid` 选流且缺编码时按优先级同档回退，AVC 始终为最后兜底；下载与 FFmpeg 合成链路未改动。端到端实测 `-dc av1 -q 480` 得到 `av1,852,480`，`-dc hevc` 得到 `hevc,852,480`，无 AV1 片源回退为 `h264`。旧 `-c` 已废弃，传入时会提示改用 `-dc`。

## 4. 未覆盖项

- 8K（qn=127）、4K HDR（125）、杜比视界（126）：本次登录态样本未返回这些档位，未做兼容性验证；如需支持需大会员账号单独探测。
- AV1 在移动端 / TV 端 API（不同 `platform`、不同 Client 头）下的流集合可能与 Web 端不同，本报告结论仅适用于 Web `playurl`。
