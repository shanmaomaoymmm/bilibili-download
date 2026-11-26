import type { Codec, NavKey } from './types';

export const HISTORY_KEY = 'bili-dl-history';
export const MAX_HISTORY = 12;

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
];

export const QUALITY_LABEL_MAP: Record<string, string> = {
  auto: '自动最高',
  '360': '360P',
  '480': '480P',
  '720': '720P',
  '1080': '1080P',
  '1080+': '1080P+',
  '4k': '4K',
};

export const CODEC_OPTIONS: Option<Codec>[] = [
  { value: 'avc', label: 'AVC' },
  { value: 'hevc', label: 'HEVC' },
  { value: 'av1', label: 'AV1' },
];

export const NAV_ITEMS: Array<{ key: NavKey; label: string; icon: string }> = [
  { key: 'download', label: '下载', icon: 'download' },
  { key: 'queue', label: '任务队列', icon: 'queue' },
  { key: 'settings', label: '设置', icon: 'settings' },
];
