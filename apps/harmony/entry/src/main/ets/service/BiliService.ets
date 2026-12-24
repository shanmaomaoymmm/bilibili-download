import { http } from '@kit.NetworkKit';
import { Durl, PageInspection, PlayUrlResponse, ViewData, ViewResponse, VideoPage } from '../model/BiliModels';

const UA: string = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

/** 鸿蒙本地B站接口层：请求直接由 NetworkKit 发出，不经过 PC 或 Web 远程服务。 */
export class BiliService {
  private cookie: string = '';

  setCookie(cookie: string): void {
    this.cookie = cookie.trim();
  }

  getCookie(): string {
    return this.cookie;
  }

  private headers(referer: string): Record<string, string> {
    const result: Record<string, string> = {
      'User-Agent': UA,
      'Referer': referer,
      'Accept': 'application/json, text/plain, */*',
    };
    if (this.cookie.length > 0) {
      result['Cookie'] = this.cookie;
    }
    return result;
  }

  async getText(url: string, referer: string, extra?: Record<string, string>): Promise<string> {
    const request: http.HttpRequest = http.createHttp();
    const header: Record<string, string> = this.headers(referer);
    if (extra !== undefined) {
      for (const key of Object.keys(extra)) {
        header[key] = extra[key];
      }
    }
    try {
      const response: http.HttpResponse = await request.request(url, {
        method: http.RequestMethod.GET,
        header: header,
        expectDataType: http.HttpDataType.STRING,
        connectTimeout: 15000,
        readTimeout: 30000,
        usingProxy: false,
      });
      return response.result as string;
    } finally {
      request.destroy();
    }
  }

  async view(bvid: string): Promise<ViewResponse> {
    const url: string = `https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`;
    const text: string = await this.getText(url, `https://www.bilibili.com/video/${bvid}/`);
    return JSON.parse(text) as ViewResponse;
  }

  /**
   * 探测分 P 的可用清晰度与编码，构造桌面端 PageInspection。
   * 用 fnval=4048 + qn=127 拿 dash 列表，只读取元数据，不下载媒体数据。
   */
  async inspectPage(bvid: string, page: VideoPage): Promise<PageInspection> {
    const empty: PageInspection = {
      page: page.page, cid: page.cid, part: page.part, duration: page.duration,
      qualities: [], codecs: [], sizeMB: 0,
    };
    try {
      const url: string = `https://api.bilibili.com/x/player/playurl?bvid=${bvid}&cid=${page.cid}&qn=127&fnval=4048&fnver=0&fourk=1`;
      const text: string = await this.getText(url, `https://www.bilibili.com/video/${bvid}/`);
      const obj: Record<string, Object> = JSON.parse(text) as Record<string, Object>;
      if (Number(obj['code']) !== 0) return empty;
      const data = obj['data'] as Record<string, Object>;
      const dash = data['dash'] as Record<string, Object>;
      if (!dash) return empty;
      const vids = (dash['video'] as Array<Record<string, Object>>) ?? [];
      const auds = (dash['audio'] as Array<Record<string, Object>>) ?? [];

      const qOrder: Array<string> = ['360', '480', '720', '1080', '1080+', '4k', '8k'];
      const qSet: Array<string> = [];
      const cSet: Array<string> = [];
      let bestBandwidth: number = 0;
      let bestWidth: number = 0;
      let bestHeight: number = 0;
      let bestFps: string = '';

      for (const v of vids) {
        const id: number = Number(v['id']) || 0;
        const q = this.qnToToken(id);
        if (q.length > 0 && qSet.indexOf(q) < 0) qSet.push(q);
        const codec = this.streamCodec(v);
        if (codec.length > 0 && cSet.indexOf(codec) < 0) cSet.push(codec);
        const bps: number = Number(v['bandwidth']) || 0;
        if (bps > bestBandwidth) {
          bestBandwidth = bps;
          bestWidth = Number(v['width']) || 0;
          bestHeight = Number(v['height']) || 0;
          bestFps = String(v['frameRate'] ?? v['frame_rate'] ?? '');
        }
      }
      const qualities: Array<string> = qOrder.filter((t: string) => qSet.indexOf(t) >= 0);
      const codecs: Array<string> = ['avc', 'hevc', 'av1'].filter((c: string) => cSet.indexOf(c) >= 0);
      let audioBps: number = 0;
      for (const a of auds) {
        const bps: number = Number(a['bandwidth']) || 0;
        if (bps > audioBps) audioBps = bps;
      }
      const sizeMB: number = Math.floor((bestBandwidth + audioBps) * page.duration / 8 / 1024 / 1024);
      const result: PageInspection = {
        page: page.page, cid: page.cid, part: page.part, duration: page.duration,
        qualities: qualities, codecs: codecs, sizeMB: sizeMB,
        width: bestWidth, height: bestHeight, frameRate: bestFps,
      };
      return result;
    } catch (error) {
      return empty;
    }
  }

  private qnToToken(id: number): string {
    const map: Record<number, string> = { 16: '360', 32: '480', 64: '720', 80: '1080', 112: '1080+', 120: '4k', 125: '4k', 126: '4k', 127: '8k' };
    return map[id] ?? '';
  }

  private streamCodec(v: Record<string, Object>): string {
    const codecs = String(v['codecs'] ?? '');
    if (codecs.toLowerCase().indexOf('av01') >= 0) return 'av1';
    if (codecs.toLowerCase().indexOf('hev') >= 0 || codecs.toLowerCase().indexOf('hvc') >= 0) return 'hevc';
    if (codecs.toLowerCase().indexOf('avc') >= 0 || codecs.toLowerCase().indexOf('h264') >= 0) return 'avc';
    return '';
  }

  /** 取合流 MP4 直链（fnval=0），鸿蒙端无需 ffmpeg 即可下载播放。 */
  async playUrl(bvid: string, cid: number, qn: number): Promise<PlayUrlResponse> {
    const url: string = `https://api.bilibili.com/x/player/playurl?bvid=${bvid}&cid=${cid}&qn=${qn}&fnval=0&fnver=0&fourk=0`;
    const text: string = await this.getText(url, `https://www.bilibili.com/video/${bvid}/`);
    return JSON.parse(text) as PlayUrlResponse;
  }

  async fetchRange(url: string, referer: string, start: number, end: number): Promise<ArrayBuffer> {
    const request: http.HttpRequest = http.createHttp();
    const header: Record<string, string> = this.headers(referer);
    header['Range'] = `bytes=${start}-${end}`;
    try {
      const response: http.HttpResponse = await request.request(url, {
        method: http.RequestMethod.GET,
        header: header,
        expectDataType: http.HttpDataType.ARRAY_BUFFER,
        connectTimeout: 15000,
        readTimeout: 60000,
        usingProxy: false,
      });
      if (response.responseCode < 200 || response.responseCode >= 300) {
        throw new Error(`HTTP ${response.responseCode}：分片 ${start}-${end}`);
      }
      return response.result as ArrayBuffer;
    } finally {
      request.destroy();
    }
  }

  /** 获取B站登录态（游客或未登录返回 isLogin=false）。 */
  async authStatus(): Promise<Record<string, Object>> {
    try {
      const text: string = await this.getText('https://api.bilibili.com/x/web-interface/nav', 'https://www.bilibili.com/');
      const obj: Record<string, Object> = JSON.parse(text) as Record<string, Object>;
      const data = obj['data'] as Record<string, Object>;
      const isLogin: boolean = Number(obj['code']) === 0 && Boolean(data && data['isLogin']);
      if (isLogin && data) {
        return {
          'isLogin': true,
          'uname': String(data['uname'] ?? ''),
          'mid': Number(data['mid']) || 0,
          'face': String(data['face'] ?? ''),
          'hasCredentials': this.cookie.length > 0,
        };
      }
      return { 'isLogin': false, 'hasCredentials': this.cookie.length > 0 };
    } catch (error) {
      return { 'isLogin': false, 'hasCredentials': this.cookie.length > 0 };
    }
  }
}
