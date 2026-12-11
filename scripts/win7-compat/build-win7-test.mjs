/**
 * 组装 Windows 兼容版（winlegacy）绿色包，基于同架构通用绿色版替换运行时与 exe。
 *
 * 输入：
 *   releases/bili-dl_<version>_win_<arch>_portable.zip   现有同架构绿色版（web/ FFmpeg / 文档 / 许可证）
 *   <缓存>/pe-check/bili-dl.exe                           patch 后的 CLI
 *   <缓存>/gui/bili-desktop.exe                           winlegacy 专用原生装饰 GUI
 *   <缓存>/pe-check/bili_compat.dll                       编译出的 shim DLL
 *   <缓存>/pe-check/diag-launch.exe                       诊断启动器
 *   .deps-cache/webview2-<arch>-109.cab                   WebView2 109 固定运行时 CAB
 * 输出：
 *   releases/bili-dl_<version>_winlegacy_<arch>_portable.zip
 *
 * 用法：node scripts/win7-compat/build-win7-test.mjs --arch=x64|x86
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { ROOT, CACHE, RELEASES, WV2_109, resolveArch, winlegacyPaths } from './config.mjs';

const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;
const ARCH = resolveArch();
const P = winlegacyPaths(ARCH);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
// 每轮用独立时间戳目录：避免批量删除临时目录触发安全策略，也便于失败后排查。
const STAGE = path.join(CACHE, `winlegacy-${ARCH}-stage-${Date.now()}`);
const ZIP_IN = path.join(RELEASES, `bili-dl_${VERSION}_win_${ARCH}_portable.zip`);
const ZIP_OUT = path.join(RELEASES, `bili-dl_${VERSION}_winlegacy_${ARCH}_portable.zip`);
const SEVENZIP = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', '7-Zip', '7z.exe');
const EXPAND = path.join(process.env.WINDIR ?? 'C:\\Windows', 'System32', 'expand.exe');
const CAB_SHA256 = WV2_109[ARCH].sha256;

function log(msg) { process.stdout.write(`[winlegacy-pack:${ARCH}] ${msg}\n`); }
function run(cmd, args, opts = {}) {
  log(`执行: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd: opts.cwd ?? ROOT, stdio: 'inherit', shell: false });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`命令失败(${r.status}): ${cmd}`);
}
function requireFile(p, desc) {
  if (!existsSync(p)) throw new Error(`缺少${desc}: ${p}`);
  return p;
}
function sha256(p) { return createHash('sha256').update(readFileSync(p)).digest('hex'); }
function findWebview2Exe(root) {
  if (!existsSync(root)) return null;
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const p = path.join(root, entry.name);
    if (entry.isFile() && entry.name.toLowerCase() === 'msedgewebview2.exe') return p;
    if (entry.isDirectory()) {
      const found = findWebview2Exe(p);
      if (found) return found;
    }
  }
  return null;
}

function main() {
  requireFile(ZIP_IN, `${ARCH} 通用绿色版`);
  requireFile(path.join(P.patchDir, 'bili-dl.exe'), '改写后的 CLI');
  requireFile(path.join(P.guiDir, 'bili-desktop.exe'), 'winlegacy 原生装饰 GUI（先运行 win7:gui）');
  requireFile(path.join(P.patchDir, 'bili_compat.dll'), 'shim DLL');
  requireFile(path.join(P.patchDir, 'diag-launch.exe'), '诊断启动器');
  requireFile(P.cab, 'WebView2 109 CAB');
  if (CAB_SHA256 && sha256(P.cab) !== CAB_SHA256) {
    throw new Error(`WebView2 109 ${ARCH} CAB SHA256 不匹配`);
  }

  // 1. 解包通用绿色版到独立临时目录；排除 webview2/ 避免复制旧运行时。
  mkdirSync(STAGE, { recursive: true });
  log(`解包 ${ARCH} 通用绿色版（排除 webview2）…`);
  run(SEVENZIP, ['x', '-y', ZIP_IN, `-o${STAGE}`, '-x!webview2/*']);

  // 2. 替换成 patch 后的 exe + shim DLL
  log('替换 patch 后的 exe 与 shim DLL…');
  copyFileSync(path.join(P.patchDir, 'bili-dl.exe'), path.join(STAGE, 'bili-dl.exe'));
  copyFileSync(path.join(P.guiDir, 'bili-desktop.exe'), path.join(STAGE, 'bili-desktop.exe'));
  copyFileSync(path.join(P.patchDir, 'bili_compat.dll'), path.join(STAGE, 'bili_compat.dll'));
  copyFileSync(path.join(P.patchDir, 'diag-launch.exe'), path.join(STAGE, 'diag-launch.exe'));
  copyFileSync(path.join(SCRIPT_DIR, 'DIAG-GUI.bat'), path.join(STAGE, 'DIAG-GUI.bat'));

  // 3. 解压 WebView2 109 CAB 并替换 webview2/
  if (!findWebview2Exe(P.wv2Unpack)) {
    mkdirSync(P.wv2Unpack, { recursive: true });
    log('解压 WebView2 109 CAB…');
    run(EXPAND, ['-F:*', P.cab, P.wv2Unpack]);
  }
  const wv2exe = findWebview2Exe(P.wv2Unpack);
  if (!wv2exe) throw new Error('WebView2 109 CAB 解压后未找到 msedgewebview2.exe');
  copyDir(path.dirname(wv2exe), path.join(STAGE, 'webview2'));

  // 4. 写兼容版说明
  const notes = [
    `Windows 兼容版（winlegacy）${ARCH} 绿色版`,
    '========================================',
    '',
    `版本: ${VERSION}  架构: ${ARCH}  构建时间: ${new Date().toISOString()}`,
    '',
    '本包与通用版的区别：',
    '  0) bili-desktop.exe 使用兼容版专用构建：窗口装饰交给系统原生绘制，',
    '     关闭透明/阴影/无重定向位图，标题栏与拖拽行为在老系统上更稳定。',
    '  1) bili-dl.exe / bili-desktop.exe 的 PE 导入表经过改写：',
    '     - bcryptprimitives.dll!ProcessPrng      -> bili_compat.dll',
    '     - api-ms-win-core-synch-l1-2-0.dll 三个同步函数 -> bili_compat.dll',
    '     - api-ms-win-core-winrt-error-l1-1-0.dll!RoOriginateErrorW -> bili_compat.dll (stub)',
    '     - combase.dll (CoTaskMemAlloc/CoTaskMemFree/CoCreateFreeThreadedMarshaler) -> ole32.dll',
    '     - KERNEL32!GetSystemTimePreciseAsFileTime -> GetSystemTimeAsFileTime (精度降级)',
    '  2) 附带 bili_compat.dll（兼容层，需与 exe 同目录，勿删除）',
    '  3) WebView2 固定运行时为 109.0.1518.78（最后一个支持 Win7 的版本）',
    '',
    '使用说明：',
    '  1) 解压到任意目录（路径不要含中文，避免老系统编码问题）',
    '  2) 先测 CLI：打开 cmd，cd 到解压目录，运行  bili-dl.exe --version',
    '  3) 再测 GUI：双击 bili-desktop.exe，观察是否能启动到主界面',
    '     任务管理器里确认 msedgewebview2.exe 版本为 109.x',
    '  4) 若 GUI 双击无反应/闪退：运行 DIAG-GUI.bat 查看退出码与系统信息',
    '',
    '已知限制：',
    '  - 仅建议在 Windows 7 SP1 / 未安装常青版 WebView2 的老系统上使用',
    '  - Win7 需已安装 UCRT(KB2999226)，否则 MSVC 运行库导入会失败',
    '  - WebView2 109 已停止安全更新，不建议在联网环境长期作为浏览器内核使用',
  ].join('\r\n');
  writeFileSync(path.join(STAGE, 'README-WINLEGACY.txt'), notes, 'utf8');

  // 5. 重新压缩
  if (existsSync(ZIP_OUT)) rmSync(ZIP_OUT, { force: true });
  log('压缩兼容版绿色包…');
  run(SEVENZIP, ['a', '-tzip', '-mx=5', ZIP_OUT, '.'], { cwd: STAGE });

  const size = statSync(ZIP_OUT).size;
  log(`完成: ${path.relative(ROOT, ZIP_OUT)} (${(size / 1024 / 1024).toFixed(2)} MB)`);
}

function copyDir(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else copyFileSync(s, d);
  }
}

try { main(); } catch (err) { log(`失败: ${err.message}`); process.exitCode = 1; }
