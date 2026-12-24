/**
 * 全平台无人值守打包入口（新机器只需先装 Rust / MSYS2 / WSL / Node+pnpm）。
 *
 * 用法（仓库根目录）：
 *   pnpm package:all                       # Windows + compat 兼容版 + Linux + macOS + HarmonyOS
 *   pnpm package:all -- --skip-macos       # 跳过 macOS
 *   pnpm package:all -- --skip-compat      # 跳过 compat 兼容版（旧参数 --skip-win7 同义）
 *   pnpm package:all -- --reset-wsl        # 删除并重建专用 WSL 后打包（会清除旧镜像）
 *   pnpm package:all -- --harmony-mode debug
 *
 * 各平台脚本本身也都可以单独调用；此入口只负责按依赖顺序串联和基础预检。
 * compat 兼容版是 XP/Vista/Win7 共用的一套代码线（Supermium 社区内核 + 本机回环桥），
 * 与通用版使用独立的 CLI patch 与缓存目录，不依赖 WebView2 运行时。
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolveUnixPackageRoute } from './lib/package-route.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IS_WIN = process.platform === 'win32';

const opts = {
  windows: true,
  compat: true,
  linux: true,
  linuxExtensions: true,
  macos: true,
  harmony: true,
  withZip: true,
  resetWsl: false,
  wslDistro: process.env.BILI_WSL_DISTRO || 'bili-dl-builder',
  harmonyMode: 'release',
  mode: process.env.BILI_PACKAGE_MODE || 'auto',
  network: '',
};

const argv = process.argv.slice(2).filter((a) => a !== '--');
for (let i = 0; i < argv.length; i += 1) {
  const a = argv[i];
  if (a === '--skip-windows') opts.windows = false;
  else if (a === '--skip-compat' || a === '--skip-win7') opts.compat = false;
  else if (a === '--skip-linux') { opts.linux = false; opts.linuxExtensions = false; }
  else if (a === '--skip-linux-extensions') opts.linuxExtensions = false;
  else if (a === '--skip-macos') opts.macos = false;
  else if (a === '--skip-harmony') opts.harmony = false;
  else if (a === '--no-zip') opts.withZip = false;
  else if (a === '--reset-wsl') opts.resetWsl = true;
  else if (a.startsWith('--wsl-distro=')) opts.wslDistro = a.slice('--wsl-distro='.length);
  else if (a.startsWith('--harmony-mode=')) opts.harmonyMode = a.slice('--harmony-mode='.length);
  else if (a.startsWith('--mode=')) opts.mode = a.slice('--mode='.length);
  else if (a === '--network' || a.startsWith('--network=')) {
    const value = a === '--network' ? argv[++i] : a.slice('--network='.length);
    if (value !== 'host' && value !== 'none') {
      throw new Error(`--network 只能是 host 或 none，收到: ${value}`);
    }
    opts.network = value;
  }
  else if (a === '--help' || a === '-h') {
    process.stdout.write(
      '全平台打包入口\n\n'
      + '  pnpm package:all -- [选项]\n\n'
      + '选项：\n'
      + '  --skip-windows | --skip-compat | --skip-linux | --skip-macos | --skip-harmony\n'
      + '  --skip-linux-extensions     跳过 AppImage 与麒麟 deb（不重打 Linux 本体时）\n'
      + '  --skip-compat            跳过 compat 兼容版 x64/x86（旧名 --skip-win7 同义）\n'
      + '  --no-zip                 macOS 只打 dmg，不额外打 portable.zip\n'
      + '  --reset-wsl              删除并重建专用 WSL（清除旧 Docker 镜像）\n'
      + '  --wsl-distro=<name>      指定 WSL 发行版，默认 bili-dl-builder\n'
      + '  --mode=auto|wsl|direct   Linux/macOS 打包模式，默认自动识别\n'
      + '  --network=host|none     容器网络模式；缓存缺包时用 host 在线补齐，默认 Linux none / macOS host\n'
      + '  --harmony-mode=debug    鸿蒙构建模式，默认 release\n',
    );
    process.exit(0);
  } else {
    throw new Error(`未知参数: ${a}`);
  }
}

function log(msg) {
  process.stdout.write(`[package-all] ${msg}\n`);
}

function run(cmd, args, options = {}) {
  log(`执行: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, {
    cwd: options.cwd ?? ROOT,
    stdio: 'inherit',
    // Windows 上 pnpm/powershell 是 .cmd/.exe shim，必须用 shell 才能被 spawnSync 解析。
    shell: options.shell ?? (process.platform === 'win32'),
    env: options.env ?? process.env,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`步骤失败（${cmd}，退出码 ${r.status}）`);
}

function resetDedicatedWsl() {
  log(`删除并重建 WSL 发行版 ${opts.wslDistro}（旧镜像与容器将一并清除）`);
  run('wsl.exe', ['--shutdown']);
  const r = spawnSync('wsl.exe', ['--unregister', opts.wslDistro], { stdio: 'inherit' });
  if (r.status !== 0) log(`WSL 发行版 ${opts.wslDistro} 原本不存在或未卸载成功，继续尝试创建`);
}

/** Linux / macOS 统一走共享路由：Windows 自动 WSL，Linux 直接执行。 */
/** 从 tar.gz 派生 AppImage 与麒麟 deb；入口脚本自行决定是否转交 WSL。 */
function runLinuxExtensions() {
  const script = path.join(ROOT, 'scripts', 'linux-appimage.mjs');
  run('node', [script, '--arch', 'all']);
}

function runUnixPlatform(platform) {
  // 全量入口始终打全部架构和类型；--no-zip 只影响 macOS 的类型列表。
  const forwarded = [
    ...(platform === 'macos'
      ? ['--arch', 'all', '--type', opts.withZip ? 'all' : 'dmg']
      : ['--arch', 'all', '--type', 'all']),
    ...(opts.network ? ['--network', opts.network] : []),
  ];
  const route = resolveUnixPackageRoute(platform, {
    mode: opts.mode,
    forwarded,
  });
  if (opts.resetWsl && platform === 'linux' && route.mode === 'wsl') resetDedicatedWsl();
  const detail = route.note ? `，${route.note}` : '';
  log(`平台 ${route.platform}，模式 ${route.mode === 'wsl' ? 'WSL' : '直接'}${detail}`);
  run(route.command, route.args, { env: route.env });
}

const steps = [];
if (opts.windows) {
  if (!IS_WIN) log('跳过 Windows 打包：当前不是 Windows');
  else steps.push(['Windows 全架构', () => {
    run('pnpm', ['install', '--frozen-lockfile']);
    run('pnpm', ['package:windows', '--', '--arch', 'all', '--type', 'all']);
  }]);
}
if (opts.compat) {
  if (!IS_WIN) log('跳过 Windows compat 兼容版：仅 Windows 宿主机可构建');
  else steps.push(['Windows compat 兼容版 x64/x86', () => run('pnpm', ['package:compat'])]);
}
if (opts.linux) {
  steps.push(['Linux 六架构', () => runUnixPlatform('linux')]);
  if (opts.linuxExtensions) steps.push(['Linux AppImage / 麒麟 deb', () => runLinuxExtensions()]);
}
if (opts.macos) steps.push(['macOS 三架构', () => runUnixPlatform('macos')]);
if (opts.harmony) {
  steps.push(['HarmonyOS HAP', () => {
    run('pnpm', ['install', '--frozen-lockfile']);
    run('pnpm', ['package:harmony', '--', '--build-mode', opts.harmonyMode, '--install-target']);
  }]);
}

if (!existsSync(path.join(ROOT, 'package.json'))) throw new Error('未找到仓库根目录 package.json');
log(`待执行步骤: ${steps.map((s) => s[0]).join(' → ')}`);
for (const [name, fn] of steps) {
  log(`=== ${name} 开始 ===`);
  fn();
  log(`=== ${name} 完成 ===`);
}

// macOS 打包脚本会把 SHA256SUMS 重写成只含 6 个 macOS 产物；全平台入口在
// 所有步骤结束后统一汇总全部产物哈希，避免前面的 Windows / compat / Linux /
// 鸿蒙产物从校验清单里消失。用 Node 直接算，不依赖平台 sha256sum 工具。
function writeFullChecksums() {
  const releases = path.join(ROOT, 'releases');
  const files = readdirSync(releases)
    .filter((f) => f.startsWith('bili-dl_'))
    .sort();
  const lines = files.map((f) => {
    const hash = createHash('sha256').update(readFileSync(path.join(releases, f))).digest('hex');
    return `${hash} *${f}`;
  });
  writeFileSync(path.join(releases, 'SHA256SUMS'), `${lines.join('\n')}\n`);
  log(`已汇总全量校验清单：${lines.length} 个产物`);
}
writeFullChecksums();
log('全部平台打包完成。产物目录: releases/');
