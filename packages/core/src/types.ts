import * as os from 'node:os';
import * as path from 'node:path';
import type { Codec } from './codec';

/**
 * 系统默认下载目录：与 Rust CLI 的 dirs::download_dir() 对齐（Windows 上为 %USERPROFILE%\Downloads）。
 * 仅作为新用户的默认值；已有 data/config.json 会覆盖它。
 */
export const DEFAULT_DOWNLOAD_DIR = path.join(os.homedir(), 'Downloads');

/** 统一的日志/交互通道。CLI 打到终端，Tauri 转发到前端。 */
export interface Reporter {
  log(message: string, level?: 'info' | 'warn' | 'error' | 'success'): void;
  /** 输出结构化数据（解析结果）。GUI 的 NDJSON 模式直接转发给前端。 */
  data(payload: Record<string, unknown>): void;
  progress(current: number, total: number, label?: string): void;
  /**
   * 附加：下载计划清单（每个分 P 一行），供 GUI 任务队列逐行展示封面与状态。
   * 终端模式的 Reporter 不实现此方法，因此 CLI 输出不受影响。
   */
  plan?(items: DownloadPlanItem[]): void;
  /** 附加：单个分 P 的完成状态，供 GUI 更新队列对应行。 */
  item?(ev: DownloadItemEvent): void;
  /** 附加：单个分 P 下载过程中的字节进度，供 GUI 队列行显示进度条。终端模式不实现。 */
  progressItem?(ev: DownloadProgressEvent): void;
  /** 需要用户选择时调用；CLI 读 stdin，GUI 弹窗。返回选择的序号(1-based)或文本。 */
  ask(question: string, options: string[]): Promise<number>;
  /** 展示二维码内容（终端 ASCII 或 GUI 图片 URL）。 */
  qrcode(content: string): void;
}

/** 运行时配置，全部落在项目目录内，不读写系统环境。 */
export interface Config {
  /** 下载目录，相对路径基于项目根目录。 */
  downloadDir: string;
  /** 默认命名模板（文件名）。可用变量见 NAMING_VARS。 */
  namingTemplate: string;
  /** 多 P 视频的目录模板：仅当单个 BV 含多个分 P 时，在其下按分 P 建目录。默认 {title}_{bvid}_{owner}。 */
  multiPageDirTemplate: string;
  /** 合集/用户/系列的目录模板：在其下保存全部视频。默认 {name}_{id}。 */
  collectionDirTemplate: string;
  /** 并发数（worker 数）。 */
  concurrency: number;
  /** 默认清晰度：360/480/720/1080/1080+/4k/8k；0 或 "auto" = 实际最高档。兼容旧数字 qn。 */
  quality: number | string;
  /** 视频编码优先级：单个值或列表，如 ['av1','hevc']，AVC 始终作为最后兜底。 */
  codec: Codec | Codec[];
  /** 内存下载缓存上限（MB），0 表示关闭；运行时会被系统内存 20% 钳制。 */
  downloadCacheMB: number;
  /** 是否下载多 P 视频的全部分 P。 */
  allPages: boolean;
  /** 自动降级清晰度。 */
  autoQualityFallback: boolean;
  /** 覆盖 FFmpeg 可执行文件路径（默认自动探测）。 */
  ffmpegPath: string;
  /** CLI 输出语言：auto / zh-CN / en。GUI 的 7 语言偏好在 config.gui.json。 */
  language: 'auto' | 'zh-CN' | 'en';
}

export const DEFAULT_CONFIG: Config = {
  downloadDir: DEFAULT_DOWNLOAD_DIR,
  namingTemplate: '{title}_{bvid}_{owner}_{page}.mp4',
  multiPageDirTemplate: '{title}_{bvid}_{owner}',
  collectionDirTemplate: '{name}_{id}',
  concurrency: 2,
  quality: 0,
  codec: 'avc',
  downloadCacheMB: 256,
  allPages: false,
  autoQualityFallback: true,
  ffmpegPath: '',
  language: 'auto',
};

export const NAMING_VARS = [
  'title', 'bvid', 'aid', 'owner', 'ownerMid', 'page', 'part', 'quality', 'cid',
] as const;

/** 合集/用户/系列的归属信息，用于生成 {名称}_{id} 目录。 */
export interface CollectionMeta {
  kind: 'user' | 'season' | 'series' | 'collection';
  /** 集合名称（用户昵称、合集名、系列名）。 */
  name: string;
  /** 集合 ID（mid / season_id / series_id）。 */
  id: number;
}

/** 解析后的统一视频引用。 */
export interface VideoRef {
  bvid: string;
  aid?: number;
  cid?: number;
  page?: number;
  title?: string;
  part?: string;
  owner?: string;
  ownerMid?: number;
  /** 封面 URL（横版缩略图），来自列表接口；GUI 列表项直接渲染。 */
  pic?: string;
  /** 视频总时长（秒），来自列表接口。 */
  duration?: number;
  /** 来源类型，用于日志与命名回退。 */
  source?: 'video' | 'user' | 'season' | 'series' | 'collection';
  /** 集合归属：来自 user/season/series 时填充，用于分组目录。 */
  collection?: CollectionMeta;
  /** 在集合中的序号（1-based）；单 BV 为 1。用于 -p 按序号筛选。 */
  index?: number;
}

/** 下载计划中的单个文件（= 一个分 P = 队列中的一行）。 */
export interface DownloadPlanItem {
  bvid: string;
  page: number;
  title: string;
  /** 视频主封面 URL（分 P 共用主封面）。 */
  pic: string;
  /** 视频主标题（多 P 时 title 带「· 分 P」后缀，这里保留纯主标题）。可选：旧 CLI 不发送。 */
  videoTitle?: string;
  /** 分 P 标题，单 P 为空。可选：旧 CLI 不发送。 */
  part?: string;
  /** 最终落盘文件名。 */
  file: string;
  /** 相对下载根目录的完整路径（含集合子目录），供 GUI 打开视频/所在目录。 */
  relPath: string;
  /** UP 主昵称，供队列逐行标识。 */
  owner: string;
  /** 本次下载入口类型：单视频 / UP 主 / 合集 / 视频列表。 */
  source: 'video' | 'user' | 'season' | 'series' | 'collection';
  /** 集合名称（UP 主昵称 / 合集名 / 视频列表名 / 装扮收藏集名）；单视频为空。 */
  collectionName: string;
  /** 集合类型，与 collectionName 对应；单视频为空。 */
  collectionKind: 'user' | 'season' | 'series' | 'collection' | '';
  /** 在集合中的序号（1-based）；单视频为 0。 */
  index: number;
}

/** 单个分 P 的完成状态事件。 */
export interface DownloadItemEvent {
  bvid: string;
  page: number;
  file: string;
  status: 'done' | 'failed' | 'skipped';
}

/** 单个分 P 下载过程中的字节进度事件（0-100）。 */
export interface DownloadProgressEvent {
  bvid: string;
  page: number;
  file: string;
  /** 0-100 的整数百分比。 */
  percent: number;
  /** 当前阶段，供进度条文案使用。 */
  stage: 'video' | 'audio' | 'merge';
}

/** 下载任务状态。 */
export interface TaskState {
  key: string;
  bvid: string;
  page: number;
  target: string;
  status: 'pending' | 'downloading' | 'merging' | 'done' | 'failed';
  quality?: number;
  codec?: Codec;
  error?: string;
  updatedAt: number;
}

export interface LoginState {
  isLogin: boolean;
  uname?: string;
  mid?: number;
  /** 头像 URL（nav 接口的 face 字段）。 */
  face?: string;
  cookies?: Record<string, string>;
  /** 本地是否存有登录凭据（Cookie 文件）。isLogin=false 且此值为 true 表示凭据已失效。 */
  hasCredentials?: boolean;
}

/** 二维码登录票据：key 用于轮询，qrDataUrl 可直接给 GUI 渲染。 */
export interface QrLoginTicket {
  key: string;
  url: string;
  qrDataUrl: string;
}

export type QrPollStatus = 'pending' | 'scanned' | 'success' | 'expired' | 'failed';

export interface QrPollResult {
  status: QrPollStatus;
  state?: LoginState;
}

export interface AuthResult {
  state: LoginState;
  mode: 'logged-in' | 'guest';
}
