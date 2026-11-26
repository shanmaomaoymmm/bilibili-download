import * as crypto from 'node:crypto';

/**
 * WBI 签名模块 —— 纯函数，与登录凭据完全解耦。
 * 签名输入 = URL 参数 + wts 时间戳 + 公开 mixin key，不含任何 Cookie。
 */

/** 64 位重排表，来自 B 站前端。注意 mixin key 只取重排后的前 32 位。 */
const MIXIN_KEY_ENC_TAB = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
  27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
  37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
  22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52,
];

/** 需从参数值中过滤的字符（坑点之一）。 */
const FILTER_RE = /[!'()*]/g;

let cachedMixin: { key: string; at: number } | null = null;
const MIXIN_TTL_MS = 30 * 60 * 1000;

function fileNameFromUrl(url: string): string {
  const name = url.split('/').pop() || '';
  return name.replace(/\.[^.]+$/, '');
}

/**
 * 从 img_key + sub_key 生成 mixin key。
 * @param imgKey nav.data.wbi_img.img_url 的文件名（不含扩展名）
 * @param subKey nav.data.wbi_img.sub_url 的文件名（不含扩展名）
 */
export function getMixinKey(imgKey: string, subKey: string): string {
  const raw = imgKey + subKey;
  if (raw.length < 64) {
    throw new Error(`WBI key 长度不足: ${raw.length} < 64`);
  }
  // 坑点：重排后只取前 32 位
  return MIXIN_KEY_ENC_TAB.map((i) => raw[i]).join('').slice(0, 32);
}

/** 缓存 mixin key，30 分钟内复用；force 时刷新。 */
export function setCachedMixin(key: string): void {
  cachedMixin = { key, at: Date.now() };
}

export function getCachedMixin(): string | null {
  if (cachedMixin && Date.now() - cachedMixin.at < MIXIN_TTL_MS) return cachedMixin.key;
  return null;
}

export function clearCachedMixin(): void {
  cachedMixin = null;
}

export type WbiParams = Record<string, string | number | boolean>;

/**
 * 对参数签名，返回带 w_rid 的查询串。
 * 步骤：加 wts -> 过滤值中的特殊字符 -> 按 key 字典序排序 -> urlencode -> md5(query+mixin)。
 */
export function sign(params: WbiParams, mixinKey: string): string {
  const p: WbiParams = { ...params };
  p.wts = Math.floor(Date.now() / 1000);

  // 坑点：过滤作用在值上
  const cleaned: Record<string, string> = {};
  for (const [k, v] of Object.entries(p)) {
    cleaned[k] = String(v).replace(FILTER_RE, '');
  }

  // 坑点：先按 key 排序再 urlencode。
  // 用 URLSearchParams 对齐 Python urlencode 的行为：空格→'+'，且 quote_via=quote_plus
  // （encodeURIComponent 会额外编码 / 等字符，导致签名不匹配）。
  const usp = new URLSearchParams();
  for (const k of Object.keys(cleaned).sort()) usp.append(k, cleaned[k]);
  const query = usp.toString();

  const wRid = crypto.createHash('md5').update(query + mixinKey).digest('hex');
  return `${query}&w_rid=${wRid}`;
}

/** 便捷函数：签名并拼成完整 URL。 */
export function signUrl(base: string, params: WbiParams, mixinKey: string): string {
  return `${base}?${sign(params, mixinKey)}`;
}

export { fileNameFromUrl };
