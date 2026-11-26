import { getJson, cookieHeader, BiliResponse } from './client';
import {
  getMixinKey, fileNameFromUrl, setCachedMixin, getCachedMixin, clearCachedMixin,
  signUrl, WbiParams,
} from './wbi';
import type { LoginState, VideoRef } from '../types';

/** 风控错误码。 */
const RISK_CODES = new Set([-352, -403, -412, -799]);

export interface VideoInfo {
  bvid: string;
  aid: number;
  title: string;
  owner: string;
  ownerMid: number;
  pages: Array<{ page: number; cid: number; part: string; duration: number }>;
}

export interface PlayUrlInfo {
  quality: number;
  format: string;
  supportFormats: Array<{ quality: number; description: string; format: string }>;
  videoUrl?: string;
  audioUrl?: string;
  /** 主 CDN 403 时的备用地址 */
  videoBackups?: string[];
  audioBackups?: string[];
  videoSize?: number;
  audioSize?: number;
  dash: boolean;
}

export class BiliApi {
  /** 游客 cookie 罐：nav 会下发 buvid3/buvid4 等，空间接口依赖它们。 */
  private jar: Record<string, string> = {};

  constructor(private cookies: Record<string, string> = {}) {}

  setCookies(cookies: Record<string, string>): void {
    this.cookies = cookies;
  }

  private authHeaders(referer?: string): Record<string, string> {
    const all = { ...this.jar, ...this.cookies };
    return {
      ...cookieHeader(all),
      ...(referer ? { Referer: referer } : {}),
    };
  }

  /** 登录态与 WBI key 来源。游客也会返回 wbi_img。 */
  async nav(): Promise<BiliResponse<any>> {
    return getJson('https://api.bilibili.com/x/web-interface/nav', {
      headers: this.authHeaders('https://www.bilibili.com/'),
      jar: this.jar,
    });
  }

  async loginState(): Promise<LoginState> {
    try {
      const r = await this.nav();
      const d = r.data || {};
      return {
        isLogin: !!d.isLogin,
        uname: d.uname,
        mid: d.mid,
      };
    } catch {
      return { isLogin: false };
    }
  }

  /** 取 mixin key，优先用缓存，force 时刷新。 */
  async mixinKey(force = false): Promise<string> {
    if (!force) {
      const cached = getCachedMixin();
      if (cached) return cached;
    }
    const r = await this.nav();
    const img = r.data?.wbi_img;
    if (!img?.img_url || !img?.sub_url) {
      throw new Error(`无法获取 WBI key: code=${r.code} ${r.message}`);
    }
    const key = getMixinKey(fileNameFromUrl(img.img_url), fileNameFromUrl(img.sub_url));
    setCachedMixin(key);
    return key;
  }

  /** 带 WBI 签名的 GET，风控时刷新 key 重试一次。 */
  async signedGet(base: string, params: WbiParams, referer?: string): Promise<any> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const mk = await this.mixinKey(attempt > 0);
      const url = signUrl(base, params, mk);
      // 空间接口用游客态即可；带上 nav 下发的游客 cookie 会触发 412，故不传 jar。
      const r = await getJson(url, {
        headers: { ...cookieHeader(this.cookies), ...(referer ? { Referer: referer } : {}) },
        retries: 1,
      });
      if (r.code === 0) return r.data;
      if (RISK_CODES.has(r.code) && attempt === 0) {
        clearCachedMixin();
        continue;
      }
      throw new Error(`B站接口错误 ${base}: code=${r.code} ${r.message}`);
    }
    throw new Error(`B站接口风控重试失败: ${base}`);
  }

  /** 视频详情（无需签名）。 */
  async videoInfo(bvid: string): Promise<VideoInfo> {
    const r = await getJson(
      `https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`,
      { headers: this.authHeaders(`https://www.bilibili.com/video/${bvid}/`) }
    );
    if (r.code !== 0 || !r.data) throw new Error(`视频详情失败 ${bvid}: ${r.code} ${r.message}`);
    const d = r.data;
    return {
      bvid: d.bvid,
      aid: d.aid,
      title: d.title,
      owner: d.owner?.name || '未知作者',
      ownerMid: d.owner?.mid || 0,
      pages: (d.pages || []).map((p: any) => ({
        page: p.page,
        cid: p.cid,
        part: p.part || d.title,
        duration: p.duration || 0,
      })),
    };
  }

  /** 播放地址：拿 support_formats 用于清晰度降级，拿 DASH 流用于下载。 */
  async playUrl(bvid: string, cid: number, qn = 120): Promise<PlayUrlInfo> {
    const url =
      `https://api.bilibili.com/x/player/playurl?bvid=${encodeURIComponent(bvid)}` +
      `&cid=${cid}&qn=${qn}&fnval=16&fnver=0&fourk=1`;
    const r = await getJson(url, {
      headers: this.authHeaders(`https://www.bilibili.com/video/${bvid}/`),
    });
    if (r.code !== 0 || !r.data) {
      throw new Error(`播放地址失败 ${bvid} p${cid}: ${r.code} ${r.message}`);
    }
    const d = r.data;
    const supportFormats = (d.support_formats || []).map((x: any) => ({
      quality: x.quality,
      description: x.new_description || x.format || '',
      format: x.format || '',
    }));
    const dash = d.dash;
    if (!dash) {
      // durl 模式（少数老旧视频）：无 DASH，返回直链
      const durl = (d.durl || [])[0];
      return {
        quality: d.quality || qn,
        format: d.format || 'flv',
        supportFormats,
        videoUrl: durl?.url,
        videoSize: durl?.size,
        dash: false,
      };
    }
    // 选最高码率的视频/音频流（dash.video/audio 按带宽升序）
    const vids = dash.video || [];
    const auds = dash.audio || [];
    const bestVid = vids[vids.length - 1];
    const bestAud = auds[auds.length - 1];
    return {
      quality: d.quality || qn,
      format: bestVid?.codecs || '',
      supportFormats,
      videoUrl: bestVid?.baseUrl || bestVid?.base_url,
      audioUrl: bestAud?.baseUrl || bestAud?.base_url,
      videoBackups: bestVid?.backupUrl || bestVid?.backup_url || [],
      audioBackups: bestAud?.backupUrl || bestAud?.backup_url || [],
      videoSize: bestVid?.bandwidth,
      audioSize: bestAud?.bandwidth,
      dash: true,
    };
  }

  /** 从 support_formats 选不超过 maxQ 的最高清晰度。 */
  static pickQuality(support: Array<{ quality: number }>, maxQ = 120): number {
    const candidates = support.map((x) => x.quality).filter((q) => q > 0 && q <= maxQ);
    if (candidates.length === 0) return 64;
    return Math.max(...candidates);
  }
}
