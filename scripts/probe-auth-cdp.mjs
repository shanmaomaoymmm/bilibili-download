/**
 * CDP 探测：B 站登录凭据（Cookie）的有效期策略与自动续期可行性。
 *
 * 用 headless Chrome + Chrome DevTools Protocol：
 *  - Network.responseReceivedExtraInfo 捕获原始 Set-Cookie（含 Max-Age / Expires / HttpOnly / Secure / SameSite）
 *  - 在页面上下文 fetch 各接口，观察是否下发/刷新凭据
 *  - 检查 localStorage 是否存有 refresh_token（网页端静默续期的关键）
 *
 * 输出：data/auth-cdp-probe.json（运行时数据，不提交）
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333;
const PROFILE = path.join(os.tmpdir(), `bili-cdp-auth-${Date.now()}`);
const OUT = path.join(process.cwd(), 'data', 'auth-cdp-probe.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function cdpHttp(pathname, method = 'GET') {
  const res = await fetch(`http://127.0.0.1:${PORT}${pathname}`, { method });
  return res.json();
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.onopen = () => resolve(ws);
    ws.onerror = (e) => reject(new Error('WS error: ' + (e.message || e)));
  });
}

let seq = 0;
const pending = new Map();
function makeCaller(ws) {
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      return;
    }
    if (msg.method === 'Network.responseReceivedExtraInfo') {
      const h = msg.params.headers || {};
      const setCookie = h['set-cookie'] || h['Set-Cookie'];
      if (setCookie) {
        const lines = Array.isArray(setCookie) ? setCookie : String(setCookie).split(/\r?\n/);
        for (const line of lines) {
          const name = String(line).split('=')[0].trim();
          if (/SESSDATA|bili_jct|DedeUserID|sid|buvid|refresh/i.test(name)) {
            cookies.push({ url: extraUrl.get(msg.params.requestId) || '', header: String(line).slice(0, 400) });
          }
        }
      }
    }
    if (msg.method === 'Network.requestWillBeSent') {
      extraUrl.set(msg.params.requestId, msg.params.request.url);
    }
  };
  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
}

const cookies = [];
const extraUrl = new Map();

async function evaluate(call, expression) {
  const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  return r.result?.value ?? r.exceptionDetails?.text ?? null;
}

async function main() {
  fs.mkdirSync(PROFILE, { recursive: true });
  const chrome = spawn(CHROME, [
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--disable-extensions',
    'about:blank',
  ], { stdio: 'ignore' });

  let version;
  for (let i = 0; i < 40; i++) {
    try { version = await cdpHttp('/json/version'); break; } catch { await sleep(250); }
  }
  if (!version) { chrome.kill(); throw new Error('CDP 未就绪'); }

  const target = await cdpHttp('/json/new?about:blank', 'PUT');
  const ws = await connect(target.webSocketDebuggerUrl);
  const call = makeCaller(ws);
  await call('Page.enable');
  await call('Network.enable');

  const report = { probedAt: new Date().toISOString(), setCookies: cookies, fetches: {}, localStorage: {}, notes: [] };

  // 1) 访问首页，捕获游客态 Set-Cookie 属性
  await call('Page.navigate', { url: 'https://www.bilibili.com/' });
  await sleep(4500);
  report.fetches.homeTitle = await evaluate(call, 'document.title');

  // 2) nav 接口：未登录时的返回结构（isLogin / 是否有 Set-Cookie 续期）
  report.fetches.nav = await evaluate(call, `(async()=>{
    try{
      const r=await fetch('https://api.bilibili.com/x/web-interface/nav',{credentials:'include'});
      const j=await r.json();
      return {code:j.code, isLogin:!!(j.data&&j.data.isLogin), uname:j.data&&j.data.uname,
        setCookie:r.headers.get('set-cookie')||'' };
    }catch(e){return {error:String(e)}}
  })()`);

  // 3) localStorage 中的 refresh_token（网页端静默续期关键）
  report.localStorage.keys = await evaluate(call,
    `Object.keys(localStorage).filter(k=>/refresh|token|sess|login/i.test(k))`);

  // 4) 探测 refresh_token 接口（游客态：应报错，用于确认端点与参数形态）
  report.fetches.refreshToken = await evaluate(call, `(async()=>{
    try{
      const r=await fetch('https://passport.bilibili.com/x/passport-login/web/oauth2/refresh_token',{
        credentials:'include', headers:{'Referer':'https://www.bilibili.com/'}});
      const t=await r.text();
      return {status:r.status, body:t.slice(0,400)};
    }catch(e){return {error:String(e)}}
  })()`);

  // 5) 探测 cookie/info（刷新判定入口）：游客态返回 code=-101/-400，用于确认端点存在与参数形态
  for (const url of [
    'https://passport.bilibili.com/x/passport-login/web/cookie/info',
    'https://passport.bilibili.com/x/passport-login/web/cookie/refresh',
    'https://passport.bilibili.com/x/passport-login/web/confirm/refresh',
  ]) {
    report.fetches[url] = await evaluate(call, `(async()=>{
      try{
        const r=await fetch(${JSON.stringify(url)},{credentials:'include',headers:{'Referer':'https://www.bilibili.com/'}});
        const t=await r.text();
        return {status:r.status, body:t.slice(0,300)};
      }catch(e){return {error:String(e)}}
    })()`);
  }

  // 6) 已登录态 localStorage 的续期凭据键名（游客态为空，仅记录键名规律）
  report.localStorage.allKeys = await evaluate(call, `Object.keys(localStorage)`);

  report.notes.push('Set-Cookie 列表来自 Network.responseReceivedExtraInfo；游客态无 SESSDATA，只能看到 buvid 等设备 Cookie 的过期属性。');
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2), 'utf8');
  console.log('PROBE_DONE', OUT);
  console.log(JSON.stringify({
    nav: report.fetches.nav,
    localStorageKeys: report.localStorage.keys,
    refreshToken: report.fetches.refreshToken,
    setCookieSample: cookies.slice(0, 12),
  }, null, 2));

  ws.close();
  chrome.kill();
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch {}
}

main().catch((e) => { console.error('PROBE_ERROR', e); process.exit(1); });
