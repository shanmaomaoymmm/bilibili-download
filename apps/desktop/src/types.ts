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
  /** 横版封面缩略图 URL。 */
  pic: string;
  /** 总时长（秒）。 */
  duration: number;
  /** 分 P 简要信息，供分 P 下拉使用。 */
  pages: PageInspection[];
}

export interface InspectList {
  kind: 'list';
  source: string;
  name: string;
  /** user=正方形头像 URL；season/series=横版封面 URL。 */
  cover: string;
  /** 集合所属 UP 主 mid。 */
  ownerMid: number;
  items: InspectItem[];
}

export type InspectResult = InspectVideo | InspectList;

/** 当前登录用户（来自 B 站 nav 接口）。 */
export interface LoginProfile {
  isLogin: boolean;
  uname?: string;
  mid?: number;
  face?: string;
}

/** 扫码弹窗状态。 */
export interface QrLoginView {
  image: string;
  url: string;
  message: string;
  status: 'idle' | 'loading' | 'pending' | 'scanned' | 'success' | 'expired' | 'failed';
}

export interface HistoryEntry {
  input: string;
  title: string;
  /** 唯一标识：视频=BV 号，UP 主=uid:xxx，合集=season:xxx。 */
  bvid: string;
  owner: string;
  at: number;
  /** 类型：video / user / season。 */
  kind: string;
  /** 完整解析结果 JSON（InspectResult），用于点击历史项时先恢复显示。 */
  result?: string;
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
