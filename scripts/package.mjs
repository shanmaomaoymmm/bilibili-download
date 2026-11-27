/**
 * 构建 Windows 发布包：安装版 exe（NSIS）+ 绿色版 zip。CLI 已完全 Rust 化，不再内置 Node.js。
 *
 * 用法（仓库根目录）：
 *   pnpm package                # 依次尝试 x64 / x86 / arm64
 *   pnpm package x64            # 只打 x64
 *   pnpm package x64 arm64      # 只打指定架构
 *
 * 产物命名：
 *   releases/bili-dl_<version>_win_x64_setup.exe
 *   releases/bili-dl_<version>_win_x64_portable.zip
 *   releases/bili-dl_<version>_win_x86_setup.exe
 *   releases/bili-dl_<version>_win_x86_portable.zip
 *   releases/bili-dl_<version>_win_arm64_setup.exe
 *   releases/bili-dl_<version>_win_arm64_portable.zip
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
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;
const PRODUCT = 'BilibiliDownloader';

const RELEASES = path.join(ROOT, 'releases');
const CLI_NAME = 'bili-dl.exe';
const GUI_NAME = 'bili-desktop.exe';
const DOC_NAME = 'CLI-USAGE.md';

/** 架构名 → Rust target triple。 */
const ARCH_TARGETS = {
  x64: 'x86_64-pc-windows-msvc',
  x86: 'i686-pc-windows-msvc',
  arm64: 'aarch64-pc-windows-msvc',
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
  });
  if (r.error) throw r.error;
  if (r.status !== 0) {
    throw new Error(`命令失败（退出码 ${r.status}）: ${cmd}`);
  }
}

/** 为一个架构生成独立路径，避免多架构互相覆盖。 */
function pathsFor(arch, triple) {
  const stamp = Date.now();
  const stage = path.join(RELEASES, `.stage-${VERSION}-${arch}-${stamp}`);
  const runtime = path.join(stage, 'runtime');
  const portable = path.join(stage, `bili-dl_${VERSION}_win_${arch}`);
  const config = path.join(ROOT, 'scripts', `.tauri-package-${arch}.json`);
  return {
    stage,
    runtime,
    portable,
    config,
    setup: path.join(RELEASES, `bili-dl_${VERSION}_win_${arch}_setup.exe`),
    zip: path.join(RELEASES, `bili-dl_${VERSION}_win_${arch}_portable.zip`),
    triple,
    arch,
  };
}

function clean(p) {
  log(`[${p.arch}] 准备发布目录（临时目录每轮独立，不覆盖旧产物）…`);
  for (const f of [p.setup, p.zip, p.config]) {
    rmSync(f, { force: true });
  }
  mkdirSync(RELEASES, { recursive: true });
  mkdirSync(p.runtime, { recursive: true });
  mkdirSync(p.portable, { recursive: true });
}

/** 复制 Rust CLI 可执行文件与发布包标记。 */
function stageCli(p) {
  const src = path.join(ROOT, 'target', p.triple, 'release', CLI_NAME);
  if (!existsSync(src)) throw new Error(`找不到 Rust CLI: ${src}`);
  const dest = path.join(p.runtime, CLI_NAME);
  copyFileSync(src, dest);
  chmodSync(dest, 0o755);

  writeFileSync(
    path.join(p.runtime, 'bili-dl.json'),
    `${JSON.stringify({ name: 'bili-dl', version: VERSION, portable: true, runtime: 'rust', web: 'web' }, null, 2)}\n`,
  );
  copyFileSync(path.join(ROOT, 'docs', DOC_NAME), path.join(p.runtime, DOC_NAME));

  // Web 远程模式需要随包携带前端静态资源；开发期 CLI 会直接读 apps/desktop/dist。
  const webSrc = path.join(ROOT, 'apps', 'desktop', 'dist');
  if (!existsSync(path.join(webSrc, 'index.html'))) {
    throw new Error(`找不到 Web 前端资源: ${webSrc}`);
  }
  cpSync(webSrc, path.join(p.runtime, 'web'), { recursive: true, dereference: true });
  log(`[${p.arch}] 内置 CLI / Web 前端: ${path.relative(ROOT, dest)}`);
}

/** Tauri 打包时把 runtime 原样放到安装目录根，与 GUI 可执行文件同级。 */
function writeTauriPackageConfig(p) {
  const runtimeAbs = p.runtime.split(path.sep).join('/');
  const config = {
    bundle: {
      active: true,
      targets: ['nsis'],
      resources: { [`${runtimeAbs}/`]: '' },
      windows: { nsis: { installMode: 'currentUser' } },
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

  const bundleDir = path.join(ROOT, 'target', p.triple, 'release', 'bundle', 'nsis');
  const setup = readdirSync(bundleDir).find((f) => f.endsWith('-setup.exe'));
  if (!setup) throw new Error(`未在 ${bundleDir} 找到 NSIS 安装包`);
  copyFileSync(path.join(bundleDir, setup), p.setup);
  log(`[${p.arch}] 安装版: ${path.relative(ROOT, p.setup)}`);
}

function buildPortable(p) {
  cpSync(p.runtime, p.portable, { recursive: true, dereference: true });
  const exe = path.join(ROOT, 'target', p.triple, 'release', GUI_NAME);
  if (!existsSync(exe)) throw new Error(`找不到 GUI 可执行文件: ${exe}`);
  copyFileSync(exe, path.join(p.portable, GUI_NAME));

  const quoted = (v) => `'${v.replace(/'/g, "''")}'`;
  const command = `Compress-Archive -Path ${quoted(`${p.portable}\\*`)} `
    + `-DestinationPath ${quoted(p.zip)} -Force`;
  run('powershell.exe', ['-NoProfile', '-Command', command], { shell: false });

  if (!existsSync(p.zip)) throw new Error('绿色版 zip 未生成');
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
  const stages = results.filter((r) => r.stage).map((r) => path.relative(ROOT, r.stage));
  if (stages.length) log(`本轮临时目录（可手动删除）: ${stages.join(', ')}`);
}

function requestedArchs() {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const list = args.length ? args : Object.keys(ARCH_TARGETS);
  const invalid = list.filter((a) => !ARCH_TARGETS[a]);
  if (invalid.length) {
    throw new Error(`未知架构: ${invalid.join(', ')}；可用架构: ${Object.keys(ARCH_TARGETS).join(', ')}`);
  }
  return list;
}

// ---- 主流程 ----
if (process.platform !== 'win32') {
  throw new Error('Windows 发布包必须在 Windows 上构建');
}

const archs = requestedArchs();
run('pnpm', ['--filter', '@bili/desktop', 'build']);

const results = [];
for (const arch of archs) {
  const triple = ARCH_TARGETS[arch];
  const p = pathsFor(arch, triple);
  clean(p);
  try {
    log(`\n[${arch}] 开始构建，目标 ${triple}`);
    run('rustup', ['target', 'add', triple]);
    run('cargo', ['build', '-p', 'bili-cli', '--release', '--target', triple]);
    stageCli(p);
    writeTauriPackageConfig(p);
    buildInstaller(p);
    buildPortable(p);
    results.push({ arch, ok: true, files: [p.setup, p.zip], stage: p.stage });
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
