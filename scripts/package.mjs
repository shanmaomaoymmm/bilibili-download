/**
 * 构建 Windows 发布包：安装版 exe（NSIS）+ 绿色版 zip。CLI 已完全 Rust 化，不再内置 Node.js。
 *
 * 用法（仓库根目录）：
 *   pnpm package:windows                         # 当前架构的安装版 + 绿色版
 *   pnpm package:windows -- --arch all           # 全部架构
 *   pnpm package:windows -- --arch arm64         # 只打 arm64
 *   pnpm package:windows -- --type portable      # 只打内置环境绿色版
 *   pnpm package:windows -- --type portable-noenv # 只打不带包内环境绿色版
 *   pnpm package:windows -- --type msi            # 只打 MSI 安装版
 *   pnpm package:windows -- --type all           # 全部包类型
 *   pnpm package:windows -- --portable-only      # 兼容旧写法：只重建内置环境绿色版
 *
 * 产物命名：
 *   releases/bili-dl_<version>_win_x64_setup.exe
 *   releases/bili-dl_<version>_win_x64_setup.msi
 *   releases/bili-dl_<version>_win_x64_portable.zip
 *   releases/bili-dl_<version>_win_x64_portable-noenv.zip
 *   （x86 / arm64 同规则）
 *
 * 每个包都内置 GUI 可执行文件、Rust CLI 可执行文件、bili-dl.json 标记和
 * 英文名 CLI-USAGE.md，解压/安装后可直接运行 GUI 与 CLI，无需 Node.js。
 */
import {
  chmodSync,
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { buildTrimmedFFmpeg } from './build-ffmpeg.mjs';
import { currentArch, parseSelection, preferredType } from './lib/package-selection.mjs';
import { ensureTransparentWindowConfig } from './lib/ensure-window-config.mjs';
import { buildMsiInstaller } from './windows-installer.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;
const PRODUCT = 'BilibiliDownloader';

// 允许把产物输出到独立目录：旧包被安全策略锁定无法覆盖时，用 BILI_RELEASES_DIR 输出到新目录。
const RELEASES = path.join(ROOT, process.env.BILI_RELEASES_DIR || 'releases');
const DEPS_CACHE = path.join(ROOT, '.deps-cache');
const CLI_NAME = 'bili-dl.exe';
const GUI_NAME = 'bili-desktop.exe';
const DOC_NAME = 'CLI-USAGE.md';

/** 架构名 → Rust target triple。 */
const ARCH_TARGETS = {
  x64: 'x86_64-pc-windows-msvc',
  x86: 'i686-pc-windows-msvc',
  arm64: 'aarch64-pc-windows-msvc',
};

/**
 * 绿色版要做到开箱即用，必须在包内补齐两类外部依赖：
 *  1) WebView2 固定版本运行时（GUI 不依赖系统常青版、也不需要联网引导安装）
 *  2) FFmpeg（DASH 音视频合流；打包时按架构从源码生成裁剪版）
 * WebView2 CAB 下载源集中在此；FFmpeg 由 build-ffmpeg.mjs 生成，缓存到 .deps-cache/。
 */
const WEBVIEW2_CABS = {
  x64: {
    url: process.env.BILI_WEBVIEW2_X64_URL
      ?? 'https://msedge.sf.dl.delivery.mp.microsoft.com/filestreamingservice/files/4fe269a2-de5a-488b-b6a0-9d9a42d641b8/Microsoft.WebView2.FixedVersionRuntime.158.0.4370.45.x64.cab',
    sha256: process.env.BILI_WEBVIEW2_X64_SHA256 ?? null,
  },
  x86: {
    url: process.env.BILI_WEBVIEW2_X86_URL
      ?? 'https://msedge.sf.dl.delivery.mp.microsoft.com/filestreamingservice/files/7bf8ee1e-f135-489c-81a6-d1f540583f17/Microsoft.WebView2.FixedVersionRuntime.158.0.4370.45.x86.cab',
    sha256: process.env.BILI_WEBVIEW2_X86_SHA256 ?? null,
  },
  arm64: {
    url: process.env.BILI_WEBVIEW2_ARM64_URL
      ?? 'https://msedge.sf.dl.delivery.mp.microsoft.com/filestreamingservice/files/c1261e7b-e4ea-4c30-b939-e7551d5996c1/Microsoft.WebView2.FixedVersionRuntime.158.0.4370.45.arm64.cab',
    sha256: process.env.BILI_WEBVIEW2_ARM64_SHA256 ?? null,
  },
};
function log(msg) {
  process.stdout.write(`[package] ${msg}\n`);
}

function run(cmd, args, options = {}) {
  const shell = options.shell ?? process.platform === 'win32';
  log(`执行: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, {
    cwd: options.cwd ?? ROOT,
    stdio: 'inherit',
    shell,
    env: options.env ?? process.env,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) {
    throw new Error(`命令失败（退出码 ${r.status}）: ${cmd}`);
  }
}

/** 下载到缓存（已存在则复用，可选 SHA256 校验）。 */
function download(url, dest, sha256) {
  if (existsSync(dest)) {
    if (sha256) {
      const actual = createHash('sha256').update(readFileSync(dest)).digest('hex');
      if (actual === sha256) { log(`复用缓存: ${path.basename(dest)}`); return; }
      log(`缓存校验失败，重新下载: ${path.basename(dest)}`);
      rmSync(dest, { force: true });
    } else {
      log(`复用缓存: ${path.basename(dest)}`);
      return;
    }
  }
  log(`下载: ${path.basename(dest)}（${url}）`);
  run('curl', ['-fL', '--retry', '3', '--max-time', '900', url, '-o', dest], { shell: false });
  if (sha256) {
    const actual = createHash('sha256').update(readFileSync(dest)).digest('hex');
    if (actual !== sha256) throw new Error(`SHA256 不匹配: ${path.basename(dest)}`);
  }
}

/** 递归查找 WebView2 主程序（CAB 解压后通常多一层版本目录）。 */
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

/** 用系统 expand.exe 解 CAB 到指定目录（固定版 WebView2 运行时）。 */
function expandCab(cab, dest) {
  if (findWebview2Exe(dest)) {
    log(`已解压: ${path.basename(dest)}`);
    return;
  }
  mkdirSync(dest, { recursive: true });
  // MSYS2 的 /usr/bin/expand.exe 是 GNU coreutils 的 expand（制表符转空格），
  // 会抢在 C:\Windows\System32\expand.exe 之前命中 PATH。必须显式指定系统 CAB 解压器。
  const systemExpand = path.join(process.env.WINDIR ?? 'C:\\Windows', 'System32', 'expand.exe');
  const expandExe = existsSync(systemExpand) ? systemExpand : 'expand.exe';
  run(expandExe, ['-F:*', cab, dest], { shell: false });
}

/** 准备 WebView2 固定运行时：返回包内 webview2/ 目录（含 msedgewebview2.exe）。 */
function prepareWebview2(arch) {
  const meta = WEBVIEW2_CABS[arch];
  if (!meta) throw new Error(`无 ${arch} 的 WebView2 运行时下载源`);
  mkdirSync(DEPS_CACHE, { recursive: true });
  const cab = path.join(DEPS_CACHE, `webview2-${arch}.cab`);
  download(meta.url, cab, meta.sha256);
  // CAB 解压后多一层 Microsoft.WebView2.FixedVersionRuntime.<ver>.<arch>/ 目录。
  const unpacked = path.join(DEPS_CACHE, `webview2-${arch}`);
  expandCab(cab, unpacked);
  const exe = findWebview2Exe(unpacked);
  if (!exe) throw new Error(`未在 ${unpacked} 找到 msedgewebview2.exe`);
  const src = path.dirname(exe);
  log(`[${arch}] WebView2 运行时就绪: ${path.relative(ROOT, src)}`);
  return src;
}

/** 为一个架构生成独立路径，避免多架构互相覆盖。 */
/** 允许用 CARGO_TARGET_DIR 隔离构建目录（异常关机后旧指纹可能导致增量构建失败）。 */
function releaseDir(triple) {
  const base = process.env.CARGO_TARGET_DIR
    ? path.resolve(process.env.CARGO_TARGET_DIR)
    : path.join(ROOT, 'target');
  return path.join(base, triple, 'release');
}

function pathsFor(arch, triple) {
  const stamp = Date.now();
  const stage = path.join(RELEASES, `.stage-${VERSION}-${arch}-${stamp}`);
  const runtime = path.join(stage, 'runtime');
  const portable = path.join(stage, `bili-dl_${VERSION}_win_${arch}`);
  const slim = path.join(stage, `bili-dl_${VERSION}_win_${arch}_noenv`);
  const config = path.join(ROOT, 'scripts', `.tauri-package-${arch}.json`);
  return {
    stage,
    runtime,
    portable,
    slim,
    config,
    setup: path.join(RELEASES, `bili-dl_${VERSION}_win_${arch}_setup.exe`),
    msi: path.join(RELEASES, `bili-dl_${VERSION}_win_${arch}_setup.msi`),
    zip: path.join(RELEASES, `bili-dl_${VERSION}_win_${arch}_portable.zip`),
    slimZip: path.join(RELEASES, `bili-dl_${VERSION}_win_${arch}_portable-noenv.zip`),
    triple,
    arch,
  };
}

function clean(p, types) {
  log(`[${p.arch}] 准备发布目录（临时目录每轮独立，不覆盖旧产物）…`);
  // 只清理本轮要重建的类型，避免只要绿色版时误删已有的安装版（反之亦然）。
  const outputs = [p.config];
  if (types.includes('setup')) outputs.push(p.setup);
  if (types.includes('msi')) outputs.push(p.msi);
  if (types.includes('portable')) outputs.push(p.zip);
  if (types.includes('portable-noenv')) outputs.push(p.slimZip);
  // 大体积 zip 走系统回收站可能被安全策略拦截；改为移到缓存备份目录让位，不删除数据。
  const backupDir = path.join(DEPS_CACHE, 'old-releases');
  for (const f of outputs) {
    if (!existsSync(f)) continue;
    try {
      rmSync(f, { force: true });
    } catch {
      mkdirSync(backupDir, { recursive: true });
      const backup = path.join(backupDir, `${Date.now()}-${path.basename(f)}`);
      renameSync(f, backup);
      log(`旧产物已移至 ${path.relative(ROOT, backup)}`);
    }
  }
  mkdirSync(RELEASES, { recursive: true });
  mkdirSync(p.runtime, { recursive: true });
  mkdirSync(p.portable, { recursive: true });
}

/** 复制 Rust CLI 可执行文件与发布包标记。 */
function stageCli(p, includeFfmpeg = true) {
  const src = path.join(releaseDir(p.triple), CLI_NAME);
  if (!existsSync(src)) throw new Error(`找不到 Rust CLI: ${src}`);
  const dest = path.join(p.runtime, CLI_NAME);
  copyFileSync(src, dest);
  chmodSync(dest, 0o755);

  writeFileSync(
    path.join(p.runtime, 'bili-dl.json'),
    `${JSON.stringify({ name: 'bili-dl', version: VERSION, portable: true, runtime: 'rust', web: 'web' }, null, 2)}\n`,
  );
  copyFileSync(path.join(ROOT, 'docs', DOC_NAME), path.join(p.runtime, DOC_NAME));
  // 开源许可证：MPL-2.0 要求分发可执行文件时附带许可证全文；第三方声明随附。
  copyFileSync(path.join(ROOT, 'LICENSE'), path.join(p.runtime, 'LICENSE-MPL-2.0.txt'));
  copyFileSync(path.join(ROOT, 'THIRD_PARTY_NOTICES.md'), path.join(p.runtime, 'THIRD_PARTY_NOTICES.md'));

  // Web 远程模式需要随包携带前端静态资源；开发期 CLI 会直接读 apps/desktop/dist。
  const webSrc = path.join(ROOT, 'apps', 'desktop', 'dist');
  if (!existsSync(path.join(webSrc, 'index.html'))) {
    throw new Error(`找不到 Web 前端资源: ${webSrc}`);
  }
  cpSync(webSrc, path.join(p.runtime, 'web'), { recursive: true, dereference: true });
  log(`[${p.arch}] 内置 CLI / Web 前端: ${path.relative(ROOT, dest)}`);

  // 注意：WebView2 固定运行时只放进绿色版（见 buildPortable），不放进 runtime。
  // runtime 是安装版与绿色版共享的 Tauri resources；安装版应调用系统 WebView2
  // （Tauri NSIS 默认 downloadBootstrapper），内置反而浪费体积并绕过系统更新。

  // 开箱即用：打包时由源码生成裁剪版 FFmpeg（x64/x86/arm64），安装版与绿色版共享。
  // 只打「不带包内环境绿色版」时跳过，避免为了一个轻量包编译 FFmpeg。
  if (includeFfmpeg) {
    const ffmpeg = buildTrimmedFFmpeg(p.arch);
    copyFileSync(ffmpeg.exe, path.join(p.runtime, 'ffmpeg.exe'));
    copyFileSync(ffmpeg.license, path.join(p.runtime, 'FFMPEG-LICENSE.txt'));
    log(`[${p.arch}] 内置裁剪版 FFmpeg: ${path.relative(ROOT, ffmpeg.exe)}`);
  }
}

/** Tauri 打包时把 runtime 原样放到安装目录根，与 GUI 可执行文件同级。 */
function writeTauriPackageConfig(p) {
  const runtimeAbs = p.runtime.split(path.sep).join('/');
  // 自定义 NSIS 模板：把安装目录从带空格的 productName 改为无空格的 BilibiliDownloader，
  // 显示名/注册表/快捷方式仍用 Bilibili Downloader（见 scripts/nsis-installer.nsi）。
  const nsisTemplate = path.join(ROOT, 'scripts', 'nsis-installer.nsi').split(path.sep).join('/');
  const config = {
    bundle: {
      active: true,
      targets: ['nsis'],
      resources: { [`${runtimeAbs}/`]: '' },
      windows: { nsis: { installMode: 'currentUser', template: nsisTemplate } },
    },
  };
  writeFileSync(p.config, `${JSON.stringify(config, null, 2)}\n`);
  log(`[${p.arch}] 已写入临时打包配置: ${path.relative(ROOT, p.config)}`);
}

function buildInstaller(p) {
  // tauri build 的工作目录是 apps/desktop，--config 必须给绝对路径。
  const cfgAbs = p.config.split(path.sep).join('/');
  run('pnpm', [
    '--filter', '@bili/desktop', 'tauri', 'build',
    '--bundles', 'nsis', '--target', p.triple, '--config', cfgAbs, '--ci',
  ]);

  const bundleDir = path.join(releaseDir(p.triple), 'bundle', 'nsis');
  const setup = readdirSync(bundleDir).find((f) => f.endsWith('-setup.exe'));
  if (!setup) throw new Error(`未在 ${bundleDir} 找到 NSIS 安装包`);
  copyFileSync(path.join(bundleDir, setup), p.setup);
  log(`[${p.arch}] 安装版: ${path.relative(ROOT, p.setup)}`);
}

/** 仅打绿色版时直接构建 GUI，跳过 tauri 的 NSIS 打包步骤。 */
function buildGuiRelease(p) {
  // 必须启用 custom-protocol：否则生成的仍是开发版，运行后去连 devUrl
  // (http://localhost:1420)，在用户机器上表现为 Edge/WebView2 的连接被拒绝页。
  run('cargo', [
    'build', '-p', 'bili-desktop', '--release', '--target', p.triple,
    '--features', 'custom-protocol',
  ]);
  const exe = path.join(releaseDir(p.triple), GUI_NAME);
  if (!existsSync(exe)) throw new Error(`找不到 GUI 可执行文件: ${exe}`);
  log(`[${p.arch}] GUI: ${path.relative(ROOT, exe)}`);
}

/** 生成不含 WebView2 / FFmpeg 的暂存目录，供轻量绿色版与 MSI 安装版共用。 */
function buildSlimStage(p) {
  cpSync(p.runtime, p.slim, { recursive: true, dereference: true });
  const exe = path.join(releaseDir(p.triple), GUI_NAME);
  if (!existsSync(exe)) throw new Error(`找不到 GUI 可执行文件: ${exe}`);
  copyFileSync(exe, path.join(p.slim, GUI_NAME));
  log(`[${p.arch}] 无环境暂存目录: ${path.relative(ROOT, p.slim)}`);
}

/** 从目录打包成 zip（不含顶层目录）。 */
function zipDir(source, dest) {
  const sevenZip = [
    path.join(process.env.ProgramFiles ?? 'C:\\Program Files', '7-Zip', '7z.exe'),
    path.join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', '7-Zip', '7z.exe'),
  ].find(existsSync);
  if (sevenZip) {
    run(sevenZip, ['a', '-tzip', '-mx=5', dest, '.'], { cwd: source, shell: false });
  } else {
    const quoted = (v) => `'${v.replace(/'/g, "''")}'`;
    const command = `Compress-Archive -Path ${quoted(`${source}\\*`)} `
      + `-DestinationPath ${quoted(dest)} -Force`;
    run('powershell.exe', ['-NoProfile', '-Command', command], { shell: false });
  }
  if (!existsSync(dest)) throw new Error(`zip 未生成: ${dest}`);
}

function buildPortable(p) {
  cpSync(p.runtime, p.portable, { recursive: true, dereference: true });
  const exe = path.join(releaseDir(p.triple), GUI_NAME);
  if (!existsSync(exe)) throw new Error(`找不到 GUI 可执行文件: ${exe}`);
  copyFileSync(exe, path.join(p.portable, GUI_NAME));

  // 绿色版开箱即用：内置 WebView2 固定运行时（GUI 检测 exe 同级 webview2/ 后自动读取）。
  // 安装版不内置，走系统 WebView2，因此这里只在 buildPortable 阶段复制。
  const wv2 = prepareWebview2(p.arch);
  cpSync(wv2, path.join(p.portable, 'webview2'), { recursive: true, dereference: true });
  log(`[${p.arch}] 绿色版内置 WebView2 运行时: ${path.relative(ROOT, wv2)}`);

  zipDir(p.portable, p.zip);
  log(`[${p.arch}] 绿色版: ${path.relative(ROOT, p.zip)}`);
}

function report(results) {
  log('--- 发布结果 ---');
  for (const r of results) {
    if (r.ok) {
      for (const file of r.files) {
        const size = statSync(file).size;
        log(`${path.basename(file)}: ${(size / 1024 / 1024).toFixed(2)} MB`);
      }
    } else {
      log(`${r.arch}: 失败 — ${r.error}`);
    }
  }
  log(`发布包内置：GUI 可执行文件、Rust CLI 可执行文件、Web 前端、bili-dl.json、${DOC_NAME}（无需 Node.js）`);
  const stages = results.filter((r) => r.stage && existsSync(r.stage));
  if (stages.length) {
    if (process.env.BILI_KEEP_STAGE === '1') {
      log(`本轮临时目录（BILI_KEEP_STAGE=1，保留）: ${stages.map((r) => path.relative(ROOT, r.stage)).join(', ')}`);
    } else {
      // 临时目录里往往有几百个 WebView2 小文件，外层安全策略可能拒绝批量删除。
      // 清理失败只提示、不影响发布结果：产物已生成，临时目录可稍后手动删除。
      let cleaned = 0;
      for (const r of stages) {
        try {
          rmSync(r.stage, { recursive: true, force: true });
          cleaned += 1;
        } catch (err) {
          log(`提示：临时目录清理失败，可手动删除 ${path.relative(ROOT, r.stage)}（${err.message}）`);
        }
      }
      if (cleaned) log(`已清理 ${cleaned} 个临时目录（设置 BILI_KEEP_STAGE=1 可保留）`);
    }
  }
}

// ---- 主流程 ----
const rawArgs = process.argv.slice(2).filter((a) => a !== '--');
if (rawArgs.some((a) => a === '--help' || a === '-h')) {
  process.stdout.write([
    '用法: pnpm package:windows -- [选项]',
    '',
    '  --arch <x64|x86|arm64|all>    默认当前架构；all 为全部架构',
    '  --type <setup|msi|portable|portable-noenv|all>',
    '                                默认 setup（NSIS 安装包）；all 打全部四种',
    '  --portable-only               兼容旧写法，等价于 --type portable',
    '环境变量:',
    '  CARGO_TARGET_DIR         隔离 Rust 构建目录（出现旧指纹时可用）',
    '  BILI_KEEP_STAGE=1        保留本轮 .stage-* 临时目录',
    '  BILI_WEBVIEW2_X64_URL    覆盖 x64 WebView2 CAB 下载地址',
    '  BILI_WEBVIEW2_X64_SHA256 覆盖 x64 WebView2 CAB 校验值',
    '  BILI_RELEASES_DIR       产物输出目录，默认 releases（可避免覆盖被锁定的旧包）',
    '',
  ].join('\n'));
  process.exit(0);
}

const legacyPortableOnly = rawArgs.includes('--portable-only');
const selection = parseSelection(rawArgs.filter((a) => a !== '--portable-only'), {
  archValues: Object.keys(ARCH_TARGETS),
  typeValues: ['setup', 'msi', 'portable', 'portable-noenv'],
  typeAliases: {
    installer: 'setup', nsis: 'setup', exe: 'setup', zip: 'portable',
    slim: 'portable-noenv', noenv: 'portable-noenv', light: 'portable-noenv',
  },
  defaultArch: currentArch('win32'),
  defaultType: preferredType('win32'),
});
if (selection.rest.length) throw new Error(`未知参数: ${selection.rest.join(', ')}`);
const archs = selection.archs.includes('all') ? Object.keys(ARCH_TARGETS) : selection.archs;
const ALL_TYPES = ['setup', 'msi', 'portable', 'portable-noenv'];
const types = selection.types.includes('all')
  ? ALL_TYPES
  : (legacyPortableOnly && !selection.explicitType ? ['portable'] : selection.types);

if (process.platform !== 'win32') {
  throw new Error('Windows 发布包必须在 Windows 上构建');
}

// 通用版必须保持透明窗口：Win7 兼容构建若中断会残留不透明配置，
// 编译期嵌入后会让 Win11 Mica 静默失效。打包前先自愈。
ensureTransparentWindowConfig(log);

// 全新克隆必须先安装依赖；已安装时 pnpm 会快速校验后返回。
run('pnpm', ['install', '--frozen-lockfile']);
run('pnpm', ['--filter', '@bili/desktop', 'build']);

const results = [];
for (const arch of archs) {
  const triple = ARCH_TARGETS[arch];
  const p = pathsFor(arch, triple);
  clean(p, types);
  try {
    log(`\n[${arch}] 开始构建，目标 ${triple}`);
    run('rustup', ['target', 'add', triple]);
    // CLI 静态链接 CRT：消除对 VC++ 2015-2022 Redistributable（VCRUNTIME140.dll）的依赖。
    // 只影响 bili-cli，不改变 GUI 与原生库的构建方式。
    const cliEnv = { ...process.env, RUSTFLAGS: `${process.env.RUSTFLAGS ?? ''} -C target-feature=+crt-static`.trim() };
    if (arch === 'x86' || arch === 'arm64') {
      // ring 的 C 代码需要 C 编译器：
      // - x86: MSVC 的 HostX64/x86 cl.exe 在本机可能长期挂起（cc-rs 调它编译
      //   cpu_intel.c 时 CPU 时间为 0），改用 VS 的 x64 主机 clang 交叉编译。
      // - arm64: VS 自带的 ARM64/bin/clang.exe 是 ARM64 主机程序、x64 开发机跑不了（os 216）。
      // 两者都使用 VS 的 x64 主机版 clang（位于 VC\Tools\Llvm\bin）。
      const pf = process.env.ProgramFiles ?? 'C:\\Program Files';
      const pf86 = process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)';
      const vsClangs = [];
      // vswhere 覆盖自定义安装目录；常见目录兜底，兼容 VS 2019/2022/2026。
      const vswhere = path.join(pf86, 'Microsoft Visual Studio', 'Installer', 'vswhere.exe');
      if (existsSync(vswhere)) {
        const r = spawnSync(vswhere, ['-latest', '-products', '*', '-property', 'installationPath'], {
          encoding: 'utf8', shell: false,
        });
        const dir = String(r.stdout ?? '').trim().split(/\r?\n/)[0];
        if (dir) vsClangs.push(path.join(dir, 'VC', 'Tools', 'Llvm', 'bin', 'clang.exe'));
      }
      for (const base of [pf, pf86]) {
        for (const year of ['2026', '2022', '2019']) {
          for (const ed of ['Community', 'Professional', 'Enterprise', 'BuildTools']) {
            vsClangs.push(path.join(base, 'Microsoft Visual Studio', year, ed,
              'VC', 'Tools', 'Llvm', 'bin', 'clang.exe'));
          }
        }
      }
      const ccVar = arch === 'x86' ? 'CC_i686_pc_windows_msvc' : 'CC_aarch64_pc_windows_msvc';
      const ccHyphenVar = arch === 'x86' ? 'CC_i686-pc-windows-msvc' : 'CC_aarch64-pc-windows-msvc';
      const clang = [process.env[ccVar], ...vsClangs].find((v) => v && existsSync(v));
      if (clang) {
        // cc-rs 识别下划线形式（规范化 target），同时设连字符形式兜底。
        cliEnv[ccVar] = clang;
        cliEnv[ccHyphenVar] = clang;
        log(`[${arch}] 使用 clang 编译 ring: ${clang}`);
      }
    }
    run('cargo', ['build', '-p', 'bili-cli', '--release', '--target', triple], { env: cliEnv });
    const wantSetup = types.includes('setup');
    const wantMsi = types.includes('msi');
    const wantPortable = types.includes('portable');
    const wantSlim = types.includes('portable-noenv');
    // 轻量绿色版不内置 FFmpeg；其余形态都需要，避免无意义地编译裁剪版。
    stageCli(p, types.some((t) => t !== 'portable-noenv'));
    if (wantSetup) {
      writeTauriPackageConfig(p);
      buildInstaller(p);
    }
    if (wantMsi || wantSlim || wantPortable) {
      // 只打绿色版 / MSI 时 tauri 不会产出 GUI，需单独 cargo 构建；
      // 同时打 NSIS 安装包时复用 buildInstaller 已产出的 GUI 可执行文件。
      if (!wantSetup) buildGuiRelease(p);
    }
    if (wantMsi || wantSlim) buildSlimStage(p);
    if (wantMsi) {
      buildMsiInstaller({
        staging: p.slim,
        output: p.msi,
        version: VERSION,
        arch,
        productName: 'Bilibili Downloader',
        installDirName: 'bilidler',
      });
    }
    if (wantSlim) {
      zipDir(p.slim, p.slimZip);
      log(`[${arch}] 无环境绿色版: ${path.relative(ROOT, p.slimZip)}`);
    }
    if (wantPortable) buildPortable(p);
    results.push({
      arch,
      ok: true,
      files: [
        wantSetup ? p.setup : null,
        wantMsi ? p.msi : null,
        wantPortable ? p.zip : null,
        wantSlim ? p.slimZip : null,
      ].filter(Boolean),
      stage: p.stage,
    });
  } catch (err) {
    log(`[${arch}] 构建失败: ${err.message}`);
    if (arch === 'arm64' && err.message.includes('cargo')) {
      log('[arm64] 提示：需安装 MSVC v143 - VS 2022 C++ ARM64 构建工具；ring 依赖 C 编译器（cl.exe/clang）。');
    }
    const error = arch === 'arm64' && err.message.includes('cargo')
      ? `${err.message}（缺少 ARM64 MSVC C++ 构建工具）`
      : err.message;
    results.push({ arch, ok: false, error, stage: p.stage });
  } finally {
    rmSync(p.config, { force: true });
  }
}

report(results);
if (results.some((r) => !r.ok)) {
  process.exitCode = 1;
} else {
  log('全部完成。');
}
