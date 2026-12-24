/**
 * Tauri / Web 远程双运行环境适配层。
 *
 * 桌面端继续走 Tauri invoke/event；浏览器打开 Rust CLI 的 Web 服务时，
 * 同一套业务命令映射到 /api/invoke，Tauri 事件映射到 SSE /api/events。
 */
import { t } from './i18n';
import { invoke as tauriInvoke } from '@tauri-apps/api/core';
import { listen as tauriListen, type UnlistenFn } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';

export const IS_WEB = !('__TAURI_INTERNALS__' in window) && !('__TAURI__' in window);

/** 鸿蒙端由 ArkWeb 注入原生桥；桌面 Tauri 与远程浏览器都没有该对象。 */
export const IS_HARMONY = !IS_WEB && typeof (window as any).__BiliNative !== 'undefined';

/** 兼容版（老旧 Windows + Supermium 社区内核）也注入 __BiliNative，但平台标签应显示 Windows。 */
export const IS_COMPAT = IS_HARMONY && typeof (window as any).__BILI_COMPAT__ !== 'undefined';

export type OsPlatform = 'windows' | 'macos' | 'linux' | 'harmony' | 'web';

/** 当前运行平台：决定标题栏样式、窗口材质与「自动」主题色是否可用。 */
export const OS_PLATFORM: OsPlatform = IS_HARMONY
  ? (IS_COMPAT ? 'windows' : 'harmony')
  : IS_WEB
    ? 'web'
    : /Mac/i.test(navigator.userAgent)
      ? 'macos'
      : /Win/i.test(navigator.userAgent)
        ? 'windows'
        : 'linux';

/**
 * 各平台外观策略（见 docs/GUI-DESIGN.md「平台外观」）：
 * - windows / macos：支持「自动」主题色（系统强调色）；
 * - linux：仅 GNOME 系桌面支持，由 Rust `supports_system_accent` 运行时判定；
 * - harmony / web：固定手动，参照其余 Linux。
 */
export const PLATFORM_OPAQUE = OS_PLATFORM === 'linux' || OS_PLATFORM === 'harmony';

export interface WebSession {
  firstRun: boolean;
  authenticated: boolean;
  /** 当前会话过期时间（Unix 秒），24 小时后需重新登录。 */
  expiresAt?: number | null;
  /** 是否已注册通行密钥。 */
  webAuthnAvailable?: boolean;
}

export interface WebAuthnCredential {
  id: string;
  label: string;
  createdAt: number;
}

/** 当前 Host 是否支持 WebAuthn（localhost 或 HTTPS 域名）。 */
export async function webAuthnCapability(): Promise<{
  rpId: string; usable: boolean; registered: number; reason: string;
}> {
  const res = await fetch('/api/webauthn/capability');
  return readJson(res);
}

/** Rust 把 WebAuthn 二进制字段序列化为 base64url 字符串，交给浏览器前需还原为 Uint8Array。 */
function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** 浏览器返回的 ArrayBuffer 要编码成 base64url，Rust 的 webauthn-rs 才能反序列化。 */
function encodeBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** webauthn-rs 的 challenge 响应形如 { publicKey: {...} }，不能把外层直接传给 create()。 */
function toCreationOptions(challenge: any): PublicKeyCredentialCreationOptions {
  const options = challenge?.publicKey;
  if (!options) throw new Error(t('注册挑战缺少 publicKey'));
  options.challenge = decodeBase64Url(options.challenge);
  options.user.id = decodeBase64Url(options.user.id);
  if (Array.isArray(options.excludeCredentials)) {
    options.excludeCredentials = options.excludeCredentials.map((c: any) => ({
      ...c,
      id: decodeBase64Url(c.id),
    }));
  }
  return options as PublicKeyCredentialCreationOptions;
}

function toRequestOptions(challenge: any): PublicKeyCredentialRequestOptions {
  const options = challenge?.publicKey;
  if (!options) throw new Error(t('认证挑战缺少 publicKey'));
  options.challenge = decodeBase64Url(options.challenge);
  if (Array.isArray(options.allowCredentials)) {
    options.allowCredentials = options.allowCredentials.map((c: any) => ({
      ...c,
      id: decodeBase64Url(c.id),
    }));
  }
  return options as PublicKeyCredentialRequestOptions;
}

/** JSON.stringify(PublicKeyCredential) 在浏览器里只会得到 {}，必须显式展开二进制字段。 */
function serializeRegistrationCredential(credential: PublicKeyCredential) {
  const response = credential.response as AuthenticatorAttestationResponse;
  const transports = typeof (response as any).getTransports === 'function'
    ? (response as any).getTransports() as string[]
    : undefined;
  return {
    id: credential.id,
    rawId: encodeBase64Url(credential.rawId),
    type: credential.type,
    response: {
      attestationObject: encodeBase64Url(response.attestationObject),
      clientDataJSON: encodeBase64Url(response.clientDataJSON),
      ...(transports?.length ? { transports } : {}),
    },
  };
}

function serializeAuthenticationCredential(credential: PublicKeyCredential) {
  const response = credential.response as AuthenticatorAssertionResponse;
  return {
    id: credential.id,
    rawId: encodeBase64Url(credential.rawId),
    type: credential.type,
    response: {
      authenticatorData: encodeBase64Url(response.authenticatorData),
      clientDataJSON: encodeBase64Url(response.clientDataJSON),
      signature: encodeBase64Url(response.signature),
      userHandle: response.userHandle ? encodeBase64Url(response.userHandle) : null,
    },
  };
}

/** 注册通行密钥：需已登录。返回新凭据摘要。 */
export async function webAuthnRegister(): Promise<WebAuthnCredential> {
  const begin = await readJson<{ state: string; challenge: unknown }>(
    await fetch('/api/webauthn/register/begin', { method: 'POST' }),
  );
  const credential = await navigator.credentials.create({
    publicKey: toCreationOptions(begin.challenge),
  });
  if (!credential) throw new Error(t('未生成通行密钥'));
  const result = await readJson<{ id: string; label: string }>(
    await fetch('/api/webauthn/register/finish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        state: begin.state,
        credential: serializeRegistrationCredential(credential as PublicKeyCredential),
      }),
    }),
  );
  return { id: result.id, label: result.label, createdAt: Math.floor(Date.now() / 1000) };
}

/** 使用通行密钥登录，成功后携带会话 Cookie。 */
export async function webAuthnLogin(): Promise<void> {
  const begin = await readJson<{ state: string; challenge: unknown }>(
    await fetch('/api/webauthn/login/begin', { method: 'POST' }),
  );
  const credential = await navigator.credentials.get({
    publicKey: toRequestOptions(begin.challenge),
  });
  if (!credential) throw new Error(t('未读取到通行密钥'));
  await readJson(await fetch('/api/webauthn/login/finish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      state: begin.state,
      credential: serializeAuthenticationCredential(credential as PublicKeyCredential),
    }),
  }));
}

async function readJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw new Error(String(data.error || `HTTP ${res.status}`));
  }
  return data as T;
}

/** 统一命令入口：Web 模式下转发给 Rust CLI 的 HTTP 服务。 */
export async function invoke<T = unknown>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!IS_WEB) return tauriInvoke<T>(cmd, args);
  const res = await fetch('/api/invoke', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cmd, args }),
  });
  const payload = await readJson<{ result: T }>(res);
  return payload.result;
}

/** 统一事件入口：Web 模式用 SSE 承载 cli-line / cli-done。 */
export async function listen<T>(
  event: string,
  handler: (payload: { payload: T }) => void,
): Promise<UnlistenFn> {
  if (!IS_WEB) return tauriListen<T>(event, handler);
  if (event !== 'cli-line' && event !== 'cli-done') return () => {};

  const source = new EventSource('/api/events');
  const onMessage = (e: MessageEvent<string>) => {
    try {
      const msg = JSON.parse(e.data) as { event: string; payload: T };
      if (msg.event === event) handler({ payload: msg.payload });
    } catch {
      // 忽略非法事件帧
    }
  };
  source.addEventListener('message', onMessage as EventListener);
  return () => {
    source.removeEventListener('message', onMessage as EventListener);
    source.close();
  };
}

/** 浏览器模式没有原生窗口；提供同形 API 让调用方无需分支。 */
const webWindow = {
  setTheme: async () => {},
  minimize: async () => {},
  toggleMaximize: async () => {},
  close: async () => {},
  isMaximized: async () => false,
};

export const appWindow = IS_WEB ? webWindow : getCurrentWindow();

// ---- Web 远程会话 ----

export async function getWebSession(): Promise<WebSession> {
  if (!IS_WEB) {
    return { firstRun: false, authenticated: true };
  }
  return readJson<WebSession>(await fetch('/api/session'));
}

export async function webSetup(username: string, password: string): Promise<void> {
  await readJson(await fetch('/api/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  }));
}

export async function webLogin(username: string, password: string): Promise<void> {
  await readJson(await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  }));
}

export async function webLogout(): Promise<void> {
  await readJson(await fetch('/api/logout', { method: 'POST' }));
}
