/** 应用内共用的类型定义。 */

export type NavKey = 'download' | 'queue' | 'settings';
export type TaskStatus = 'running' | 'queued' | 'done' | 'failed';
export type Codec = 'avc' | 'hevc' | 'av1';
export type DownloadKind = 'video' | 'user' | 'season';

export interface PageInspection {
  page: number;
  cid: number;
  part: string;
  duration: number;
  qualities: string[];
  codecs: Codec[];
  sizeMB: number;
  width?: number;
  height?: number;
  frameRate?: string;
}

export interface InspectVideo {
  kind: 'video';
  bvid: string;
  title: string;
  owner: string;
  ownerMid: number;
  pic: string;
  pages: PageInspection[];
}

export interface InspectItem {
  bvid: string;
  title: string;
  owner: string;
  index: number;
}

export interface InspectList {
  kind: 'list';
  source: string;
  name: string;
  items: InspectItem[];
}

export type InspectResult = InspectVideo | InspectList;

export interface HistoryEntry {
  input: string;
  title: string;
  bvid: string;
  owner: string;
  at: number;
}

export interface Task {
  id: string;
  title: string;
  bvid: string;
  quality: string;
  codec: string;
  status: TaskStatus;
  progress: number;
  detail: string;
  demo?: boolean;
}

export interface CliEvent {
  type: string;
  level?: string;
  message?: string;
  current?: number;
  total?: number;
  label?: string;
}
