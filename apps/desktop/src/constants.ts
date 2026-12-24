import pkg from '../package.json';
import type { AccentMode, Codec, NavKey, ThemeMode } from './types';

/** 应用版本直接取自桌面端 package.json，避免「关于」卡片与发布包漂移。 */
export const APP_VERSION: string = pkg.version;

/** 解析历史最多展示的条数（SQLite 仍保留更长记录）。 */
export const MAX_HISTORY = 12;

/** 文件名/目录模板的默认值，与 core 的 DEFAULT_CONFIG 保持一致。 */
export const DEFAULT_NAMING_TEMPLATE = '{title}_{bvid}_{owner}_{page}.mp4';
export const DEFAULT_MULTI_PAGE_DIR_TEMPLATE = '{title}_{bvid}_{owner}';
export const DEFAULT_COLLECTION_DIR_TEMPLATE = '{name}_{id}';

/** 模板可用变量提示（与 core 的 NAMING_VARS 一致）。 */
export const NAMING_TEMPLATE_HINT = '{title} {bvid} {aid} {owner} {ownerMid} {page} {part} {quality} {cid}';
export const DIR_TEMPLATE_HINT = '{title} {bvid} {aid} {owner} {ownerMid} / {name} {id} {kind}';

export interface Option<T extends string> {
  value: T;
  label: string;
}

export const QUALITY_OPTIONS: Option<string>[] = [
  { value: 'auto', label: '自动最高' },
  { value: '360', label: '360P' },
  { value: '480', label: '480P' },
  { value: '720', label: '720P' },
  { value: '1080', label: '1080P' },
  { value: '1080+', label: '1080P+' },
  { value: '4k', label: '4K' },
  { value: '8k', label: '8K' },
];

export const QUALITY_LABEL_MAP: Record<string, string> = {
  auto: '自动最高',
  '360': '360P',
  '480': '480P',
  '720': '720P',
  '1080': '1080P',
  '1080+': '1080P+',
  '4k': '4K',
  '8k': '8K',
};

export const CODEC_OPTIONS: Option<Codec>[] = [
  { value: 'avc', label: 'AVC' },
  { value: 'hevc', label: 'HEVC' },
  { value: 'av1', label: 'AV1' },
];

/** 外观主题下拉：默认跟随系统。 */
export const THEME_OPTIONS: Option<ThemeMode>[] = [
  { value: 'system', label: '跟随系统' },
  { value: 'dark', label: '深色' },
  { value: 'light', label: '浅色' },
];

/** 主题色来源下拉：与 Windows 设置一致，自动 = 跟随系统强调色。 */
export const ACCENT_MODE_OPTIONS: Option<AccentMode>[] = [
  { value: 'system', label: '自动' },
  { value: 'custom', label: '手动' },
];

/** 9×6 主题色板：以 Windows 11 官方色板为底，把中性灰位换成 Windows/Fluent 彩色，共 54 色。 */
export const ACCENT_PALETTE: string[] = [
  '#FFB900', '#FF8C00', '#F7630C', '#CA5010', '#DA3B01', '#EF6950', '#D13438', '#FF4343', '#E74856',
  '#E81123', '#EA005E', '#C30052', '#E3008C', '#BF0077', '#C239B3', '#9A0089', '#0078D4', '#0063B1',
  '#8E8CD8', '#6B69D6', '#8764B8', '#744DA9', '#B146C2', '#881798', '#0099BC', '#2D7D9A', '#00B7C3',
  '#038387', '#00B294', '#018574', '#00CC6A', '#10893E', '#0078D7', '#B4009E', '#5C2D91', '#008272',
  '#567C73', '#486860', '#498205', '#107C10', '#FFC000', '#00BCF2', '#7FBA00', '#F25022', '#647C64',
  '#525E54', '#847545', '#7E735F', '#BAD80A', '#00A4EF', '#C50F1F', '#03787C', '#A4262C', '#004578',
];

/** 桌面标题栏、Web 侧栏与 Web 登录页共用的应用名。 */
export const APP_NAME = 'Bilibili Downloader';

export const NAV_ITEMS: Array<{ key: NavKey; label: string; icon: string }> = [
  { key: 'download', label: '下载', icon: 'download' },
  { key: 'queue', label: '任务队列', icon: 'queue' },
  { key: 'settings', label: '设置', icon: 'settings' },
];
