# 第三方组件与开源许可声明

本文件列出本项目分发的二进制中包含的第三方组件及其许可信息。本项目自身采用 [Mozilla Public License 2.0](LICENSE)，但下列第三方组件使用各自的许可证，不属于 MPL-2.0。

分发各平台产物时，须随附对应组件的许可证文本；应用内可在「设置 → 开源许可」查看。

---

## 1. FFmpeg（音视频合流）

项目使用 FFmpeg 将下载的 DASH 视频/音频流本地合流为 MP4。两个平台使用不同来源的构建，均为 **LGPL-2.1-or-later**，未启用 GPL/nonfree 组件（无 x264/x265）：

| 平台 | 版本 | 形式 | 来源 |
|---|---|---|---|
| 桌面端（Windows / Linux / macOS） | 7.1.1 | 裁剪版 `ffmpeg` 可执行文件，静态链接 | 本项目脚本从 FFmpeg 源码构建 |
| 鸿蒙端（HAP） | n9.0（commit d32b387），包版本 v0.3.2 | 动态库 `libav*.so`（8 个），进程内 FFI 合流 | [Sirius-Ji/ffmpeg-for-HarmonyOS](https://gitee.com/Sirius_Ji/ffmpeg-for-HarmonyOS) 预编译包 |

- 许可证全文：LGPL-2.1-or-later
  - 鸿蒙端：`third_party/ffmpeg-ohos/{x86_64,arm64-v8a}/LICENSES/FFmpeg-LGPL-2.1.txt`
  - 桌面端：随发布包的 `FFMPEG-LICENSE.txt`
- 上游源码：
  - FFmpeg 官方：<https://ffmpeg.org/releases/>（7.1.1）与 <https://github.com/FFmpeg/FFmpeg>（n9.0）
  - 鸿蒙预编译包及构建脚本、补丁、源码归档：见上游仓库 release `v0.3.2`
  - 本项目构建脚本：`scripts/ffmpeg-build.sh`（Windows）、`scripts/ffmpeg-build-linux.sh`（Linux）；鸿蒙库构建信息见 `third_party/ffmpeg-ohos/*/BUILD-INFO.txt`
- 我们未修改上游 FFmpeg 源码或库文件，仅按上游提供的二进制/源码构建，并通过接口（动态链接或外部进程）调用

### 鸿蒙预编译包中包含的静态链接依赖

以下库被静态链接进 `libavfilter.so.12`（用于 `drawtext` / `subtitles` 滤镜），随鸿蒙 HAP 一起分发：

| 组件 | 版本 | 许可证 | 全文文件 |
|---|---|---|---|
| FreeType | 2.13.2 | FTL（FreeType License；FTL/GPLv2 双许可，此构建取 FTL） | `LICENSES/FreeType-FTL.txt` |
| HarfBuzz | 8.3.0 | MIT | `LICENSES/HarfBuzz-MIT.txt` |
| libass | 0.17.3 | ISC | `LICENSES/libass-ISC.txt` |
| FriBidi | 1.0.16 | LGPL-2.1-or-later | `LICENSES/FriBidi-LGPL-2.1.txt` |
| fontconfig | 2.14.2 | MIT-style | `LICENSES/fontconfig-MIT.txt` |
| Expat | 2.7.1 | MIT | `LICENSES/expat-MIT.txt` |
| libunibreak | 6.1 | zlib-style | `LICENSES/libunibreak-zlib.txt` |
| zlib（含 `libffz.so.1`，SONAME 重命名） | 1.3.1 | zlib License | 见上游 `zlib.h` |

上述 `LICENSES/` 目录位于 `third_party/ffmpeg-ohos/x86_64/LICENSES/` 与 `third_party/ffmpeg-ohos/arm64-v8a/LICENSES/`，并随鸿蒙 HAP 复制到 `rawfile/legal/ffmpeg/LICENSES/`。

完整构建配置、SHA256 校验和与许可说明见 `third_party/ffmpeg-ohos/{x86_64,arm64-v8a}/NOTICE.md`、`BUILD-INFO.txt` 与 `third_party/ffmpeg-ohos/SHA256SUMS.txt`。

---

## 2. Supermium（compat 兼容版浏览器内核）

`bili-dl_<版本>_wincompat_<arch>_portable.zip` 内置 Supermium 150 r2.02 便携版（x86/x64 各一份，`chrome.exe` 文件版本 `150.0.7871.255`），作为 XP / Vista / Win7 共用的社区 Chromium 内核。本项目不修改 Supermium 二进制，只以 `--app=` 启动本地页面并通过回环桥调用 CLI。

| 项目 | 说明 |
|---|---|
| 上游 | [win32ss/supermium](https://github.com/win32ss/supermium)，release `v150-r2.02` |
| 二进制版权声明 | Copyright 2026 Legacy Software Corporation. All rights reserved. |
| 许可 | Chromium BSD-style（BSD-3-Clause 变体） |
| 许可证全文 | `third_party/supermium/SUPERMIUM-LICENSE.txt`，并随 compat 包以 `SUPERMIUM-LICENSE.txt` 分发 |
| 获取方式 | 打包脚本下载并校验官方 release 的 `supermium_150_{32,64}_nonsetup.zip` |

Chromium 与 Supermium 的商标、版权与许可归各自权利人所有；本文件不构成授权转让。

---

## 3. 其他依赖

项目通过 Cargo（Rust）与 pnpm（Node.js）拉取的构建/运行依赖，各自遵循其声明的许可证；依赖清单见 `Cargo.lock` 与 `pnpm-lock.yaml`。这些依赖通常在构建期解析，不作为独立二进制随发布包分发（FFmpeg 除外，见上）。

---

## 说明

- 本文件提供第三方组件的「显著声明」。各组件许可证全文随对应平台的分发产物提供。
- 若你是下游分发者，升级 FFmpeg、Supermium 或任一依赖版本时，请同步更新本文件与随包文本。
- 本文件是合规说明，不构成法律意见；上架应用市场前建议由法务复核。
