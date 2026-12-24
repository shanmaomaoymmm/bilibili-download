/**
 * 统一 Windows compat 兼容版打包（XP / Vista / Win7 共用一套代码线）。
 *
 * 输出：
 *   releases/bili-dl_<version>_wincompat_<arch>_portable.zip
 *   releases/bili-dl_<version>_wincompat_<arch>_setup.exe（NSIS 安装版）
 *   releases/bili-dl_<version>_wincompat_<arch>_setup.msi（WiX MSI 安装版）
 *
 * 组成：
 *   - bili-dl.exe        Rust CLI，已按 Win7 规则 patch；x86 额外按 XP 规则 patch
 *   - bx.dll             x86 专用无 CRT 兼容层（转发系统 API + 实现 XP 缺失 API）
 *   - bili_compat.dll    x64 Win7 兼容层
 *   - bili-desktop.exe   无 CRT 启动器：拉起本机服务 + Supermium --app
 *   - web/               与桌面版同一份 Vue dist，注入 compat-bridge.js
 *   - Supermium/         Supermium 150 社区 Chromium 内核（系统窗口管理器管窗口）
 *
 * 用法：
 *   node scripts/compat/build-compat.mjs --arch=x86|x64
 *   node scripts/compat/build-compat.mjs --arch=x86 --installers-from-portable
 *     （跳过重建，直接从已有绿色版打安装版）
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

import { ROOT, CACHE, RELEASES, SUPERMIUM, compatPaths, resolveArch } from './config.mjs';
import { clangEnvFor } from '../win7-compat/config.mjs';
import { buildMsiInstaller, buildNsisInstaller } from '../windows-installer.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const WIN7_DIR = path.join(ROOT, 'scripts', 'win7-compat');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;
const ARCH = resolveArch();
const P = compatPaths(ARCH);
const STAGE = path.join(P.stageRoot, `stage-${Date.now()}`);
const ZIP_OUT = path.join(RELEASES, `bili-dl_${VERSION}_wincompat_${ARCH}_portable.zip`);
const EXE_OUT = path.join(RELEASES, `bili-dl_${VERSION}_wincompat_${ARCH}_setup.exe`);
const MSI_OUT = path.join(RELEASES, `bili-dl_${VERSION}_wincompat_${ARCH}_setup.msi`);
const SEVENZIP = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', '7-Zip', '7z.exe');
const PW7_PATCH = path.join(WIN7_DIR, 'patch_pe.py');
const XP_PATCH = path.join(SCRIPT_DIR, 'patch_pe_xp.py');
const CLOSE_HELPER = path.join(P.dir, 'compat-close.exe');

function log(msg) { process.stdout.write(`[compat:${ARCH}] ${msg}\n`); }

/** Windows 上杀毒/搜索索引会瞬时锁定刚编译出的 exe，复制失败时重试而非让整条打包链中断。 */
function copyFileSafe(src, dest, { retries = 8, delayMs = 1500 } = {}) {
  for (let i = 0; i < retries; i += 1) {
    try {
      copyFileSync(src, dest);
      return;
    } catch (err) {
      const busy = err && (err.code === 'EBUSY' || err.code === 'EPERM' || err.code === 'EACCES');
      if (!busy || i === retries - 1) throw err;
      log(`复制被占用（${path.basename(src)}），${delayMs}ms 后重试 ${i + 1}/${retries - 1}…`);
      const until = Date.now() + delayMs;
      while (Date.now() < until) { /* 同步忙等，避免引入异步依赖 */ }
    }
  }
}

/** 让出一个已存在的目标文件：优先删除，受保护目录删除失败时改名让位。 */
function clearTarget(target) {
  if (!existsSync(target)) return;
  try {
    rmSync(target, { force: true });
  } catch {
    try { renameSync(target, `${target}.old-${Date.now()}`); }
    catch { /* 让 7-Zip / 安装器自行覆盖 */ }
  }
}

function run(cmd, args, opts = {}) {
  log(`执行: ${cmd} ${args.map((a) => (a.includes(' ') ? JSON.stringify(a) : a)).join(' ')}`);
  const r = spawnSync(cmd, args, {
    cwd: opts.cwd ?? ROOT,
    stdio: 'inherit',
    shell: opts.shell ?? false,
    env: opts.env ?? process.env,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`命令失败(${r.status}): ${cmd}`);
}

function requireFile(file, desc) {
  if (!existsSync(file)) throw new Error(`缺少${desc}: ${file}`);
  return file;
}

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

/** 显式构造 MSVC 环境，避免调用 vcvars*.bat（其内部 reg.exe 可能被安全策略拦截）。 */
function msvcEnv(arch) {
  const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const pf64 = process.env.ProgramFiles || 'C:\\Program Files';
  const roots = [pf64, pf86].map((base) => path.join(base, 'Microsoft Visual Studio'));
  let msvcRoot = '';
  for (const root of roots) {
    if (!existsSync(root)) continue;
    for (const year of ['2026', '2022', '2019']) {
      for (const ed of ['Community', 'Professional', 'Enterprise', 'BuildTools']) {
        const candidate = path.join(root, year, ed, 'VC', 'Tools', 'MSVC');
        if (existsSync(candidate)) { msvcRoot = candidate; break; }
      }
      if (msvcRoot) break;
    }
    if (msvcRoot) break;
  }
  if (!msvcRoot) throw new Error('未找到 Visual Studio MSVC 工具链');
  const ver = readdirSync(msvcRoot).filter((d) => /^\d+\./.test(d)).sort().pop();
  const msvc = path.join(msvcRoot, ver);

  const sdkRoot = path.join(pf86, 'Windows Kits', '10');
  const includeRoot = path.join(sdkRoot, 'Include');
  const sdkVer = readdirSync(includeRoot).filter((d) => /^\d+\./.test(d)).sort().pop();
  const sdkInclude = path.join(includeRoot, sdkVer);
  const sdkLib = path.join(sdkRoot, 'Lib', sdkVer);
  const targetLib = arch === 'x64' ? 'x64' : 'x86';
  const host = arch === 'x64' ? 'x64' : 'x86';
  const cl = path.join(msvc, 'bin', `Host${host}`, targetLib, 'cl.exe');
  if (!existsSync(cl)) throw new Error(`未找到 cl.exe: ${cl}`);

  const include = [
    path.join(msvc, 'include'),
    path.join(sdkInclude, 'um'),
    path.join(sdkInclude, 'shared'),
    path.join(sdkInclude, 'ucrt'),
    path.join(sdkInclude, 'winrt'),
    path.join(sdkInclude, 'cppwinrt'),
  ].join(';');
  const lib = [
    path.join(msvc, 'lib', targetLib),
    path.join(sdkLib, 'um', targetLib),
    path.join(sdkLib, 'ucrt', targetLib),
  ].join(';');
  return {
    cl,
    env: { ...process.env, INCLUDE: include, LIB: lib, LIBPATH: lib },
  };
}

function prepareCli() {
  const src = path.join(ROOT, 'target', P.triple, 'release', 'bili-dl.exe');
  log('编译 Rust CLI（crt-static）…');
  const env = {
    ...process.env,
    ...clangEnvFor(ARCH),
    RUSTFLAGS: `${process.env.RUSTFLAGS ?? ''} -C target-feature=+crt-static`.trim(),
  };
  run('cargo', ['build', '-p', 'bili-cli', '--release', '--target', P.triple], { env });

  mkdirSync(P.dir, { recursive: true });
  requireFile(src, 'Rust CLI 产物');
  copyFileSafe(src, P.cli);
  log('执行 Win7 PE 导入表改写…');
  run('python', [PW7_PATCH, P.cli]);
  if (ARCH === 'x86') {
    log('执行 XP PE 导入表改写（bx.dll + 子系统 5.1）…');
    run('python', [XP_PATCH, P.cli]);
  }
}

function compileShims() {
  const { cl, env } = msvcEnv(ARCH);
  if (ARCH === 'x86') {
    log('编译无 CRT 的 xp shim: bx.dll…');
    run(cl, [
      '/nologo', '/LD', '/O1', '/GS-', '/source-charset:utf-8', '/D_WIN32_WINNT=0x0501',
      path.join(SCRIPT_DIR, 'bili_xp.c'),
      '/link', '/DEF:' + path.join(SCRIPT_DIR, 'bx.def'), '/NODEFAULTLIB', '/ENTRY:DllMain',
      'kernel32.lib', 'ntdll.lib', 'shell32.lib', 'ole32.lib', `/OUT:${P.bx}`,
    ], { cwd: P.dir, env });
    requireFile(P.bx, 'bx.dll');
  } else {
    log('编译 Win7 shim: bili_compat.dll…');
    run(cl, [
      '/nologo', '/LD', '/O2', '/MT', '/D_WIN32_WINNT=0x0600',
      path.join(WIN7_DIR, 'bili_compat.c'),
      '/link', '/DEF:' + path.join(WIN7_DIR, 'bili_compat.def'), `/OUT:${P.win7Shim}`,
    ], { cwd: P.dir, env });
    requireFile(P.win7Shim, 'bili_compat.dll');
  }

  log('编译无 CRT 启动器: bili-desktop.exe…');
  run(cl, [
    '/nologo', '/O1', '/Oi-', '/GS-', '/source-charset:utf-8', '/D_WIN32_WINNT=0x0501',
    path.join(SCRIPT_DIR, 'launcher.c'),
    '/link', '/NODEFAULTLIB', '/ENTRY:compat_main', '/SUBSYSTEM:WINDOWS',
    'kernel32.lib', 'user32.lib', `/OUT:${P.launcher}`,
  ], { cwd: P.dir, env });
  requireFile(P.launcher, 'bili-desktop.exe');
  // MSVC 链接器默认写 6.0；XP 加载器会拒载。只降版本，不改导入表。
  run('python', [XP_PATCH, '--version-only', P.launcher]);

  log('编译 MSI 安装期进程关闭助手: compat-close.exe…');
  run(cl, [
    '/nologo', '/O1', '/GS-', '/source-charset:utf-8', '/D_WIN32_WINNT=0x0501',
    path.join(SCRIPT_DIR, 'compat-close.c'),
    '/link', '/NODEFAULTLIB', '/ENTRY:compat_close_main', '/SUBSYSTEM:WINDOWS',
    'kernel32.lib', 'user32.lib', 'psapi.lib', `/OUT:${CLOSE_HELPER}`,
  ], { cwd: P.dir, env });
  requireFile(CLOSE_HELPER, 'compat-close.exe');
  run('python', [XP_PATCH, '--version-only', CLOSE_HELPER]);
}

function ensureSupermium() {
  const meta = SUPERMIUM[ARCH];
  const zip = P.supermiumZip;
  if (existsSync(zip) && (!meta.sha256 || sha256(zip) === meta.sha256)) {
    log(`Supermium ${ARCH} 已就绪（${(statSync(zip).size / 1024 / 1024).toFixed(1)} MiB）`);
    return;
  }
  if (!existsSync(zip) && existsSync(meta.legacy) && (!meta.sha256 || sha256(meta.legacy) === meta.sha256)) {
    log(`复用已缓存的 Supermium ${ARCH} 包…`);
    mkdirSync(CACHE, { recursive: true });
    copyFileSync(meta.legacy, zip);
    return;
  }
  clearTarget(zip);
  mkdirSync(CACHE, { recursive: true });
  log(`下载 Supermium ${ARCH}…`);
  run('curl', ['-fL', '--retry', '3', '--retry-delay', '3', '--max-time', '3000',
    '--ssl-no-revoke', meta.url, '-o', zip]);
  if (meta.sha256 && sha256(zip) !== meta.sha256) {
    throw new Error(`Supermium ${ARCH} SHA256 不匹配: ${sha256(zip)}`);
  }
}

function prepareWeb() {
  log('构建桌面前端 dist…');
  run('pnpm', ['--filter', '@bili/desktop', 'build'], { shell: true });
  const src = path.join(ROOT, 'apps', 'desktop', 'dist');
  requireFile(path.join(src, 'index.html'), '桌面前端 dist');

  mkdirSync(P.web, { recursive: true });
  copyDir(src, P.web);
  copyFileSync(path.join(SCRIPT_DIR, 'compat-bridge.js'), path.join(P.web, 'compat-bridge.js'));

  const index = path.join(P.web, 'index.html');
  let html = readFileSync(index, 'utf8');
  if (html.indexOf('data-bili-compat-bridge') < 0) {
    const injected = '<script data-bili-compat-bridge src="/compat-bridge.js"></script>\n    <script type="module"';
    if (html.indexOf('<script type="module"') < 0) {
      throw new Error('dist/index.html 未找到 <script type="module">，无法注入 compat 桥');
    }
    html = html.replace('<script type="module"', injected);
    writeFileSync(index, html, 'utf8');
    log('已向 index.html 注入 compat-bridge.js（在 Vue 模块执行前）');
  }
}

function assemble() {
  mkdirSync(STAGE, { recursive: true });

  log('组装兼容版目录…');
  copyFileSafe(P.cli, path.join(STAGE, 'bili-dl.exe'));
  copyFileSafe(P.launcher, path.join(STAGE, 'bili-desktop.exe'));
  copyFileSafe(CLOSE_HELPER, path.join(STAGE, 'compat-close.exe'));
  // 传统 BMP 格式 ICO：XP 不识别主项目 icon.ico 里的 PNG 压缩图标。
  copyFileSync(path.join(SCRIPT_DIR, 'app.ico'), path.join(STAGE, 'app.ico'));
  if (ARCH === 'x86') copyFileSafe(P.bx, path.join(STAGE, 'bx.dll'));
  else copyFileSafe(P.win7Shim, path.join(STAGE, 'bili_compat.dll'));
  copyDir(P.web, path.join(STAGE, 'web'));
  copyFileSync(path.join(ROOT, 'THIRD_PARTY_NOTICES.md'), path.join(STAGE, 'THIRD_PARTY_NOTICES.md'));
  copyFileSync(path.join(ROOT, 'third_party', 'supermium', 'SUPERMIUM-LICENSE.txt'),
    path.join(STAGE, 'SUPERMIUM-LICENSE.txt'));

  log('解压 Supermium 便携包…');
  run(SEVENZIP, ['x', '-y', P.supermiumZip, `-o${STAGE}`, '-x!setup.exe']);
  requireFile(path.join(STAGE, 'Supermium', 'chrome.exe'), 'Supermium chrome.exe');

  const notes = [
    `Windows 兼容版（wincompat）${ARCH} 绿色版`,
    '==========================================',
    '',
    `版本: ${VERSION}  架构: ${ARCH}  构建时间: ${new Date().toISOString()}`,
    '',
    '一套兼容版覆盖 Windows XP SP3 / Vista SP2 / Win7 SP1：',
    '  - x86 包用于 32 位系统（XP/Vista/Win7 均可）',
    '  - x64 包用于 64 位系统（Vista/Win7）',
    '',
    '与通用版的区别：',
    '  1) 浏览器内核改为 Supermium 150（社区 Chromium 分支，支持 XP/Vista），',
    '     不再需要 WebView2 运行时。',
    '  2) 窗口标题栏、边框、拖动与缩放由系统窗口管理器绘制，不做自绘标题栏。',
    '  3) bili-desktop.exe 启动本机回环服务并打开 --app 窗口；关闭窗口后自动退出服务。',
    '  4) 前端与桌面版是同一份 Vue dist，通过 injected compat-bridge.js 复用原生命令。',
    '  5) CLI 已做 PE 导入表改写；x86 包附带 bx.dll（XP 兼容层，勿删除）。',
    '',
    '使用说明：',
    '  1) 解压到不含空格与中文的路径（便于老系统处理），保持目录结构完整。',
    '  2) 双击 bili-desktop.exe 启动图形界面。',
    '  3) 也可先在命令行运行  bili-dl.exe --version  验证 CLI。',
    '  4) 首次启动会在临时目录创建端口文件，退出时自动清理。',
    '',
    '已知限制：',
    '  - 回环服务只监听 127.0.0.1，无鉴权；同一用户会话内的本机进程可访问。',
    '  - Supermium 是第三方社区内核，其许可证与声明见 THIRD_PARTY_NOTICES.md。',
    '  - 老系统需已安装微软 UCRT 运行库（Win7 通常为 KB2999226）。',
  ].join('\r\n');
  writeFileSync(path.join(STAGE, 'README-WINCOMPAT.txt'), notes, 'utf8');

  clearTarget(ZIP_OUT);
  mkdirSync(RELEASES, { recursive: true });
  log('压缩兼容版绿色包…');
  run(SEVENZIP, ['a', '-tzip', '-mx=5', ZIP_OUT, '.'], { cwd: STAGE });
  log(`完成: ${path.relative(ROOT, ZIP_OUT)} (${(statSync(ZIP_OUT).size / 1024 / 1024).toFixed(2)} MB)`);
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

/** 安装版与绿色版共用同一份暂存目录，只是把内容装到 %LOCALAPPDATA%\bilidler。 */
function buildInstallers() {
  requireFile(path.join(STAGE, 'bili-desktop.exe'), '兼容版启动器');
  requireFile(path.join(STAGE, 'bili-dl.exe'), '兼容版 CLI');
  requireFile(path.join(STAGE, 'Supermium', 'chrome.exe'), 'Supermium 内核');
  const common = {
    staging: STAGE,
    version: VERSION,
    arch: ARCH,
    appExe: 'bili-desktop.exe',
    productName: 'Bilibili Downloader Compat',
    installDirName: 'bilidler',
    icon: path.join(STAGE, 'app.ico'),
    closeHelper: path.join(STAGE, 'compat-close.exe'),
    license: path.join(STAGE, 'THIRD_PARTY_NOTICES.md'),
  };
  log('构建 NSIS 安装版…');
  buildNsisInstaller({ ...common, output: EXE_OUT });
  log('构建 MSI 安装版…');
  buildMsiInstaller({ ...common, output: MSI_OUT });
  log(`安装版: ${path.relative(ROOT, EXE_OUT)} / ${path.relative(ROOT, MSI_OUT)}`);
}

/** 从已有绿色版恢复暂存目录，便于只重建安装版。 */
function restoreStageFromPortable() {
  requireFile(ZIP_OUT, '兼容版绿色包');
  log('从现有绿色包恢复暂存目录…');
  mkdirSync(STAGE, { recursive: true });
  run(SEVENZIP, ['x', '-y', ZIP_OUT, `-o${STAGE}`]);
  requireFile(path.join(STAGE, 'bili-desktop.exe'), '兼容版启动器');
}

const onlyInstallers = process.argv.includes('--installers-from-portable');
const skipInstallers = process.argv.includes('--skip-installers');
try {
  if (onlyInstallers) {
    restoreStageFromPortable();
  } else {
    prepareCli();
    compileShims();
    ensureSupermium();
    prepareWeb();
    assemble();
  }
  if (!skipInstallers) buildInstallers();
} catch (err) {
  log(`失败: ${err.stack || err.message}`);
  process.exitCode = 1;
}
