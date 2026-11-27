/** 视频解析（不下载）：输出可供 GUI 渲染的元信息与分 P 探测结果。 */
import { BiliApi, type PageInspection } from './bili/api';
import { detectKind, extractBvid, resolve, fetchUserProfile, type InputKind } from './resolver';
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
  /** 分 P 简要信息（page / part / duration / cid），供 GUI 分 P 下拉使用。 */
  pages: PageInspection[];
  collection?: CollectionMeta;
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

/** 单视频的分 P 探测上限，避免大集合一次请求过多 playurl 触发风控。 */
const LIST_PAGE_PROBE_LIMIT = 40;

export type InspectResult = InspectVideo | InspectList;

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
  maxPages = 100,
  forcedKind?: InputKind,
): Promise<InspectResult> {
  const kind = forcedKind || detectKind(input);

  if (kind === 'video') {
    const bvid = extractBvid(input);
    if (!bvid) throw new Error('没找到');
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
    // 每个视频的封面/时长已由列表接口给出；分 P 数需逐个探测 videoInfo（只读 view 接口，很轻）。
    // 仅探测前若干条，避免大集合一次发出过多请求。
    const probeCount = Math.min(refs.length, LIST_PAGE_PROBE_LIMIT);
    const probed = await mapLimit(refs.slice(0, probeCount), 4, async (r) => {
      try {
        const info = await api.videoInfo(r.bvid);
        const pages: PageInspection[] = info.pages.map((p) => ({
          page: p.page,
          cid: p.cid,
          part: p.part,
          duration: p.duration,
          qualities: [],
          codecs: [],
          sizeMB: 0,
        }));
        // 总时长以 view 接口为准（列表接口常不带 length）。
        const duration = pages.reduce((n, p) => n + p.duration, 0) || r.duration || 0;
        return { pic: info.pic || r.pic || '', duration, pages };
      } catch {
        return { pic: r.pic || '', duration: r.duration || 0, pages: [] as PageInspection[] };
      }
    });
    const items: InspectItem[] = refs.map((r, i) => {
      const p = i < probed.length ? probed[i] : { pic: r.pic || '', duration: r.duration || 0, pages: [] };
      return {
        bvid: r.bvid,
        title: r.title || r.bvid,
        owner: r.owner || '',
        index: r.index ?? i + 1,
        pic: p.pic,
        duration: p.duration,
        pages: p.pages,
        collection: r.collection,
      };
    });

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
