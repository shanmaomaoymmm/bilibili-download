import { getJson, cookieHeader, BiliResponse } from './client';
import {
  getMixinKey, fileNameFromUrl, setCachedMixin, getCachedMixin, clearCachedMixin,
  signUrl, WbiParams,
} from './wbi';
import type { LoginState, VideoRef } from '../types';
import { parseCodecs } from '../codec';
import type { Codec } from '../codec';
import { qnToToken } from '../quality';

/** 风控错误码。 */
const RISK_CODES = new Set([-352, -403, -412, -799]);

export interface VideoInfo {
  bvid: string;
  aid: number;
  title: string;
  owner: string;
  ownerMid: number;
  pic: string;
  pages: Array<{ page: number; cid: number; part: string; duration: number }>;
}

/** 单个分 P 探测结果：可用清晰度档位、编码、预估大小。 */
export interface PageInspection {
  page: number;
  cid: number;
  part: string;
  duration: number;
  /** 可用清晰度档位 token（如 360/480/720/1080/1080+/4k/8k），从实际流推导。 */
  qualities: string[];
  /** 可用编码（avc/hevc/av1）。 */
  codecs: Codec[];
  /** 最高档视频流 + 音频流的合并预估大小（MB），用于列表展示。 */
  sizeMB: number;
  width?: number;
  height?: number;
  frameRate?: string;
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
  /** 实际选中视频流的分辨率、帧率与编码（用于日志核对）。 */
  width?: number;
  height?: number;
  frameRate?: string;
  codec?: Codec;
  /** 请求的编码在该档位不存在，已回退到其它编码。 */
  codecFallback?: boolean;
  dash: boolean;
}

/** 编码兼容性排序：H.264 优先，其次 HEVC，最后其它。 */
function codecRank(codecs?: string): number {
  const c = (codecs || '').toLowerCase();
  if (c.startsWith('avc1')) return 2;
  if (c.startsWith('hvc1') || c.startsWith('hev1')) return 1;
  return 0;
}

/** 从流的 codecid / codecs 识别编码。 */
function streamCodec(v: any): Codec | undefined {
  const id = Number(v?.codecid);
  if (id === 7) return 'avc';
  if (id === 12) return 'hevc';
  if (id === 13) return 'av1';
  const c = String(v?.codecs || '').toLowerCase();
  if (c.startsWith('avc1')) return 'avc';
  if (c.startsWith('hvc1') || c.startsWith('hev1')) return 'hevc';
  if (c.startsWith('av01')) return 'av1';
  return undefined;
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
        face: d.face,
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
  /** av 号（aid）换 BV 号：b23.tv 短链可能跳到 /video/av<aid>。 */
  async bvidFromAid(aid: number): Promise<string> {
    const r = await getJson(
      `https://api.bilibili.com/x/web-interface/view?aid=${aid}`,
      { headers: this.authHeaders('https://www.bilibili.com/') },
    );
    if (r.code !== 0 || !r.data?.bvid) throw new Error(`av${aid} 解析失败: ${r.code} ${r.message}`);
    return r.data.bvid as string;
  }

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
      pic: d.pic || '',
      pages: (d.pages || []).map((p: any) => ({
        page: p.page,
        cid: p.cid,
        part: p.part || d.title,
        duration: p.duration || 0,
      })),
    };
  }

  /**
   * 探测单个分 P 的可用清晰度、编码与预估大小。
   * 复用 playurl(fnval=4048) 的原始 dash 流，不下载任何内容。
   */
  async inspectPage(bvid: string, page: VideoInfo['pages'][number]): Promise<PageInspection> {
    const url =
      `https://api.bilibili.com/x/player/playurl?bvid=${encodeURIComponent(bvid)}` +
      `&cid=${page.cid}&qn=127&fnval=4048&fnver=0&fourk=1`;
    const r = await getJson(url, {
      headers: this.authHeaders(`https://www.bilibili.com/video/${bvid}/`),
    });
    if (r.code !== 0 || !r.data) {
      throw new Error(`分 P 探测失败 ${bvid} p${page.page}: ${r.code} ${r.message}`);
    }
    const d = r.data;
    const vids: any[] = (d.dash?.video || []).filter(
      (v: any) => (Number(v.id) || 0) > 0 && (v.baseUrl || v.base_url)
    );
    const audio: any[] = d.dash?.audio || [];

    // 可用档位 token（去重、按档位顺序）
    const tokenOrder = ['360', '480', '720', '1080', '1080+', '4k', '8k'];
    const qset = new Set<string>();
    for (const v of vids) {
      const t = qnToToken(Number(v.id));
      if (t) qset.add(t);
    }
    const qualities = tokenOrder.filter((t) => qset.has(t));

    // 可用编码：所有流里出现的 codecid/codecs
    const cset = new Set<Codec>();
    for (const v of vids) {
      const c = streamCodec(v);
      if (c) cset.add(c);
    }
    const codecs = (['avc', 'hevc', 'av1'] as Codec[]).filter((c) => cset.has(c));

    // 取最高档、码率最高的视频流估算大小：带宽(bps) × 秒 / 8 / 1024 / 1024
    const best = [...vids].sort((a, b) => {
      const QA: Record<string, number> = { '360': 16, '480': 32, '720': 74, '1080': 116, '1080+': 120, '4k': 126, '8k': 127 };
      const qa = qnToToken(Number(a.id)), qb = qnToToken(Number(b.id));
      return (QA[qb || ''] || 0) - (QA[qa || ''] || 0) || (b.bandwidth || 0) - (a.bandwidth || 0);
    })[0];
    const audioBps = audio.length ? Math.max(...audio.map((a: any) => Number(a.bandwidth) || 0)) : 0;
    const videoBps = Number(best?.bandwidth) || 0;
    const sizeMB = Math.round(((videoBps + audioBps) * page.duration) / 8 / 1024 / 1024);

    return {
      page: page.page,
      cid: page.cid,
      part: page.part,
      duration: page.duration,
      qualities,
      codecs,
      sizeMB,
      width: best?.width,
      height: best?.height,
      frameRate: best?.frameRate || best?.frame_rate,
    };
  }

  /**
   * 播放地址：拿 support_formats 用于清晰度降级，拿 DASH 流用于下载。
   *
   * 注意：B站返回的 dash.video 通常按清晰度**降序**排列（120…16），
   * 不能简单取数组末尾 —— 那会拿到最低的 360P 流。
   */
  async playUrl(
    bvid: string,
    cid: number,
    qn: number | number[] = 120,
    codec: Codec | Codec[] = 'avc'
  ): Promise<PlayUrlInfo> {
    // 候选 qn 按优先级排列；空数组 = 自动取实际最高档。
    // 请求时用最高候选值，确保接口把全部档位流都返回（本地再筛选）。
    const wanted = Array.isArray(qn) ? qn : [qn];
    const reqQn = wanted.length ? Math.max(120, ...wanted) : 127;
    const url =
      `https://api.bilibili.com/x/player/playurl?bvid=${encodeURIComponent(bvid)}` +
      `&cid=${cid}&qn=${reqQn}&fnval=4048&fnver=0&fourk=1`;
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
        quality: d.quality || wanted[0] || 120,
        format: d.format || 'flv',
        supportFormats,
        videoUrl: durl?.url,
        videoSize: durl?.size,
        dash: false,
      };
    }

    // 视频流：按候选 qn 优先级命中（缺档自动升到下一档）；auto 取实际最高档。
    // 每个档位内按编码优先级依次尝试（parseCodecs 已把 AVC 作为最后兜底），
    // 全部缺失才接受任意编码；不跨档降级。同档按「帧率最高 → H.264 → 码率最高」选择。
    const prefCodecs = parseCodecs(codec);
    const vids: any[] = (dash.video || []).filter(
      (v: any) => (Number(v.id) || 0) > 0 && (v.baseUrl || v.base_url)
    );
    const pickBest = (group: any[]): any =>
      [...group].sort((a, b) => {
        const fa = parseFloat(a.frameRate || a.frame_rate || '0') || 0;
        const fb = parseFloat(b.frameRate || b.frame_rate || '0') || 0;
        return (
          fb - fa ||
          codecRank(b.codecs) - codecRank(a.codecs) ||
          (b.bandwidth || 0) - (a.bandwidth || 0)
        );
      })[0];
    const poolForQn = (q: number): any[] | undefined => {
      const group = vids.filter((v) => Number(v.id) === q);
      if (!group.length) return undefined;
      for (const c of prefCodecs) {
        const exact = group.filter((v) => streamCodec(v) === c);
        if (exact.length) return exact;
      }
      return group;
    };

    let bestVid: any;
    for (const q of wanted) {
      const pool = poolForQn(q);
      if (pool) {
        bestVid = pickBest(pool);
        break;
      }
    }
    if (!bestVid && vids.length) {
      const maxQ = Math.max(...vids.map((v) => Number(v.id) || 0));
      const pool = poolForQn(maxQ);
      if (pool) bestVid = pickBest(pool);
    }
    const bestQ = bestVid ? Number(bestVid.id) : 0;
    const actualCodec = streamCodec(bestVid);

    // 音频流：数组顺序不保证按码率排列（末尾可能是 64kbps 档），显式选最好的 AAC
    const auds: any[] = [...(dash.audio || [])];
    auds.sort((a, b) => {
      const aAac = /^mp4a/i.test(a.codecs || '') ? 1 : 0;
      const bAac = /^mp4a/i.test(b.codecs || '') ? 1 : 0;
      return bAac - aAac || (b.bandwidth || 0) - (a.bandwidth || 0);
    });
    const bestAud = auds[0];
    if (!bestVid) throw new Error(`未获取到 DASH 视频流 ${bvid} p${cid}`);

    return {
      // 真实清晰度取自流 id，不能用 d.quality（它是请求值，与实际流可能不一致）
      quality: bestQ || d.quality || wanted[0] || 120,
      format: bestVid.codecs || '',
      supportFormats,
      width: bestVid.width,
      height: bestVid.height,
      frameRate: bestVid.frameRate || bestVid.frame_rate,
      codec: actualCodec,
      codecFallback: !!bestVid && actualCodec !== prefCodecs[0],
      videoUrl: bestVid.baseUrl || bestVid.base_url,
      audioUrl: bestAud?.baseUrl || bestAud?.base_url,
      videoBackups: bestVid.backupUrl || bestVid.backup_url || [],
      audioBackups: bestAud?.backupUrl || bestAud?.backup_url || [],
      videoSize: bestVid.bandwidth,
      audioSize: bestAud?.bandwidth,
      dash: true,
    };
  }

  /** 从 support_formats 选不超过 maxQ 的最高清晰度；请求过低时取最低可用档。 */
  static pickQuality(support: Array<{ quality: number }>, maxQ = 120): number {
    const qs = [...new Set(support.map((x) => x.quality).filter((q) => q > 0))]
      .sort((a, b) => a - b);
    if (qs.length === 0) return maxQ > 0 ? maxQ : 120;
    const within = qs.filter((q) => q <= maxQ);
    return within.length ? within[within.length - 1] : qs[0];
  }
}
