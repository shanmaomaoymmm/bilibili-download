/**
 * 全平台无人值守打包入口（新机器只需先装 Rust / MSYS2 / WSL / Node+pnpm）。
 *
 * 用法（仓库根目录）：
 *   pnpm package:all                       # Windows + Linux + macOS + HarmonyOS
 *   pnpm package:all -- --skip-macos       # 跳过 macOS
 *   pnpm package:all -- --reset-wsl        # 删除并重建专用 WSL 后打包（会清除旧镜像）
 *   pnpm package:all -- --harmony-mode debug
 *
 * 各平台脚本本身也都可以单独调用；此入口只负责按依赖顺序串联和基础预检。
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IS_WIN = process.platform === 'win32';

const opts = {
  windows: true,
  linux: true,
  macos: true,
  harmony: true,
  withZip: true,
  resetWsl: false,
  wslDistro: process.env.BILI_WSL_DISTRO || 'bili-dl-builder',
  harmonyMode: 'release',
};

const argv = process.argv.slice(2).filter((a) => a !== '--');
for (const a of argv) {
  if (a === '--skip-windows') opts.windows = false;
  else if (a === '--skip-linux') opts.linux = false;
  else if (a === '--skip-macos') opts.macos = false;
  else if (a === '--skip-harmony') opts.harmony = false;
  else if (a === '--no-zip') opts.withZip = false;
  else if (a === '--reset-wsl') opts.resetWsl = true;
  else if (a.startsWith('--wsl-distro=')) opts.wslDistro = a.slice('--wsl-distro='.length);
  else if (a.startsWith('--harmony-mode=')) opts.harmonyMode = a.slice('--harmony-mode='.length);
  else if (a === '--help' || a === '-h') {
    process.stdout.write(
      '全平台打包入口\n\n'
      + '  pnpm package:all -- [选项]\n\n'
      + '选项：\n'
      + '  --skip-windows | --skip-linux | --skip-macos | --skip-harmony\n'
      + '  --no-zip                 macOS 只打 dmg，不额外打 portable.zip\n'
      + '  --reset-wsl              删除并重建专用 WSL（清除旧 Docker 镜像）\n'
      + '  --wsl-distro=<name>      指定 WSL 发行版，默认 bili-dl-builder\n'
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
    shell: options.shell ?? false,
    env: options.env ?? process.env,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`步骤失败（${cmd}，退出码 ${r.status}）`);
}

function wslAvailable() {
  return IS_WIN && spawnSync('wsl.exe', ['--list', '--quiet'], { encoding: 'utf8' }).status === 0;
}

function runLinuxViaWsl() {
  if (opts.resetWsl) {
    log(`删除并重建 WSL 发行版 ${opts.wslDistro}（旧镜像与容器将一并清除）`);
    run('wsl.exe', ['--shutdown']);
    const r = spawnSync('wsl.exe', ['--unregister', opts.wslDistro], { stdio: 'inherit' });
    if (r.status !== 0) log(`WSL 发行版 ${opts.wslDistro} 原本不存在或未卸载成功，继续尝试创建`);
  }
  run('powershell.exe', [
    '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
    path.join(ROOT, 'scripts', 'container', 'linux', 'build.ps1'),
  ]);
}

function runMacosViaWsl() {
  const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
    path.join(ROOT, 'scripts', 'container', 'macos', 'build.ps1'), '-Args'];
  if (opts.withZip) args.push('--with-zip');
  run('powershell.exe', args);
}

const steps = [];
if (opts.windows) {
  if (!IS_WIN) log('跳过 Windows 打包：当前不是 Windows');
  else steps.push(['Windows 全架构', () => {
    run('pnpm', ['install', '--frozen-lockfile']);
    run('pnpm', ['package']);
  }]);
}
if (opts.linux) {
  steps.push(['Linux 六架构', () => {
    if (wslAvailable()) runLinuxViaWsl();
    else if (!IS_WIN) run('bash', ['scripts/container/build.sh']);
    else throw new Error('未检测到 WSL；请先启用 WSL2 并安装 Debian/Ubuntu');
  }]);
}
if (opts.macos) {
  steps.push(['macOS 三架构', () => {
    if (wslAvailable()) runMacosViaWsl();
    else if (!IS_WIN) {
      const args = ['scripts/container/macos/build.sh'];
      if (opts.withZip) args.push('--with-zip');
      run('bash', args);
    } else throw new Error('未检测到 WSL；macOS 交叉打包需要在 Linux/WSL 中运行');
  }]);
}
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
log('全部平台打包完成。产物目录: releases/');
