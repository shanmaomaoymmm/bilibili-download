export interface Owner {
  name: string;
  mid: number;
}

export interface VideoPage {
  page: number;
  cid: number;
  part: string;
  duration: number;
}

export interface ViewData {
  bvid: string;
  aid: number;
  title: string;
  pic: string;
  owner: Owner;
  pages: Array<VideoPage>;
}

export interface ViewResponse {
  code: number;
  message: string;
  data: ViewData | null;
}

export interface Durl {
  url: string;
  size: number;
  length: number;
}

export interface PlayUrlData {
  quality: number;
  format: string;
  durl: Array<Durl>;
}

export interface PlayUrlResponse {
  code: number;
  message: string;
  data: PlayUrlData | null;
}

export interface VideoItem {
  bvid: string;
  title: string;
  owner: string;
  duration: number;
  page: number;
  cid: number;
  part: string;
}

// ---- 桌面端 InspectResult 兼容结构 ----

export interface PageInspection {
  page: number;
  cid: number;
  part: string;
  duration: number;
  qualities: Array<string>;
  codecs: Array<string>;
  sizeMB: number;
  width?: number;
  height?: number;
  frameRate?: string;
}

export interface InspectVideoResult {
  kind: string;
  bvid: string;
  title: string;
  owner: string;
  ownerMid: number;
  pic: string;
  pages: Array<PageInspection>;
}

export interface AuthState {
  isLogin: boolean;
  uname?: string;
  mid?: number;
  face?: string;
  hasCredentials?: boolean;
}
