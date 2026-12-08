/**
 * 直连 HTTP 客户端。
 * 关键：
 * 1. 使用 Node 内置 fetch(undici) —— 原生 https.request 的 TLS 指纹会被 B 站风控返回 412。
 * 2. 不读取 HTTP_PROXY/HTTPS_PROXY 环境变量（B 站走代理会被风控）。
 */

export const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36';

export interface RequestOptions {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  timeoutMs?: number;
  /** 重试次数 */
  retries?: number;
  /** Cookie 罐：自动收集响应 Set-Cookie，下一次请求带上 */
  jar?: Record<string, string>;
}

export interface HttpResponse {
  status: number;
  headers: Headers;
  body: Buffer;
}

/** 直连请求（undici fetch，TLS 指纹接近浏览器）。 */
export async function request(url: string, opts: RequestOptions = {}): Promise<HttpResponse> {
  const retries = opts.retries ?? 3;
  const timeoutMs = opts.timeoutMs ?? 25000;

  const jarCookie = opts.jar && Object.keys(opts.jar).length
    ? Object.entries(opts.jar).map(([k, v]) => `${k}=${v}`).join('; ')
    : '';
  const headers: Record<string, string> = {
    'User-Agent': UA,
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9',
    ...(jarCookie ? { Cookie: jarCookie } : {}),
    ...(opts.headers || {}),
  };

  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: opts.method || 'GET',
        headers,
        signal: controller.signal,
        redirect: 'manual',
      });
      clearTimeout(timer);
      // 收集 Set-Cookie 到 jar
      if (opts.jar) {
        const sc = (res.headers as any).getSetCookie?.() as string[] | undefined;
        const list = sc || (res.headers.get('set-cookie') ? [res.headers.get('set-cookie')!] : []);
        for (const line of list) {
          const first = line.split(';')[0];
          const idx = first.indexOf('=');
          if (idx > 0) opts.jar[first.slice(0, idx).trim()] = first.slice(idx + 1).trim();
        }
      }
      const body = Buffer.from(await res.arrayBuffer());
      return { status: res.status, headers: res.headers, body };
    } catch (e) {
      clearTimeout(timer);
      lastErr = e;
      if (attempt < retries) await sleep(1000 * (attempt + 1));
    }
  }
  throw lastErr;
}

/** 跟随重定向返回最终 URL：b23.tv 短链需要跳转后的地址才能提取 BV / av 号。 */
export async function finalUrl(url: string, timeoutMs = 15000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA },
      signal: controller.signal,
      redirect: 'follow',
    });
    return res.url;
  } finally {
    clearTimeout(timer);
  }
}

export interface BiliResponse<T = any> {
  code: number;
  message: string;
  ttl?: number;
  data?: T;
  [k: string]: any;
}

/** B 站风控码：遇到时值得退避重试。 */
const RISK_CODES = new Set([-412, -352, -403, -509]);

/** 请求 JSON 并解析 B 站响应包。风控码自动退避重试。 */
export async function getJson<T = any>(url: string, opts: RequestOptions = {}): Promise<BiliResponse<T>> {
  const retries = opts.retries ?? 3;
  let last: BiliResponse<T> | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await request(url, { ...opts, retries: 0 });
    const text = res.body.toString('utf8');
    if (res.status < 200 || res.status >= 300) {
      if (attempt < retries && (res.status === 412 || res.status >= 500)) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
    }
    let parsed: BiliResponse<T>;
    try {
      parsed = JSON.parse(text) as BiliResponse<T>;
    } catch {
      throw new Error(`非 JSON 响应: ${text.slice(0, 200)}`);
    }
    if (RISK_CODES.has(parsed.code) && attempt < retries) {
      last = parsed;
      await sleep(2000 * (attempt + 1));
      continue;
    }
    return parsed;
  }
  return last!;
}

/** 解析任意 Headers 中的 Set-Cookie（供登录模块使用）。 */
export function parseSetCookie(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  const sc = (headers as any).getSetCookie?.() as string[] | undefined;
  const list = sc || (headers.get('set-cookie') ? [headers.get('set-cookie')!] : []);
  for (const line of list) {
    const first = line.split(';')[0];
    const idx = first.indexOf('=');
    if (idx > 0) out[first.slice(0, idx).trim()] = first.slice(idx + 1).trim();
  }
  return out;
}

/** Cookie 请求头构造。 */
export function cookieHeader(cookies?: Record<string, string>): Record<string, string> {
  if (!cookies || Object.keys(cookies).length === 0) return {};
  return { Cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ') };
}

/** 等待指定毫秒。 */
export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
