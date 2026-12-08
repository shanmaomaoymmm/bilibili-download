/** 视频解析（不下载）：输出可供 GUI 渲染的元信息与分 P 探测结果。 */
import { BiliApi, type PageInspection } from './bili/api';
import { detectKind, resolve, resolveBvid, fetchUserProfile, type InputKind } from './resolver';
import type { CollectionMeta } from './types';

export interface InspectVideo {
  kind: 'video';
  bvid: string;
  title: string;
  owner: string;
  ownerMid: number;
  /** 封面原始 URL（图像数据，仅 --json 模式对外输出原值）。 */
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
  /** 预估下载大小（MB），列表解析时为 0，滚动到视口后由 inspectItems 懒加载填充。 */
  sizeMB: number;
  /** 分 P 简要信息（page / part / duration / cid），供 GUI 分 P 下拉使用。
   * 列表解析时为空，滚动到视口后由 inspectItems 懒加载填充。 */
  pages: PageInspection[];
  collection?: CollectionMeta;
}

/** 单个列表项的详情（懒加载返回），字段与 InspectItem 对应。 */
export interface InspectItemDetail {
  bvid: string;
  /** 横版封面缩略图 URL。 */
  pic: string;
  /** 总时长（秒）。 */
  duration: number;
  /** 预估下载大小（MB）：用 P1 码率乘以总时长估算，避免逐个分 P 探测。 */
  sizeMB: number;
  pages: PageInspection[];
}

export interface InspectList {
  kind: 'list';
  source: 'user' | 'season' | 'series';
  name: string;
  /** user=正方形头像 URL；season/series=横版封面 URL。 */
  cover: string;
  /** 集合所属 UP 主 mid（用于「访问主页」）。 */
  ownerMid: number;
  /** 集合所属 UP 主昵称（封面右侧展示）。 */
  owner: string;
  items: InspectItem[];
}

/**
 * 列表解析不再逐个探测分 P：与 CLI 下载链路一致，只返回列表接口给出的基础信息
 * （bvid/title/pic/duration/index）。分 P 详情由 GUI 滚动到视口时按 bvid 懒加载，
 * 因此几万投稿也能秒开，不会因为探测上限被截断。
 */

/** 装扮收藏集里的单张卡面图或无水印/水印动画。 */
export interface InspectCollectionItem {
  id: string;
  name: string;
  kind: 'image' | 'video' | 'watermark';
  url: string;
  pic: string;
  duration: number;
}

/** 数字收藏集（装扮收藏集）解析结果，由 Rust CLI 的 info --kind collection 返回。 */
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

/** 封面在文本终端下的展示：文件名 + 短哈希，不打印 URL/图片。 */
export function coverDisplay(pic: string): string {
  if (!pic) return '(无封面)';
  const name = pic.split('/').pop()?.split('?')[0] || 'cover';
  let h = 0;
  for (let i = 0; i < pic.length; i++) h = (Math.imul(h, 31) + pic.charCodeAt(i)) >>> 0;
  return `${name} #${h.toString(16).slice(0, 8)}`;
}

/** 简单并发池：限制对 playurl 的同时请求数，降低风控概率。 */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = cursor++;
      if (i >= items.length) break;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

/**
 * 解析输入：视频返回分 P 详情；UP 主/合集/系列返回视频列表。
 * forcedKind 由 GUI 选项卡经 `info --kind` 传入；不传时才自动识别（CLI 兼容）。
 */
export async function inspect(
  input: string,
  api: BiliApi,
  maxPages = Infinity,
  forcedKind?: InputKind,
): Promise<InspectResult> {
  const kind = forcedKind || detectKind(input);

  if (kind === 'video') {
    const bvid = await resolveBvid(api, input);
    const info = await api.videoInfo(bvid);
    const pages = await mapLimit(info.pages, 4, async (p) => {
      try {
        return await api.inspectPage(bvid, p);
      } catch {
        // 单个分 P 探测失败不阻断整体，给出最小可用信息
        return {
          page: p.page, cid: p.cid, part: p.part, duration: p.duration,
          qualities: [], codecs: [], sizeMB: 0,
        } as PageInspection;
      }
    });
    return {
      kind: 'video',
      bvid: info.bvid,
      title: info.title,
      owner: info.owner,
      ownerMid: info.ownerMid,
      pic: info.pic,
      pages,
    };
  }

  if (kind === 'user' || kind === 'season' || kind === 'series') {
    const refs = await resolve(input, api, maxPages, kind);
    if (refs.length === 0) throw new Error('没找到');
    // 与 CLI 下载链路一致：只返回列表接口给出的基础信息，不逐个探测分 P。
    // 分 P/时长/封面由 GUI 滚动到视口时按 bvid 懒加载（inspectItems），几万投稿也能秒开。
    const items: InspectItem[] = refs.map((r, i) => ({
      bvid: r.bvid,
      title: r.title || r.bvid,
      owner: r.owner || '',
      index: r.index ?? i + 1,
      pic: r.pic || '',
      duration: r.duration || 0,
      sizeMB: 0,
      pages: [],
      collection: r.collection,
    }));

    // UP 主取正方形头像；合集/系列用第一条视频的横版封面兜底。
    // 昵称优先取 card 接口（合集/列表接口的 meta 不带 up 主昵称），失败时回退到视频里的 owner。
    let cover = kind === 'user' ? '' : items[0]?.pic || '';
    let listName = refs[0]?.collection?.name || (kind === 'user' ? '用户投稿' : kind === 'season' ? '合集' : '系列');
    let listOwner = items[0]?.owner || '';
    const ownerMid = refs[0]?.ownerMid || 0;
    if (ownerMid) {
      const profile = await fetchUserProfile(api, ownerMid);
      if (profile.name) listOwner = profile.name;
      if (kind === 'user') {
        cover = profile.face || '';
        if (profile.name) listName = profile.name;
      }
    }

    return {
      kind: 'list',
      source: kind,
      name: listName,
      cover,
      ownerMid,
      owner: listOwner,
      items,
    };
  }

  throw new Error('没找到');
}

/**
 * 批量懒加载列表项详情：按 bvid 取分 P / 时长 / 封面。
 * GUI 在列表项滚动到视口时调用，避免一次性探测几万个视频。
 * 单个失败返回最小可用 P1，不阻断其它项；下载时 CLI 会按 bvid 重新解析真实分 P。
 */
export async function inspectItems(bvids: string[], api: BiliApi): Promise<InspectItemDetail[]> {
  return mapLimit(bvids, 4, async (bvid): Promise<InspectItemDetail> => {
    try {
      const info = await api.videoInfo(bvid);
      const pages: PageInspection[] = info.pages.map((p) => ({
        page: p.page,
        cid: p.cid,
        part: p.part || info.title,
        duration: p.duration,
        qualities: [],
        codecs: [],
        sizeMB: 0,
      }));
      const duration = pages.reduce((n, p) => n + p.duration, 0);

      // 只对 P1 探测一次 playurl：拿到可下载的清晰度/编码档位，并按码率 × 总时长估算大小。
      // 避免几万个视频的所有分 P 都发 playurl 请求；与 CLI 下载链路「只探测 P1」的语义一致。
      // 同一视频各分 P 的可用档位通常相同，故把 P1 的档位回填给所有分 P 供下拉展示。
      let sizeMB = 0;
      if (info.pages.length) {
        try {
          const first = await api.inspectPage(bvid, info.pages[0]);
          const perSec = info.pages[0].duration > 0 ? first.sizeMB / info.pages[0].duration : 0;
          sizeMB = Math.round(perSec * duration) || first.sizeMB;
          for (const p of pages) {
            p.sizeMB = Math.round(perSec * p.duration);
            p.qualities = first.qualities;
            p.codecs = first.codecs;
            p.width = first.width;
            p.height = first.height;
            p.frameRate = first.frameRate;
          }
        } catch {
          // 单个视频探测失败：仍返回时长/分 P，档位留空（下拉回退到默认项）。
        }
      }

      return { bvid, pic: info.pic || '', duration, sizeMB, pages };
    } catch {
      return { bvid, pic: '', duration: 0, sizeMB: 0, pages: [] };
    }
  });
}
