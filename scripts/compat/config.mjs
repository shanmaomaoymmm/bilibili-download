/** 统一 compat 兼容版（XP/Vista/Win7 一套代码线）的公共配置。 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(SCRIPT_DIR, '..', '..');
export const CACHE = path.join(ROOT, '.deps-cache');
export const RELEASES = path.join(ROOT, 'releases');

/** Supermium 150 r2.02 便携包：最后一个同时覆盖 XP/Vista/Win7 的社区 Chromium 基线。 */
export const SUPERMIUM = {
  x86: {
    url: 'https://github.com/win32ss/supermium/releases/download/v150-r2.02/supermium_150_32_nonsetup.zip',
    sha256: '00677d17795044f490c4bc83afa49ff5e66626793432c544dd91efff91af2bc5',
    legacy: path.join(CACHE, 'kernel-test', 'supermium150-32.zip'),
  },
  x64: {
    url: 'https://github.com/win32ss/supermium/releases/download/v150-r2.02/supermium_150_64_nonsetup.zip',
    sha256: '50498112ed7107df9ec3b59794850eff5a9c08918895308bcb529171a5e9a007',
    legacy: path.join(CACHE, 'kernel-test', 'supermium150-64.zip'),
  },
};

function normalizeArch(v) {
  const a = String(v).toLowerCase();
  if (a !== 'x64' && a !== 'x86') throw new Error(`不支持的架构: ${v}（仅 x64/x86）`);
  return a;
}

/** 支持 --arch=x86 / --arch x86 / 位置参数 x86；默认 x64。 */
export function resolveArch(argv = process.argv.slice(2)) {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--arch=')) return normalizeArch(a.slice('--arch='.length));
    if (a === '--arch' && argv[i + 1]) return normalizeArch(argv[i + 1]);
    if (a === 'x64' || a === 'x86') return a;
  }
  return process.env.BILI_COMPAT_ARCH === 'x86' ? 'x86' : 'x64';
}

export function compatPaths(arch) {
  const a = normalizeArch(arch);
  const dir = path.join(CACHE, `compat-${a}`);
  return {
    arch: a,
    triple: a === 'x64' ? 'x86_64-pc-windows-msvc' : 'i686-pc-windows-msvc',
    dir,
    cli: path.join(dir, 'bili-dl.exe'),
    bx: path.join(dir, 'bx.dll'),
    win7Shim: path.join(dir, 'bili_compat.dll'),
    launcher: path.join(dir, 'bili-desktop.exe'),
    web: path.join(dir, 'web'),
    stageRoot: path.join(dir, 'stage'),
    supermiumZip: path.join(CACHE, `supermium-150-${a}.zip`),
  };
}
