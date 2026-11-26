import { BiliApi } from '../bili/api';
import { getJson } from '../bili/client';
import type { VideoRef } from '../types';

/** 从任意输入中提取 BV 号。 */
export function extractBvid(input: string): string | null {
  const m = input.match(/BV[0-9A-Za-z]{10}/);
  return m ? m[0] : null;
}

/** 从 URL 提取指定路径段的数字 ID。 */
function extractId(input: string, pattern: RegExp): number | null {
  const m = input.match(pattern);
  return m ? parseInt(m[1], 10) : null;
}

export type InputKind = 'video' | 'user' | 'season' | 'series' | 'unknown';

/** 识别输入类型。 */
export function detectKind(input: string): InputKind {
  const s = input.trim();
  if (extractBvid(s)) return 'video';
  if (/type=season/i.test(s) || /\/lists\/\d+\?type=season/i.test(s)) return 'season';
  if (/type=series/i.test(s) || /\/lists\/\d+\?type=series/i.test(s)) return 'series';
  if (/space\.bilibili\.com\/\d+/i.test(s)) return 'user';
  if (/^\d+$/.test(s)) return 'user'; // 裸数字按 UID
  return 'unknown';
}

/** 用户空间：x/space/wbi/arc/search（必须 WBI 签名）。 */
async function resolveUser(api: BiliApi, input: string, maxPages = 100): Promise<VideoRef[]> {
  const mid = extractId(input, /space\.bilibili\.com\/(\d+)/i) ?? parseInt(input, 10);
  if (!Number.isFinite(mid)) throw new Error(`无法解析用户 UID: ${input}`);

  // 来自浏览器 CDP 捕获的真实参数模板
  const WBI_BASE: Record<string, string | number> = {
    ps: 40,
    tid: 0,
    special_type: '',
    order: 'pubdate',
    index: 0,
    keyword: '',
    order_avoided: 'true',
    platform: 'web',
    web_location: '333.1387',
    'x-bili-locale-json': '{"c_locale":{"language":"zh","script":"Hans"},"always_translate":false}',
    'x-bili-device-req-json': '{"platform":"web","device":"pc","spmid":"333.1387","mobi_app":"web_cn"}',
    dm_img_list: '[]',
    dm_img_str: 'V2ViR0wgMS4wIChPcGVuR0wgRVMgMi4wIENocm9taXVtKQ',
    dm_cover_img_str: 'QU5HTEUgKEludGVsLCBJbnRlbChSKSBBcmMoVE0pIEE3NzAgR3JhcGhpY3MgKDB4MDAwMDU2QTApIERpcmVjdDNEMTEgdnNfNV8wIHBzXzVfMCwgRDNEMTEpR29vZ2xlIEluYy4gKEludGVsKQ',
    dm_img_inter: '{"ds":[],"wh":[4748,4526,46],"of":[153,306,153]}',
  };

  const refs = `https://space.bilibili.com/${mid}/upload/video`;
  const out: VideoRef[] = [];
  // 用户昵称与头像：优先取视频列表里的 author / pic，头像另取空间资料。
  let ownerName = '';
  for (let pn = 1; pn <= maxPages; pn++) {
    const params = { ...WBI_BASE, mid, pn };
    const data = await api.signedGet('https://api.bilibili.com/x/space/wbi/arc/search', params, refs);
    const vlist = data?.list?.vlist || [];
    for (const v of vlist) {
      if (!ownerName && v.author) ownerName = v.author;
      out.push({
        bvid: v.bvid,
        aid: v.aid,
        title: v.title,
        owner: v.author,
        ownerMid: mid,
        pic: v.pic || '',
        duration: Number(v.length) || 0,
        source: 'user',
      });
    }
    const count = data?.page?.count || 0;
    const ps = data?.page?.ps || 40;
    if (vlist.length === 0 || pn * ps >= count) break;
  }
  const collection = { kind: 'user' as const, name: ownerName || String(mid), id: mid };
  return out.map((r, i) => ({ ...r, collection, index: i + 1 }));
}

/** 取 UP 主资料：头像（正方形）、昵称。失败时回退到列表里的信息。 */
export async function fetchUserProfile(api: BiliApi, mid: number): Promise<{ face?: string; name?: string }> {
  try {
    const r = await getJson(`https://api.bilibili.com/x/web-interface/card?mid=${mid}`, {
      headers: { Referer: `https://space.bilibili.com/${mid}` },
      retries: 2,
    });
    const card = r?.data?.card || {};
    return { face: card.face || '', name: card.name || '' };
  } catch {
    return {};
  }
}

/** 合集：x/polymer/web-space/seasons_archives_list（实测直连可用）。 */
async function resolveSeason(api: BiliApi, input: string): Promise<VideoRef[]> {
  const mid = extractId(input, /space\.bilibili\.com\/(\d+)/i);
  const seasonId = extractId(input, /\/lists\/(\d+)/i);
  if (!seasonId) throw new Error(`无法解析合集 ID: ${input}`);

  const out: VideoRef[] = [];
  let seasonName = '';
  let page = 1;
  while (true) {
    const url =
      `https://api.bilibili.com/x/polymer/web-space/seasons_archives_list` +
      `?mid=${mid || 0}&season_id=${seasonId}&page_num=${page}&page_size=30`;
    const r = await getJson(url, {
      headers: { Referer: `https://space.bilibili.com/${mid || 0}` },
      retries: 3,
    });
    if (r.code !== 0 || !r.data) throw new Error(`合集解析失败: ${r.code} ${r.message}`);
    if (!seasonName) seasonName = r.data.meta?.name || r.data.meta?.title || '';
    const archives = r.data.archives || [];
    for (const a of archives) {
      out.push({
        bvid: a.bvid,
        aid: a.aid,
        title: a.title,
        owner: a.owner?.name || '',
        ownerMid: mid || a.owner?.mid || 0,
        pic: a.pic || '',
        duration: Number(a.duration) || 0,
        source: 'season',
      });
    }
    const pageInfo = r.data.page || {};
    if (archives.length === 0 || page >= (pageInfo.total_page || 1)) break;
    page++;
  }
  const collection = {
    kind: 'season' as const,
    name: seasonName || String(seasonId),
    id: seasonId,
  };
  return out.map((r, i) => ({ ...r, collection, index: i + 1 }));
}

/** 系列/播放列表：x/series/archives（实测直连可用）。 */
async function resolveSeries(api: BiliApi, input: string): Promise<VideoRef[]> {
  const mid = extractId(input, /space\.bilibili\.com\/(\d+)/i);
  const seriesId = extractId(input, /\/lists\/(\d+)/i);
  if (!seriesId) throw new Error(`无法解析系列 ID: ${input}`);

  // 先取 series meta：既用于反查 mid，也用于目录命名
  const metaRes = await getJson(`https://api.bilibili.com/x/series/series?series_id=${seriesId}`, {
    headers: { Referer: 'https://www.bilibili.com/' },
    retries: 2,
  });
  const realMid = mid || metaRes.data?.meta?.mid || null;
  if (!realMid) throw new Error(`无法确定系列所属用户 mid: ${input}`);
  const seriesName = metaRes.data?.meta?.name || String(seriesId);

  const out: VideoRef[] = [];
  let pn = 1;
  while (true) {
    const url =
      `https://api.bilibili.com/x/series/archives?mid=${realMid}&series_id=${seriesId}&pn=${pn}&ps=30`;
    const r = await getJson(url, {
      headers: { Referer: `https://space.bilibili.com/${realMid}` },
      retries: 3,
    });
    if (r.code !== 0 || !r.data) throw new Error(`系列解析失败: ${r.code} ${r.message}`);
    const archives = r.data.archives || [];
    for (const a of archives) {
      out.push({
        bvid: a.bvid,
        aid: a.aid,
        title: a.title,
        owner: a.owner?.name || '',
        ownerMid: realMid,
        pic: a.pic || '',
        duration: Number(a.duration) || 0,
        source: 'series',
      });
    }
    const pg = r.data.page || {};
    // page.total 是总条数，page.size 是每页条数 → 总页数需向上取整
    const totalPages = pg.total && pg.size ? Math.ceil(pg.total / pg.size) : 1;
    if (archives.length === 0 || pn >= totalPages) break;
    pn++;
  }
  const collection = { kind: 'series' as const, name: seriesName, id: seriesId };
  return out.map((r, i) => ({ ...r, collection, index: i + 1 }));
}

/** 统一解析入口。 */
export async function resolve(input: string, api: BiliApi, maxPages = 100): Promise<VideoRef[]> {
  const kind = detectKind(input);
  switch (kind) {
    case 'video': {
      const bvid = extractBvid(input)!;
      // 支持 ?p=N 指定分 P
      const pMatch = input.match(/[?&]p=(\d+)/);
      const ref: VideoRef = { bvid, source: 'video' };
      if (pMatch) ref.page = parseInt(pMatch[1], 10);
      return [ref];
    }
    case 'user':
      return resolveUser(api, input, maxPages);
    case 'season':
      return resolveSeason(api, input);
    case 'series':
      return resolveSeries(api, input);
    default:
      throw new Error(`无法识别的输入: ${input}`);
  }
}
