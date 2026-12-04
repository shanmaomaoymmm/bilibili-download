/**
 * Linux / macOS 单平台打包入口：自动识别「直接打包」与「WSL 打包」。
 *
 * 用法（仓库根目录）：
 *   pnpm package:linux                              # Windows 自动走 WSL，Linux 直接执行
 *   pnpm package:macos                              # 同上，默认当前架构 + dmg
 *   pnpm package:linux -- --arch arm64 --type tgz   # 指定架构/包类型
 *   pnpm package:macos -- --arch all --type all     # 全部架构 + dmg/zip
 *   pnpm package:linux -- --mode=wsl --dry-run      # 只打印识别结果，不执行
 */
import { spawnSync } from 'node:child_process';
import { ROOT, resolveUnixPackageRoute } from './lib/package-route.mjs';

function log(msg) {
  process.stdout.write(`[package-unix] ${msg}\n`);
}

function showHelp() {
  process.stdout.write(
    'Linux / macOS 打包入口（自动识别 WSL / 直接打包）\n\n'
    + '  pnpm package:linux -- [选项] [底层脚本参数]\n'
    + '  pnpm package:macos -- [选项] [底层脚本参数]\n\n'
    + '选项：\n'
    + '  --arch NAME|all          架构，默认当前架构；all 为全部架构\n'
    + '  --type NAME|all          包类型，默认当前系统优先类型；all 为全部类型\n'
    + '  --mode=auto|wsl|direct   默认 auto：Windows 走 WSL，Linux 直接执行\n'
    + '  --with-zip / --no-zip    macOS 兼容写法：等价于 --type all / --type dmg\n'
    + '  --dry-run                只打印识别到的命令，不执行\n'
    + '  --help                   显示本帮助\n\n'
    + '示例：\n'
    + '  pnpm package:linux -- --arch arm64 --type tgz\n'
    + '  pnpm package:macos -- --arch all --type all\n',
  );
}

const argv = process.argv.slice(2).filter((a) => a !== '--');
const platform = argv.shift();
if (!platform || platform === '--help' || platform === '-h') {
  showHelp();
  process.exit(platform ? 0 : 1);
}

let mode;
let dryRun = false;
let zipHint = '';
const forwarded = [];
for (let i = 0; i < argv.length; i += 1) {
  const arg = argv[i];
  if (arg === '--mode' || arg === '-m') {
    mode = argv[++i];
    if (!mode) throw new Error('--mode 需要一个值（auto / wsl / direct）');
  } else if (arg.startsWith('--mode=')) {
    mode = arg.slice('--mode='.length);
  } else if (arg === '--with-zip') {
    zipHint = 'all';
  } else if (arg === '--no-zip') {
    zipHint = 'dmg';
  } else if (arg === '--dry-run') {
    dryRun = true;
  } else if (arg === '--help' || arg === '-h') {
    showHelp();
    process.exit(0);
  } else {
    forwarded.push(arg);
  }
}

const hasType = forwarded.some((a) => a === '--type' || a.startsWith('--type='));
if (zipHint && !hasType) forwarded.push('--type', zipHint);

let route;
try {
  route = resolveUnixPackageRoute(platform, { mode, forwarded });
} catch (err) {
  process.stderr.write(`[package-unix] ${err.message}\n`);
  process.exit(1);
}

const detail = route.note ? `，${route.note}` : '';
log(`平台 ${route.platform}，模式 ${route.mode === 'wsl' ? 'WSL' : '直接'}${detail}`);
log(`执行: ${route.command} ${route.args.join(' ')}`);

if (dryRun) process.exit(0);

const r = spawnSync(route.command, route.args, {
  cwd: ROOT,
  stdio: 'inherit',
  env: route.env,
  shell: false,
});
if (r.error) {
  process.stderr.write(`[package-unix] 无法启动 ${route.command}: ${r.error.message}\n`);
  process.exit(1);
}
process.exit(r.status ?? 1);
