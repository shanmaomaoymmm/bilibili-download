/** Windows 兼容版（winlegacy）构建链的公共配置：架构解析与分架构缓存路径。 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(SCRIPT_DIR, '..', '..');
export const CACHE = path.join(ROOT, '.deps-cache');
export const RELEASES = path.join(ROOT, 'releases');

/** WebView2 109.0.1518.78（最后一个支持 Win7 的固定版本）。 */
export const WV2_109 = {
  x64: {
    url: 'https://github.com/westinyang/WebView2RuntimeArchive/releases/download/109.0.1518.78/Microsoft.WebView2.FixedVersionRuntime.109.0.1518.78.x64.cab',
    assetId: 96017472,
    sha256: '7622281cf83de1a35e3a471f432f7a897d65f0a7d3975df08512b7b253dd45c7',
  },
  x86: {
    url: 'https://github.com/westinyang/WebView2RuntimeArchive/releases/download/109.0.1518.78/Microsoft.WebView2.FixedVersionRuntime.109.0.1518.78.x86.cab',
    assetId: 96017542,
    sha256: 'c507e0df03fe941f6669b74faf713545708653d568d1dce1e683cbe707382253',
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
  return process.env.WINLEGACY_ARCH === 'x86' ? 'x86' : 'x64';
}

/** x64 沿用历史缓存目录，x86 使用独立目录，避免两轮构建互相覆盖。 */
export function winlegacyPaths(arch) {
  const x64 = arch === 'x64';
  return {
    arch,
    triple: x64 ? 'x86_64-pc-windows-msvc' : 'i686-pc-windows-msvc',
    patchDir: path.join(CACHE, x64 ? 'pe-check' : path.join('winlegacy-x86', 'pe-check')),
    guiDir: path.join(CACHE, x64 ? 'win7-gui' : path.join('winlegacy-x86', 'gui')),
    cab: path.join(CACHE, `webview2-${arch}-109.cab`),
    wv2Unpack: path.join(CACHE, `webview2-${arch}-109-unpacked`),
  };
}

/** x86 下 ring 的 C 代码用 MSVC cl.exe 可能挂起，改用 VS 自带 x64 主机 clang。 */
export function clangEnvFor(arch) {
  if (arch !== 'x86') return {};
  const pf = process.env.ProgramFiles ?? 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)';
  const candidates = [];
  const vswhere = path.join(pf86, 'Microsoft Visual Studio', 'Installer', 'vswhere.exe');
  if (existsSync(vswhere)) {
    const r = spawnSync(vswhere, ['-latest', '-products', '*', '-property', 'installationPath'], {
      encoding: 'utf8', shell: false,
    });
    const dir = String(r.stdout ?? '').trim().split(/\r?\n/)[0];
    if (dir) candidates.push(path.join(dir, 'VC', 'Tools', 'Llvm', 'bin', 'clang.exe'));
  }
  for (const base of [pf, pf86]) {
    for (const year of ['2026', '2022', '2019']) {
      for (const ed of ['Community', 'Professional', 'Enterprise', 'BuildTools']) {
        candidates.push(path.join(base, 'Microsoft Visual Studio', year, ed,
          'VC', 'Tools', 'Llvm', 'bin', 'clang.exe'));
      }
    }
  }
  const clang = [process.env.CC_i686_pc_windows_msvc, ...candidates].find((v) => v && existsSync(v));
  if (!clang) return {};
  return {
    CC_i686_pc_windows_msvc: clang,
    'CC_i686-pc-windows-msvc': clang,
  };
}
