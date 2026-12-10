/** 应用内共用的类型定义。 */

export type NavKey = 'download' | 'queue' | 'settings';
/** 外观主题：跟随系统 / 深色 / 浅色。 */
export type ThemeMode = 'system' | 'dark' | 'light';
/** 主题色来源：跟随系统强调色 / 从色板自选。 */
export type AccentMode = 'system' | 'custom';
export type TaskStatus = 'running' | 'connecting' | 'queued' | 'paused' | 'done' | 'failed';
export type Codec = 'avc' | 'hevc' | 'av1';
/** 选项卡类型：自动识别 / 视频 / UP 主 / 合集 / 视频列表 / 装扮收藏集。 */
export type DownloadKind = 'auto' | 'video' | 'user' | 'season' | 'series' | 'collection';
/** 解析来源的真实类型：series 与 season 是两个不同接口；collection 是数字收藏集。 */
export type SourceKind = 'video' | 'user' | 'season' | 'series' | 'collection';
/** 装扮收藏集可下载的资源类型。 */
export type CollectionAssetKind = 'image' | 'video' | 'watermark';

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
  /** 预估下载大小（MB），懒加载后填充。 */
  sizeMB: number;
  /** 分 P 简要信息，供分 P 下拉使用。 */
  pages: PageInspection[];
}

/** 列表项懒加载详情（滚动到视口时按 bvid 获取）。 */
export interface InspectItemDetail {
  bvid: string;
  pic: string;
  duration: number;
  sizeMB: number;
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
  /** 集合所属 UP 主昵称（封面右侧展示）。 */
  owner: string;
  items: InspectItem[];
}

/** 装扮收藏集单张卡面图 / 无水印动画 / 水印动画。 */
export interface InspectCollectionItem {
  id: string;
  name: string;
  kind: CollectionAssetKind;
  url: string;
  pic: string;
  duration: number;
}

/** 装扮收藏集解析结果，CLI info --kind collection 直接返回该结构。 */
export interface InspectCollection {
  kind: 'collection';
  source: 'collection';
  name: string;
  cover: string;
  actId: number;
  lotteryId: number;
  items: InspectCollectionItem[];
}

export type InspectResult = InspectVideo | InspectList | InspectCollection;

/** 当前登录用户（来自B站 nav 接口）。 */
export interface LoginProfile {
  isLogin: boolean;
  uname?: string;
  mid?: number;
  face?: string;
  /** 本地是否存有登录凭据；isLogin=false 且为 true 表示凭据已失效，需重新登录。 */
  hasCredentials?: boolean;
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
  /** 来源类型：video / user / season / series（series 归属「合集」选项卡）。 */
  kind: SourceKind;
  /** 完整解析结果 JSON（InspectResult），用于点击历史项时先恢复显示。 */
  result?: string;
}

/** 队列中的一个视频文件行（= 一个分 P）。 */
export interface TaskItem {
  bvid: string;
  page: number;
  title: string;
  /** 视频主标题（旧任务缺省，按 title 兜底）。 */
  videoTitle?: string;
  /** 分 P 标题（旧任务缺省，按 title 兜底）。 */
  part?: string;
  /** 视频主封面 URL（分 P 共用），经本地缓存后显示。 */
  pic: string;
  /** 落盘文件名，用于把 CLI 的完成事件对应到具体行。 */
  file: string;
  /** 相对下载根目录的完整路径（含集合子目录），供打开视频/所在目录。 */
  relPath: string;
  /** UP 主昵称。 */
  owner: string;
  /** 本次下载入口类型。 */
  source: SourceKind;
  /** 集合名称（UP 主/合集/视频列表），单视频为空。 */
  collectionName: string;
  collectionKind: 'user' | 'season' | 'series' | 'collection' | '';
  /** 集合内序号（1-based），单视频为 0。 */
  index: number;
  /** 所属任务的 id，供扁平化后单项操作映射回 CLI 进程。 */
  taskId: string;
  status: TaskStatus;
  /** 下载字节进度 0-100（CLI 的 progress-item 事件更新）。 */
  progress?: number;
  /** 当前下载阶段：连接中 / 视频流 / 音频流 / 合成。 */
  stage?: 'connect' | 'video' | 'audio' | 'merge';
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
  /** 启动该任务的 CLI 参数，供「继续 / 重新下载」复用。 */
  args: string[];
  /** 本次下载根目录（绝对路径），供删除文件使用。 */
  dir?: string;
  /** 本次产出的 mp4 相对 dir 的路径（done 事件带回）。 */
  files: string[];
  /** 下载计划：每个视频文件一行（CLI 的 plan 事件填充）。 */
  items: TaskItem[];
  demo?: boolean;
}

export interface CliEvent {
  type: string;
  level?: string;
  message?: string;
  current?: number;
  total?: number;
  label?: string;
  /** done 事件附加：本次产物文件（相对 dir）。 */
  files?: string[];
  /** done 事件附加：下载根目录。 */
  dir?: string;
  /** plan 事件附加：下载计划（每个视频文件一行）。 */
  items?: Array<{
    bvid: string; page: number; title: string; videoTitle?: string; part?: string;
    pic: string; file: string; relPath: string;
    owner: string; source: SourceKind; collectionName: string;
    collectionKind: 'user' | 'season' | 'series' | 'collection' | ''; index: number;
  }>;
  /** item 事件附加：单个文件完成情况。 */
  status?: 'done' | 'failed' | 'skipped';
  bvid?: string;
  page?: number;
  file?: string;
  /** progress-item 事件附加：单个文件的字节进度。 */
  percent?: number;
  /** stage=connect 表示已开始处理、正在解析/连接，尚无字节进度（区别于排队中）。 */
  stage?: 'connect' | 'video' | 'audio' | 'merge';
}
