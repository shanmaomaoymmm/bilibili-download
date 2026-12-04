/**
 * 打包当前平台、当前架构的入口（pnpm package）。
 *
 * 只是平台分发：Windows 交给 scripts/package.mjs，
 * Linux / macOS 交给 scripts/package-unix.mjs；参数 --arch / --type 原样转发。
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2).filter((a) => a !== '--');

let script;
let prefix = [];
if (process.platform === 'win32') {
  script = 'scripts/package.mjs';
} else if (process.platform === 'linux') {
  script = 'scripts/package-unix.mjs';
  prefix = ['linux'];
} else if (process.platform === 'darwin') {
  process.stderr.write('[package] 当前仓库的 macOS 打包需要在 Linux/WSL 上交叉构建；请改用 pnpm package:macos。\n');
  process.exit(1);
} else {
  process.stderr.write(`[package] 不支持的平台: ${process.platform}\n`);
  process.exit(1);
}

const r = spawnSync(process.execPath, [path.join(ROOT, script), ...prefix, ...argv], {
  cwd: ROOT,
  stdio: 'inherit',
});
if (r.error) {
  process.stderr.write(`[package] 无法启动 ${script}: ${r.error.message}\n`);
  process.exit(1);
}
process.exit(r.status ?? 1);
