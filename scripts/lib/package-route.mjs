/**
 * Linux / macOS 跨平台打包路由。
 *
 * 统一「直接打包」和「WSL 打包」的选择逻辑：
 *   - Windows：自动走 WSL（调用 scripts/container/{linux,macos}/build.ps1）
 *   - Linux / 其他类 Unix：直接执行 bash 脚本（scripts/container/{linux,macos}/build.sh）
 *
 * 可用 --mode=wsl|direct（或 BILI_PACKAGE_MODE）手动覆盖；auto 为默认。
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const KINDS = new Set(['linux', 'macos']);

/** 列出当前 Windows 主机上可用的 WSL 发行版。wsl.exe 常输出 UTF-16LE，需去掉 NUL。 */
export function detectWsl() {
  if (process.platform !== 'win32') return { available: false, distros: [] };
  const r = spawnSync('wsl.exe', ['--list', '--quiet'], {
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 1024 * 1024,
  });
  if (r.error || r.status !== 0) return { available: false, distros: [] };
  const text = String(r.stdout ?? '').replace(/\0/g, '');
  const distros = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return { available: distros.length > 0, distros };
}

/**
 * 解析某一个平台的打包路由。
 *
 * @param {'linux'|'macos'} platform 平台
 * @param {object} opts
 * @param {'auto'|'wsl'|'direct'} [opts.mode] 打包模式，默认 auto
 * @param {boolean} [opts.withZip] macOS 是否额外产出 app.zip
 * @param {string[]} [opts.forwarded] 原样转发给底层脚本的参数
 * @returns {{platform:string, mode:string, command:string, args:string[], env:object, note:string}}
 */
export function resolveUnixPackageRoute(platform, opts = {}) {
  if (!KINDS.has(platform)) {
    throw new Error(`未知打包平台: ${platform}（可选 linux / macos）`);
  }

  const requested = opts.mode || process.env.BILI_PACKAGE_MODE || 'auto';
  let mode;
  if (requested === 'auto') {
    mode = process.platform === 'win32' ? 'wsl' : 'direct';
  } else if (requested === 'wsl' || requested === 'direct') {
    mode = requested;
  } else {
    throw new Error(`未知打包模式: ${requested}（可选 auto / wsl / direct）`);
  }

  if (mode === 'wsl' && process.platform !== 'win32') {
    throw new Error('WSL 模式只能在 Windows 上使用；当前系统请用 --mode=direct');
  }
  if (mode === 'direct' && process.platform === 'win32') {
    throw new Error('Windows 无法直接运行 Linux/macOS 打包脚本；请安装 WSL 或使用 --mode=wsl');
  }

  const wsl = mode === 'wsl' ? detectWsl() : { available: false, distros: [] };
  if (mode === 'wsl' && !wsl.available) {
    throw new Error('未检测到可用的 WSL 发行版；请先安装 WSL2 并创建发行版（或用 --mode=direct 在 Linux 上构建）');
  }

  const forwarded = Array.isArray(opts.forwarded) ? opts.forwarded : [];
  const withZip = opts.withZip !== false;
  const container = path.join(ROOT, 'scripts', 'container');
  const env = { ...process.env };
  let command;
  let args;
  let note = '';

  if (mode === 'wsl') {
    command = 'powershell.exe';
    const ps = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File'];
    if (platform === 'linux') {
      // linux/build.ps1 会按需创建专用发行版并转发参数给 build.sh。
      args = [...ps, path.join(container, 'linux', 'build.ps1'), '-Args', ...forwarded];
    } else {
      const preferred = env.BILI_MACOS_WSL_DISTRO || env.BILI_WSL_DISTRO || 'bili-dl-builder';
      const distro = wsl.distros.includes(preferred) ? preferred : wsl.distros[0];
      env.BILI_MACOS_WSL_DISTRO = distro;
      note = `WSL 发行版: ${distro}`;
      args = [...ps, path.join(container, 'macos', 'build.ps1'), '-Args',
        ...(withZip ? ['--with-zip'] : []), ...forwarded];
    }
  } else {
    command = 'bash';
    if (platform === 'linux') {
      args = [path.join(container, 'build.sh'), ...forwarded];
    } else {
      args = [path.join(container, 'macos', 'build.sh'),
        ...(withZip ? ['--with-zip'] : []), ...forwarded];
    }
  }

  return { platform, mode, command, args, env, note };
}
