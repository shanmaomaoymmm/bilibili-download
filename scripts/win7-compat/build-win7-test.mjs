/**
 * 组装 Win7 x64 测试绿色版（不重新编译 Rust，基于已有 x64 绿色版）。
 *
 * 输入：
 *   releases/bili-dl_<version>_win_x64_portable.zip   现有绿色版（提供 web/ FFmpeg / 文档 / 许可证）
 *   .deps-cache/pe-check/bili-dl.exe                   patch_pe.py 改写后的 CLI
 *   .deps-cache/win7-gui/bili-desktop.exe              Win7 专用不透明 GUI（build-win7-gui.mjs 产出，已 patch）
 *   .deps-cache/pe-check/bili_compat.dll              build 出的 shim DLL
 *   .deps-cache/pe-check/diag-launch.exe              诊断启动器（捕获 GUI 退出码）
 *   scripts/win7-compat/DIAG-GUI.bat                  诊断批处理
 *   .deps-cache/webview2-x64-109.cab                  WebView2 109 x64 CAB
 * 输出：
 *   releases/bili-dl_<version>_win7_x64_test_portable.zip
 *
 * 用法：node scripts/win7-compat/build-win7-test.mjs
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..', '..');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;

const RELEASES = path.join(ROOT, 'releases');
const CACHE = path.join(ROOT, '.deps-cache');
const PATCH_DIR = path.join(CACHE, 'pe-check');
const WIN7_GUI_EXE = path.join(CACHE, 'win7-gui', 'bili-desktop.exe');
// 每轮用独立时间戳目录：避免批量删除临时目录触发安全策略，也便于失败后排查。
const STAGE = path.join(CACHE, `win7-test-stage-${Date.now()}`);
const ZIP_IN = path.join(RELEASES, `bili-dl_${VERSION}_win_x64_portable.zip`);
const ZIP_OUT = path.join(RELEASES, `bili-dl_${VERSION}_win7_x64_test_portable.zip`);
const CAB = path.join(CACHE, 'webview2-x64-109.cab');
const WV2_UNPACK = path.join(CACHE, 'webview2-x64-109-unpacked');
const SEVENZIP = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', '7-Zip', '7z.exe');
const EXPAND = path.join(process.env.WINDIR ?? 'C:\\Windows', 'System32', 'expand.exe');

function log(msg) { process.stdout.write(`[win7-test] ${msg}\n`); }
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
  requireFile(ZIP_IN, '现有 x64 绿色版');
  requireFile(path.join(PATCH_DIR, 'bili-dl.exe'), '改写后的 CLI');
  requireFile(WIN7_GUI_EXE, 'Win7 不透明 GUI（先运行 build-win7-gui.mjs）');
  requireFile(path.join(PATCH_DIR, 'bili_compat.dll'), 'shim DLL');
  requireFile(path.join(PATCH_DIR, 'diag-launch.exe'), '诊断启动器');
  requireFile(CAB, 'WebView2 109 CAB');

  // 1. 解包现有绿色版到独立临时目录；排除 webview2/，避免先解旧版再删除（批量删除会触发安全策略）
  mkdirSync(STAGE, { recursive: true });
  log('解包现有绿色版（排除 webview2）…');
  run(SEVENZIP, ['x', '-y', ZIP_IN, `-o${STAGE}`, '-x!webview2/*']);

  // 2. 替换成 patch 后的 exe + shim DLL
  log('替换 patch 后的 exe 与 shim DLL…');
  copyFileSync(path.join(PATCH_DIR, 'bili-dl.exe'), path.join(STAGE, 'bili-dl.exe'));
  copyFileSync(WIN7_GUI_EXE, path.join(STAGE, 'bili-desktop.exe'));
  copyFileSync(path.join(PATCH_DIR, 'bili_compat.dll'), path.join(STAGE, 'bili_compat.dll'));
  copyFileSync(path.join(PATCH_DIR, 'diag-launch.exe'), path.join(STAGE, 'diag-launch.exe'));
  copyFileSync(path.join(SCRIPT_DIR, 'DIAG-GUI.bat'), path.join(STAGE, 'DIAG-GUI.bat'));

  // 3. 解压 WebView2 109 CAB 并替换 webview2/
  if (!findWebview2Exe(WV2_UNPACK)) {
    mkdirSync(WV2_UNPACK, { recursive: true });
    log('解压 WebView2 109 CAB…');
    run(EXPAND, ['-F:*', CAB, WV2_UNPACK]);
  }
  const wv2exe = findWebview2Exe(WV2_UNPACK);
  if (!wv2exe) throw new Error('WebView2 109 CAB 解压后未找到 msedgewebview2.exe');
  const wv2src = path.dirname(wv2exe);
  const wv2dest = path.join(STAGE, 'webview2');
  log(`复制 WebView2 109: ${path.relative(CACHE, wv2src)}`);
  copyDir(wv2src, wv2dest);

  // 4. 写 Win7 测试说明
  const notes = [
    'Win7 x64 测试包（技术验证用，非发布版）',
    '========================================',
    '',
    `版本: ${VERSION}  架构: x64  构建时间: ${new Date().toISOString()}`,
    '',
    '本包与官方绿色版的区别：',
    '  0) bili-desktop.exe 使用 Win7 专用不透明构建：',
    '     官方版 transparent=true/noRedirectionBitmap=true 在 Win7 上会导致',
    '     tao 创建窗口失败（failed to create window）；本包已关闭透明/阴影/',
    '     无重定向位图，窗口为纯不透明，功能不受影响。',
    '  1) bili-dl.exe / bili-desktop.exe 的 PE 导入表经过改写：',
    '     - bcryptprimitives.dll!ProcessPrng      -> bili_compat.dll',
    '     - api-ms-win-core-synch-l1-2-0.dll 三个同步函数 -> bili_compat.dll',
    '     - api-ms-win-core-winrt-error-l1-1-0.dll!RoOriginateErrorW -> bili_compat.dll (stub)',
    '     - combase.dll (CoTaskMemAlloc/CoTaskMemFree/CoCreateFreeThreadedMarshaler) -> ole32.dll',
    '     - KERNEL32!GetSystemTimePreciseAsFileTime -> GetSystemTimeAsFileTime (精度降级)',
    '  2) 附带 bili_compat.dll（Win7 兼容层，需与 exe 同目录，勿删除）',
    '  3) WebView2 固定运行时从 158 换成 109.0.1518.78（最后一个支持 Win7 的版本）',
    '',
    '测试步骤：',
    '  1) 解压到任意目录（路径不要含中文，避免 Win7 编码问题）',
    '  2) 先测 CLI：打开 cmd，cd 到解压目录，运行  bili-dl.exe --version',
    '     若输出 bili-dl 0.1.0，说明 PE 导入层改写成功（这是最关键的验证点）',
    '  3) 再测 GUI：双击 bili-desktop.exe，观察是否能启动到主界面',
    '     任务管理器里确认 msedgewebview2.exe 版本为 109.x',
    '  4) 若 GUI 双击无反应/闪退：运行 DIAG-GUI.bat，它会显示子进程退出码',
    '     并把系统信息与事件日志打印出来，请把完整输出截图反馈',
    '',
    '已知风险（验证重点）：',
    '  - Tauri 2.12 / wry 0.57 可能使用了 WebView2 109 之后才有的 COM 接口，GUI 仍可能失败',
    '  - GUI 的窗口材质(Mica/Acrylic)在 Win7 上不可用，代码已做失败兜底',
    '  - 数据-tauri-drag-region 在 109 上可能仅支持鼠标拖拽',
    '  - Win7 必须是 SP1 且已安装 UCRT(KB2999226)，否则 MSVC 运行库相关导入会失败',
    '  - WebView2 109 已停止安全更新，仅可用于本地验证',
    '',
    '若 CLI 报「无法定位程序输入点」：请把完整弹窗文字截图反馈，',
    '说明 Windows 7 的 kernel32.dll / bcryptprimitives.dll 还有未覆盖的 Win8+ 导入。',
  ].join('\r\n');
  writeFileSync(path.join(STAGE, 'README-WIN7-TEST.txt'), notes, 'utf8');

  // 5. 重新压缩
  if (existsSync(ZIP_OUT)) rmSync(ZIP_OUT, { force: true });
  log('压缩测试包…');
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
