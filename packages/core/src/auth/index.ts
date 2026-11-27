import * as fs from 'node:fs';
import * as QRCode from 'qrcode';
import { getJson, request, parseSetCookie, sleep } from '../bili/client';
import { BiliApi } from '../bili/api';
import { COOKIE_FILE, ensureLayout } from '../paths';
import type { AuthResult, LoginState, QrLoginTicket, QrPollResult, Reporter } from '../types';

const PASSPORT = 'https://passport.bilibili.com';
const PASSPORT_HEADERS = {
  Referer: `${PASSPORT}/login`,
  Origin: PASSPORT,
};

/** 从本地 cookies.json 读取登录态。 */
export function loadCookies(): Record<string, string> {
  ensureLayout();
  if (!fs.existsSync(COOKIE_FILE)) return {};
  try {
    const raw = JSON.parse(fs.readFileSync(COOKIE_FILE, 'utf8'));
    return raw.cookies || {};
  } catch {
    return {};
  }
}

export function saveCookies(cookies: Record<string, string>): void {
  ensureLayout();
  fs.writeFileSync(COOKIE_FILE, JSON.stringify({ cookies }, null, 2), 'utf8');
}

export function clearCookies(): void {
  if (fs.existsSync(COOKIE_FILE)) fs.unlinkSync(COOKIE_FILE);
}

/** 本地是否存有可用的登录凭据（有 SESSDATA 才算）。 */
function hasStoredCredentials(): boolean {
  const cookies = loadCookies();
  return !!(cookies.SESSDATA || cookies.bili_jct || cookies.DedeUserID);
}

/** 读取当前登录态（含头像），供 CLI 与 GUI 共用。
 * nav 实测优先：即使本地 Cookie 未过期，服务端也可能已让会话失效。 */
export async function getLoginState(): Promise<LoginState> {
  const state = await new BiliApi(loadCookies()).loginState();
  return { ...state, hasCredentials: hasStoredCredentials() };
}

/** 生成二维码票据；GUI 可直接用 qrDataUrl 渲染图片。 */
export async function createQrLogin(): Promise<QrLoginTicket> {
  const gen = await getJson(`${PASSPORT}/x/passport-login/web/qrcode/generate`, {
    headers: PASSPORT_HEADERS,
    retries: 2,
  });
  if (gen.code !== 0 || !gen.data?.qrcode_key || !gen.data?.url) {
    throw new Error(`二维码生成失败: ${gen.code} ${gen.message}`);
  }
  const { qrcode_key: key, url } = gen.data;
  const qrDataUrl = await QRCode.toDataURL(url, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 240,
    color: { dark: '#1b1b1fff', light: '#ffffffff' },
  });
  return { key, url, qrDataUrl };
}

/** 轮询一次扫码结果；成功时落盘 Cookie 并返回最新登录态。 */
export async function pollQrLogin(key: string): Promise<QrPollResult> {
  const pollRes = await request(
    `${PASSPORT}/x/passport-login/web/qrcode/poll?qrcode_key=${encodeURIComponent(key)}`,
    { headers: PASSPORT_HEADERS, retries: 2 }
  );
  const poll = JSON.parse(pollRes.body.toString('utf8'));
  const d = poll.data || {};
  if (d.code === 0) {
    // 登录凭据在 poll 响应的 Set-Cookie 头里
    const fromHeader = parseSetCookie(pollRes.headers);
    const cookies = { ...fromHeader, ...extractCookiesFromUrl(d.url || '') };
    if (Object.keys(cookies).length === 0) return { status: 'failed' };
    saveCookies(cookies);
    return { status: 'success', state: await new BiliApi(cookies).loginState() };
  }
  if (d.code === 86038) return { status: 'expired' };
  if (d.code === 86090) return { status: 'scanned' };
  return { status: 'pending' }; // 86039：未扫描
}

/** 二维码登录。CLI 与 GUI 都走 createQrLogin / pollQrLogin 同一套流程。 */
export async function qrLogin(reporter: Reporter, timeoutSec = 180): Promise<boolean> {
  reporter.log('正在生成登录二维码…');
  const ticket = await createQrLogin();

  // 终端渲染 ASCII 二维码（GUI 走 qrDataUrl）
  try {
    const ascii = await QRCode.toString(ticket.url, { type: 'terminal', small: true });
    reporter.qrcode(ascii);
  } catch {
    reporter.qrcode(`请用 B 站 App 扫码: ${ticket.url}`);
  }
  reporter.log('请用 B 站 App 扫码登录（在手机端确认）…', 'info');

  const deadline = Date.now() + timeoutSec * 1000;
  while (Date.now() < deadline) {
    await sleep(2000);
    const result = await pollQrLogin(ticket.key);
    if (result.status === 'success') {
      reporter.log('登录成功，Cookie 已保存到本地 data/cookies.json', 'success');
      return true;
    }
    if (result.status === 'failed') {
      reporter.log('扫码成功但未获取到 Cookie，请重试', 'warn');
      return false;
    }
    if (result.status === 'expired') {
      reporter.log('二维码已失效，请重新执行 login', 'warn');
      return false;
    }
    if (result.status === 'scanned') reporter.log('已扫描，请在手机上确认…', 'info');
  }
  reporter.log('登录超时', 'warn');
  return false;
}

/** 从 URL query 中提取可能的 cookie 字段（兼容部分返回）。 */
function extractCookiesFromUrl(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const u = new URL(url);
    for (const [k, v] of u.searchParams.entries()) {
      if (['SESSDATA', 'bili_jct', 'DedeUserID', 'DedeUserID__ckMd5', 'sid'].includes(k)) {
        out[k] = v;
      }
    }
  } catch {
    // ignore
  }
  return out;
}

/** 认证入口：检查登录态，未登录时交互选择。 */
export async function authenticate(
  reporter: Reporter,
  opts: { guest?: boolean; autoPrompt?: boolean } = {}
): Promise<AuthResult> {
  const cookies = loadCookies();
  const api = new BiliApi(cookies);
  const state = await api.loginState();

  if (state.isLogin) {
    return { state, mode: 'logged-in' };
  }

  if (opts.guest) {
    reporter.log('游客模式：最高清晰度受限，部分视频不可下载', 'warn');
    return { state: { isLogin: false }, mode: 'guest' };
  }

  if (!opts.autoPrompt) {
    return { state: { isLogin: false }, mode: 'guest' };
  }

  reporter.log('未检测到登录态。扫码登录可解锁更高清晰度与大会员内容。', 'warn');
  reporter.log('游客模式限制：', 'warn');
  reporter.log('  · 最高约 480P，无法获取 120/4K/杜比视界', 'warn');
  reporter.log('  · 充电专属、大会员视频不可下载', 'warn');
  reporter.log('  · 列表接口更易触发风控，可能需要重试', 'warn');

  const choice = await reporter.ask('请选择', ['扫码登录（推荐）', '游客模式继续', '退出']);
  if (choice === 1) {
    const ok = await qrLogin(reporter);
    if (ok) {
      const newCookies = loadCookies();
      const newState = await new BiliApi(newCookies).loginState();
      return { state: newState, mode: newState.isLogin ? 'logged-in' : 'guest' };
    }
    return { state: { isLogin: false }, mode: 'guest' };
  }
  if (choice === 2) {
    return { state: { isLogin: false }, mode: 'guest' };
  }
  throw new Error('用户取消');
}
