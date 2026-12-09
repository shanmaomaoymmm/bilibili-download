import { BiliApi } from '../bili/api';
import { finalUrl, getJson } from '../bili/client';
import type { VideoRef } from '../types';

/** 从任意输入中提取 BV 号。 */
export function extractBvid(input: string): string | null {
  const m = input.match(/BV[0-9A-Za-z]{10}/i);
  return m ? m[0] : null;
}

/** 输入是否是不依赖选项卡就能确定类型的视频目标（与 Rust resolver 保持一致）。 */
export function isExplicitVideoInput(input: string): boolean {
  const s = input.trim();
  if (/^BV[0-9A-Za-z]{10}$/i.test(s) || /^av\d+$/i.test(s)) return true;
  try {
    const url = new URL(s);
    if (!/(^|\.)bilibili\.com$/i.test(url.hostname)) return false;
    const seg = url.pathname.split('/').filter(Boolean);
    return seg[0] === 'video' && /^(BV[0-9A-Za-z]{10}|av\d+)$/i.test(seg[1] || '');
  } catch {
    return false;
  }
}

/** av 号（av170001 / aid=170001 / /video/av170001）。 */
function extractAid(input: string): number | null {
  const m = input.match(/(?:^|[/=?&]|\b)av(\d+)|(?:^|[?&])aid=(\d+)/i);
  return m ? parseInt(m[1] || m[2], 10) : null;
}

/** 把视频输入解析成 BV 号：直接 BV / b23.tv 短链跟随跳转 / av 号换 BV。 */
export async function resolveBvid(api: BiliApi, input: string): Promise<string> {
  const s = input.trim();
  const direct = extractBvid(s);
  if (direct) return direct;
  const aid = extractAid(s);
  if (aid !== null) return api.bvidFromAid(aid);
  if (/^https?:\/\//i.test(s)) {
    const url = await finalUrl(s);
    const bvid = extractBvid(url);
    if (bvid) return bvid;
    const redirectedAid = extractAid(url);
    if (redirectedAid !== null) return api.bvidFromAid(redirectedAid);
  }
  throw new Error('没找到');
}

/** 从 URL 提取指定路径段的数字 ID。 */
function extractId(input: string, pattern: RegExp): number | null {
  const m = input.match(pattern);
  return m ? parseInt(m[1], 10) : null;
}

/** 短链先跟随到最终地址再提 ID；失败时退回原输入。 */
async function normalizedInput(input: string): Promise<string> {
  const s = input.trim();
  if (/^https?:\/\//i.test(s)) {
    try { return await finalUrl(s); } catch { return s; }
  }
  return s;
}

/** 只从 space 链接里取 mid，不把纯数字当成 mid（纯数字的含义由调用方类型决定）。 */
function extractSpaceMid(input: string): number | null {
  const s = input.trim();
  return extractId(s, /space\.bilibili\.com\/(\d+)/i) ?? extractId(s, /m\.bilibili\.com\/space\/(\d+)/i);
}

/** UP 主 ID：space 链接取 mid；纯数字按 UID。/lists/ 链接属于错配，返回 null。 */
function extractUserId(input: string): number | null {
  const s = input.trim();
  if (/\/lists\//i.test(s)) return null;
  return extractSpaceMid(s) ?? (/^\d+$/.test(s) ? parseInt(s, 10) : null);
}

/** 合集/系列 ID：/lists/<id> 取 id；纯数字按列表 ID。 */
function extractListId(input: string): number | null {
  const s = input.trim();
  return extractId(s, /\/lists\/(\d+)/i) ?? (/^\d+$/.test(s) ? parseInt(s, 10) : null);
}

/**
 * B站列表接口返回的时长通常是 "MM:SS" / "HH:MM:SS" 字符串，
 * 直接 Number(...) 会得到 NaN。这里统一转成秒；已是数字（秒）时原样返回。
 */
export function parseDuration(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value !== 'string' || !value.trim()) return 0;
  const parts = value.trim().split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

export type InputKind = 'video' | 'user' | 'season' | 'series' | 'collection' | 'unknown';

/**
 * 自动识别输入类型（仅供未显式指定类型的兼容场景使用）。
 * GUI 解析和 CLI 下载一律以选项卡/子命令为准，不能靠数字大小猜类型。
 */
export function detectKind(input: string): InputKind {
  const s = input.trim();
  if (extractBvid(s)) return 'video';
  // 短链看不出类型，默认按视频解释；收藏集需显式传入 'collection'。
  if (/b23\.tv|bili2233\.cn/i.test(s) || extractAid(s) !== null) return 'video';

  // 合集（season）与系列（series）共用 space.bilibili.com/<mid>/lists/<id> 路径，
  // 靠 ?type= 区分。必须先于下面的 space/<mid> → user 规则判断，否则不带 type
  // 的裸 /lists/<id> 链接会因 URL 中含 space/<mid> 被误判为 UP 主，拉回整个投稿列表。
  if (/\/lists\/\d+/i.test(s)) {
    if (/type=series/i.test(s)) return 'series';
    return 'season'; // type=season 或裸链接都按合集
  }
  if (/type=season/i.test(s)) return 'season';
  if (/type=series/i.test(s)) return 'series';
  if (/space\.bilibili\.com\/\d+/i.test(s) || /m\.bilibili\.com\/space\/\d+/i.test(s)) return 'user';
  if (/^\d+$/.test(s)) return 'user'; // 裸数字按 UID
  return 'unknown';
}

/**
 * 用户空间：x/space/wbi/arc/search（必须 WBI 签名）。
 * maxPages 默认 Infinity：靠接口返回的 count 自然翻到最后一页，支持几万投稿；
 * CLI 的 --max-pages 可显式限制（调试/限流用）。
 */
async function resolveUser(api: BiliApi, input: string, maxPages = Infinity): Promise<VideoRef[]> {
  input = await normalizedInput(input);
  const mid = extractUserId(input);
  if (mid === null) throw new Error('没找到');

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
        duration: parseDuration(v.length),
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

/** 合集：x/polymer/web-space/seasons_archives_list（只认 season_id，与 series 不可互换）。 */
async function resolveSeason(api: BiliApi, input: string): Promise<VideoRef[]> {
  input = await normalizedInput(input);
  const midFromLink = extractSpaceMid(input);
  const seasonId = extractListId(input);
  if (seasonId === null) throw new Error('没找到');

  const out: VideoRef[] = [];
  let seasonName = '';
  let ownerMid = midFromLink || 0;
  let page = 1;
  while (true) {
    // 实测该接口可只靠 season_id 返回数据；meta.mid 比链接里的 mid 更权威。
    const url =
      `https://api.bilibili.com/x/polymer/web-space/seasons_archives_list` +
      `?season_id=${seasonId}&page_num=${page}&page_size=30`;
    const r = await getJson(url, {
      headers: { Referer: `https://space.bilibili.com/${ownerMid || seasonId}` },
      retries: 3,
    });
    if (r.code !== 0 || !r.data) {
      if (r.code === -404 || !r.data) throw new Error('没找到');
      throw new Error(`合集解析失败: ${r.code} ${r.message}`);
    }
    ownerMid = r.data.meta?.mid || ownerMid;
    if (!seasonName) seasonName = r.data.meta?.name || r.data.meta?.title || '';
    const archives = r.data.archives || [];
    if (page === 1 && archives.length === 0) throw new Error('没找到');
    for (const a of archives) {
      out.push({
        bvid: a.bvid,
        aid: a.aid,
        title: a.title,
        owner: a.owner?.name || '',
        ownerMid: ownerMid || a.owner?.mid || 0,
        pic: a.pic || '',
        duration: parseDuration(a.duration),
        source: 'season',
      });
    }
    const pageInfo = r.data.page || {};
    const totalPages = pageInfo.total_page ||
      (pageInfo.total && pageInfo.page_size ? Math.ceil(pageInfo.total / pageInfo.page_size) : 1);
    if (archives.length === 0 || page >= totalPages) break;
    page++;
  }
  const collection = {
    kind: 'season' as const,
    name: seasonName || String(seasonId),
    id: seasonId,
  };
  return out.map((r, i) => ({ ...r, collection, index: i + 1 }));
}

/** 视频列表：x/series/series 反查 mid + x/series/archives（只认 series_id，与 season 不可互换）。 */
async function resolveSeries(api: BiliApi, input: string): Promise<VideoRef[]> {
  input = await normalizedInput(input);
  const midFromLink = extractSpaceMid(input);
  const seriesId = extractListId(input);
  if (seriesId === null) throw new Error('没找到');

  // 先取 series meta：既用于反查 mid，也用于目录命名。纯数字 ID 也走这条路径。
  const metaRes = await getJson(`https://api.bilibili.com/x/series/series?series_id=${seriesId}`, {
    headers: { Referer: 'https://www.bilibili.com/' },
    retries: 2,
  });
  if (metaRes.code !== 0 || !metaRes.data) throw new Error('没找到');
  const realMid = midFromLink || metaRes.data.meta?.mid || null;
  if (!realMid) throw new Error('没找到');
  const seriesName = metaRes.data.meta?.name || String(seriesId);

  const out: VideoRef[] = [];
  let pn = 1;
  while (true) {
    const url =
      `https://api.bilibili.com/x/series/archives?mid=${realMid}&series_id=${seriesId}&pn=${pn}&ps=30`;
    const r = await getJson(url, {
      headers: { Referer: `https://space.bilibili.com/${realMid}` },
      retries: 3,
    });
    if (r.code !== 0 || !r.data) {
      if (r.code === -400 || r.code === -404 || !r.data) throw new Error('没找到');
      throw new Error(`系列解析失败: ${r.code} ${r.message}`);
    }
    const archives = r.data.archives || [];
    if (pn === 1 && archives.length === 0) throw new Error('没找到');
    for (const a of archives) {
      out.push({
        bvid: a.bvid,
        aid: a.aid,
        title: a.title,
        owner: a.owner?.name || '',
        ownerMid: realMid,
        pic: a.pic || '',
        duration: parseDuration(a.duration),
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

/**
 * 统一解析入口。
 * forcedKind 由 GUI 选项卡 / CLI 子命令显式传入；不传时保留 detectKind 兼容回退。
 * 纯数字 ID 的含义完全由 forcedKind 决定：user → UID，season → season_id，series → series_id。
 * season 与 series 的 ID 空间实测重合（1701588 等同时是两个不同用户的合法 ID），
 * 因此两者绝不合并、也不按接口试错；类型必须由调用方明确指定。
 */
export async function resolve(
  input: string,
  api: BiliApi,
  maxPages = Infinity,
  forcedKind?: InputKind,
): Promise<VideoRef[]> {
  const kind = forcedKind || detectKind(input);
  switch (kind) {
    case 'video': {
      const bvid = await resolveBvid(api, input);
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
      throw new Error('没找到');
  }
}
