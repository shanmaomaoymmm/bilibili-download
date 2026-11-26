/** 视频解析（不下载）：输出可供 GUI 渲染的元信息与分 P 探测结果。 */
import { BiliApi, type PageInspection } from './bili/api';
import { detectKind, extractBvid, resolve } from './resolver';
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
  collection?: CollectionMeta;
}

export interface InspectList {
  kind: 'list';
  source: 'user' | 'season' | 'series';
  name: string;
  items: InspectItem[];
}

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

/** 解析输入：视频返回分 P 详情；UP 主/合集/系列返回视频列表。 */
export async function inspect(input: string, api: BiliApi, maxPages = 100): Promise<InspectResult> {
  const kind = detectKind(input);

  if (kind === 'video') {
    const bvid = extractBvid(input);
    if (!bvid) throw new Error(`无法从输入提取 BV 号: ${input}`);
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
    const refs = await resolve(input, api, maxPages);
    const items: InspectItem[] = refs.map((r, i) => ({
      bvid: r.bvid,
      title: r.title || r.bvid,
      owner: r.owner || '',
      index: r.index ?? i + 1,
      collection: r.collection,
    }));
    return {
      kind: 'list',
      source: kind,
      name: refs[0]?.collection?.name || (kind === 'user' ? '用户投稿' : kind === 'season' ? '合集' : '系列'),
      items,
    };
  }

  throw new Error(`无法识别的输入: ${input}`);
}
