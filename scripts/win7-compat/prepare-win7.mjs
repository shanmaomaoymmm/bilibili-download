/**
 * 准备 Win7 兼容版构建依赖（可重复执行）：
 *   1. 复制 Rust CLI release 产物到 .deps-cache/pe-check 并做 PE 导入改写
 *   2. 调用 build-shim.bat 编译 bili_compat.dll 与 diag-launch.exe（同一 vcvars 环境）
 *   3. 下载并校验 Win7 最后一个可用的 WebView2 109 x64 固定运行时 CAB
 *
 * 前置：先执行 `pnpm run build:cli:win-x64` 产出 CLI。
 * 用法：pnpm run win7:deps
 *
 * 产物供 build-win7-gui.mjs / build-win7-test.mjs 使用。
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..', '..');
const CACHE = path.join(ROOT, '.deps-cache');
const PATCH_DIR = path.join(CACHE, 'pe-check');
const CLI_SRC = path.join(ROOT, 'target', 'x86_64-pc-windows-msvc', 'release', 'bili-dl.exe');
const CLI_DST = path.join(PATCH_DIR, 'bili-dl.exe');
const PATCH_PY = path.join(SCRIPT_DIR, 'patch_pe.py');
const SHIM_BAT = path.join(SCRIPT_DIR, 'build-shim.bat');
const CAB = path.join(CACHE, 'webview2-x64-109.cab');
const CAB_URL = 'https://github.com/westinyang/WebView2RuntimeArchive/releases/download/109.0.1518.78/Microsoft.WebView2.FixedVersionRuntime.109.0.1518.78.x64.cab';
const CAB_SHA256 = '7622281cf83de1a35e3a471f432f7a897d65f0a7d3975df08512b7b253dd45c7';

function log(m) { process.stdout.write(`[win7-deps] ${m}\n`); }
function run(cmd, args, opts = {}) {
  log(`执行: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd: opts.cwd ?? ROOT, stdio: 'inherit', shell: opts.shell ?? false });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`命令失败(${r.status}): ${cmd}`);
}
function requireFile(p, desc) {
  if (!existsSync(p)) throw new Error(`缺少${desc}: ${p}`);
  return p;
}
function sha256(p) { return createHash('sha256').update(readFileSync(p)).digest('hex'); }

function prepareCli() {
  requireFile(CLI_SRC, 'Rust CLI release 产物（先执行 pnpm run build:cli:win-x64）');
  mkdirSync(PATCH_DIR, { recursive: true });
  copyFileSync(CLI_SRC, CLI_DST);
  log(`已复制 CLI: ${path.relative(ROOT, CLI_DST)}`);
  run('python', [PATCH_PY, CLI_DST]);
}

function prepareNative() {
  requireFile(SHIM_BAT, 'shim 编译脚本');
  run('cmd.exe', ['/c', SHIM_BAT, PATCH_DIR, 'x64']);
  requireFile(path.join(PATCH_DIR, 'bili_compat.dll'), 'bili_compat.dll');
  requireFile(path.join(PATCH_DIR, 'diag-launch.exe'), 'diag-launch.exe');
}

function prepareWebview2() {
  if (existsSync(CAB)) {
    if (sha256(CAB) === CAB_SHA256) {
      log(`WebView2 109 CAB 已就绪（${(statSync(CAB).size / 1024 / 1024).toFixed(1)} MiB）`);
      return;
    }
    log('WebView2 109 CAB 校验失败，删除后重新下载');
    rmSync(CAB, { force: true });
  }
  mkdirSync(CACHE, { recursive: true });
  run('curl', ['-fL', '--retry', '5', '--retry-delay', '3', '-C', '-', CAB_URL, '-o', CAB]);
  const actual = sha256(CAB);
  if (actual !== CAB_SHA256) throw new Error(`WebView2 109 CAB SHA256 不匹配: ${actual}`);
  log('WebView2 109 CAB 下载并校验通过');
}

function main() {
  prepareCli();
  prepareNative();
  prepareWebview2();
  log('Win7 构建依赖准备完成，可继续执行 win7:gui 与 win7:pack');
}

try { main(); } catch (e) { log(`失败: ${e.message}`); process.exitCode = 1; }
