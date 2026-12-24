/**
 * 开源许可文本。
 *
 * 用 Vite 的 `?raw` 内联进前端产物，使桌面端、Web 远程与鸿蒙 WebView
 * 三处都能用同一套逻辑查看，无需依赖后端读取本地文件或 rawfile CORS。
 */
import mpl from './assets/legal/LICENSE-MPL-2.0.txt?raw';
import thirdParty from './assets/legal/THIRD_PARTY_NOTICES.md?raw';
import supermiumLicense from './assets/legal/supermium/SUPERMIUM-LICENSE.txt?raw';
import ffmpegNotice from './assets/legal/ffmpeg/NOTICE.md?raw';
import ffmpegLgpl from './assets/legal/ffmpeg/FFmpeg-LGPL-2.1.txt?raw';
import freetype from './assets/legal/ffmpeg/FreeType-FTL.txt?raw';
import fribidi from './assets/legal/ffmpeg/FriBidi-LGPL-2.1.txt?raw';
import harfbuzz from './assets/legal/ffmpeg/HarfBuzz-MIT.txt?raw';
import expat from './assets/legal/ffmpeg/expat-MIT.txt?raw';
import fontconfig from './assets/legal/ffmpeg/fontconfig-MIT.txt?raw';
import libass from './assets/legal/ffmpeg/libass-ISC.txt?raw';
import libunibreak from './assets/legal/ffmpeg/libunibreak-zlib.txt?raw';

export interface LicenseDoc {
  id: string;
  title: string;
  subtitle: string;
  text: string;
}

/** 本项目自身许可证。 */
export const projectLicense: LicenseDoc = {
  id: 'mpl-2.0',
  title: 'Mozilla Public License 2.0',
  subtitle: '本项目（MPL-2.0，文件级弱 copyleft）',
  text: mpl,
};

/** 第三方组件声明与许可证全文。 */
export const thirdPartyDocs: LicenseDoc[] = [
  { id: 'notices', title: '第三方组件声明', subtitle: '组件清单、版本与上游地址', text: thirdParty },
  { id: 'supermium', title: 'Supermium / Chromium', subtitle: 'compat 兼容版社区内核（BSD-style）', text: supermiumLicense },
  { id: 'ffmpeg-notice', title: 'FFmpeg 随包声明', subtitle: 'ffmpeg-for-HarmonyOS v0.3.2 / FFmpeg 7.1.1', text: ffmpegNotice },
  { id: 'ffmpeg-lgpl', title: 'FFmpeg LGPL-2.1', subtitle: 'libav* 动态库 / 裁剪版 ffmpeg', text: ffmpegLgpl },
  { id: 'freetype', title: 'FreeType FTL', subtitle: '静态链接依赖', text: freetype },
  { id: 'fribidi', title: 'FriBidi LGPL-2.1', subtitle: '静态链接依赖', text: fribidi },
  { id: 'harfbuzz', title: 'HarfBuzz MIT', subtitle: '静态链接依赖', text: harfbuzz },
  { id: 'expat', title: 'Expat MIT', subtitle: '静态链接依赖', text: expat },
  { id: 'fontconfig', title: 'fontconfig MIT', subtitle: '静态链接依赖', text: fontconfig },
  { id: 'libass', title: 'libass ISC', subtitle: '静态链接依赖', text: libass },
  { id: 'libunibreak', title: 'libunibreak zlib', subtitle: '静态链接依赖', text: libunibreak },
];
