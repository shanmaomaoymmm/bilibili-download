/**
 * 从源码生成裁剪版 FFmpeg（Windows x64 / x86 / arm64）。
 * 依赖本机 MSYS2（C:\msys64），由 scripts/ffmpeg-build.sh 完成实际 configure/make。
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEPS_CACHE = path.join(ROOT, '.deps-cache');
const BUILD_SH = path.join(ROOT, 'scripts', 'ffmpeg-build.sh');
const BOOTSTRAP_SH = path.join(ROOT, 'scripts', 'msys2-bootstrap.sh');
let bootstrapDone = false;

const MSYS_CANDIDATES = [
  process.env.MSYS2_HOME,
  'C:\\msys64',
  'C:\\tools\\msys64',
  'C:\\Program Files\\msys64',
].filter(Boolean);

function msysBash() {
  for (const root of MSYS_CANDIDATES) {
    const exe = path.join(root, 'usr', 'bin', 'bash.exe');
    if (existsSync(exe)) return exe;
  }
  throw new Error(
    `未找到 MSYS2 bash.exe（已探测: ${MSYS_CANDIDATES.join(' | ')}）。`
    + '请先安装 MSYS2，或设置 MSYS2_HOME=C:\\msys64。',
  );
}

const ARCHS = ['x64', 'x86', 'arm64'];

function log(msg) {
  process.stdout.write(`[build-ffmpeg] ${msg}\n`);
}

function run(cmd, args, options = {}) {
  log(`执行: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, {
    cwd: options.cwd ?? ROOT,
    stdio: options.stdio ?? 'inherit',
    shell: options.shell ?? false,
    env: options.env ?? process.env,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`命令失败（退出码 ${r.status}）: ${cmd}`);
  return r;
}

/** Windows 路径 → MSYS2 路径：C:\foo\bar → /c/foo/bar */
function toMsysPath(input) {
  const p = path.resolve(input).split(path.sep).join('/');
  const m = /^([A-Za-z]):\/(.*)$/.exec(p);
  return m ? `/${m[1].toLowerCase()}/${m[2]}` : p;
}

function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

/** 生成指定架构的裁剪版 ffmpeg.exe，返回 { exe, license }。 */
export function buildTrimmedFFmpeg(arch, { quiet = false } = {}) {
  if (!ARCHS.includes(arch)) throw new Error(`未知架构: ${arch}`);
  if (process.platform !== 'win32') throw new Error('裁剪版 FFmpeg 必须在 Windows 本机构建');
  const MSYS_BASH = msysBash();

  const srcRoot = path.join(DEPS_CACHE, 'ffmpeg-src');
  const outRoot = path.join(DEPS_CACHE, 'ffmpeg-trimmed', arch);
  mkdirSync(srcRoot, { recursive: true });
  mkdirSync(outRoot, { recursive: true });

  const exe = path.join(outRoot, 'out', 'bin', 'ffmpeg.exe');
  const license = path.join(outRoot, 'out', 'bin', 'FFMPEG-LICENSE.txt');
  // 缓存判定交给 ffmpeg-build.sh：它按配置 hash 比较，脚本参数变化时会重新构建。
  // 不能只按 exe/license 是否存在跳过，否则修改 configure 参数后仍会复用旧产物。

  const wslMode = process.env.FFMPEG_USE_WSL === '1';
  if (wslMode) {
    throw new Error('用户已要求使用本机 MSYS2，不再支持 WSL 构建；请取消 FFMPEG_USE_WSL=1');
  }

  // x86/arm64 工具链都从 MINGW64 环境启动：
  // - x64: PATH 中的 x86_64-w64-mingw32-*
  // - x86: PATH 中的 i686-w64-mingw32-*
  // - arm64: x64 主机 clang + --sysroot=/clangarm64
  const msystem = arch === 'x86' ? 'MINGW32' : 'MINGW64';
  const env = { ...process.env, MSYSTEM: msystem };

  // 新电脑只装了 MSYS2 本体时，make/diffutils/mingw-w64 等包可能缺失；
  // 在 MSYS2 内按需安装，避免 FFmpeg configure 因 cmp 缺失误判 HAVE_CBRT。
  if (!bootstrapDone) {
    const bootstrap = toMsysPath(BOOTSTRAP_SH);
    run(MSYS_BASH, ['-lc', shellQuote(bootstrap)], { env: { ...process.env, MSYSTEM: 'MSYS' } });
    bootstrapDone = true;
  }

  const sh = toMsysPath(BUILD_SH);
  const src = toMsysPath(srcRoot);
  const out = toMsysPath(outRoot);
  const script = `${shellQuote(sh)} ${shellQuote(arch)} ${shellQuote(src)} ${shellQuote(out)}`;

  run(MSYS_BASH, ['-lc', script], {
    env,
    stdio: quiet ? 'pipe' : 'inherit',
  });

  if (!existsSync(exe)) throw new Error(`FFmpeg 构建完成但未找到 ${exe}`);
  if (!existsSync(license)) throw new Error(`FFmpeg 构建完成但未找到许可证 ${license}`);

  // ARM64 exe 无法在 x64 开发机运行，只做文件校验；x64/x86 额外跑一次 -version。
  if (arch !== 'arm64') {
    const r = spawnSync(exe, ['-version'], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`ffmpeg.exe -version 失败: ${r.stderr || r.stdout}`);
  }

  log(`[${arch}] 就绪: ${path.relative(ROOT, exe)}`);
  return { exe, license };
}

// 允许直接运行：node scripts/build-ffmpeg.mjs [arch...]
const invokedDirectly = process.argv[1]
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const targets = args.length ? args : ARCHS;
  for (const arch of targets) {
    buildTrimmedFFmpeg(arch);
  }
  log('全部完成。');
}
