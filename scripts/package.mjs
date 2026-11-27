/**
 * 构建发布包：安装版 exe（NSIS）+ 绿色版 zip。
 *
 * 用法（仓库根目录）：
 *   pnpm package
 *
 * 产物：
 *   releases/BilibiliDownloader-<version>-setup.exe
 *   releases/BilibiliDownloader-<version>-portable.zip
 *
 * 两个包都内置 Node 运行时、CLI 及其全部依赖、Rust 原生模块和 CLI 使用说明，
 * 解压/安装后可直接运行 GUI 或 CLI，无需本机安装 Node.js。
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
// 每次构建使用独立临时目录，避免为清理旧目录触发环境的大批量删除保护。
const STAGE = path.join(RELEASES, `.stage-${VERSION}-${Date.now()}`);
const RUNTIME = path.join(STAGE, 'runtime');
const PORTABLE = path.join(STAGE, `${PRODUCT}-${VERSION}`);
const SETUP_OUT = path.join(RELEASES, `${PRODUCT}-${VERSION}-setup.exe`);
const ZIP_OUT = path.join(RELEASES, `${PRODUCT}-${VERSION}-portable.zip`);
const TAURI_PACKAGE_CONFIG = path.join(ROOT, 'scripts', '.tauri-package.json');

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

function clean() {
  log('准备发布目录（临时目录每轮独立，不覆盖旧产物）…');
  for (const p of [SETUP_OUT, ZIP_OUT, TAURI_PACKAGE_CONFIG]) {
    rmSync(p, { force: true });
  }
  mkdirSync(RELEASES, { recursive: true });
  mkdirSync(RUNTIME, { recursive: true });
  mkdirSync(PORTABLE, { recursive: true });
}

/** 用 pnpm deploy 生成不依赖仓库 node_modules 的 CLI 运行时。 */
function stageCli() {
  const dest = path.join(RUNTIME, 'packages', 'cli');
  mkdirSync(path.dirname(dest), { recursive: true });

  const relDest = path.relative(ROOT, dest).split(path.sep).join('/');
  run('pnpm', [
    '--filter', '@bili/cli', 'deploy',
    '--prod', '--legacy', '--node-linker=hoisted',
    relDest,
  ]);

  // hoisted 模式下顶层依赖已是实体目录；保留 .pnpm 不影响运行，下一轮构建会换新临时目录。
}

/** 复制内置 Node：优先标准安装路径，兜底当前脚本使用的 Node。 */
function stageNode() {
  const candidates = [];
  if (process.platform === 'win32') {
    candidates.push(
      'C:\\Program Files\\nodejs\\node.exe',
      'C:\\Program Files (x86)\\nodejs\\node.exe',
    );
  }
  candidates.push(process.execPath);
  const source = candidates.find((p) => existsSync(p));
  if (!source) throw new Error('找不到可用的 Node 运行时');

  const dest = process.platform === 'win32'
    ? path.join(RUNTIME, 'node.exe')
    : path.join(RUNTIME, 'bin', 'node');
  mkdirSync(path.dirname(dest), { recursive: true });
  copyFileSync(source, dest);
  if (process.platform !== 'win32') chmodSync(dest, 0o755);
  log(`内置 Node: ${source} -> ${path.relative(ROOT, dest)}`);
}

function stageRuntimeFiles() {
  const nativeSrc = path.join(ROOT, 'packages', 'native', 'bili_native.node');
  const nativeDst = path.join(RUNTIME, 'packages', 'native', 'bili_native.node');
  mkdirSync(path.dirname(nativeDst), { recursive: true });
  copyFileSync(nativeSrc, nativeDst);

  // core 的 findRoot() 用这个标记定位发布包根目录。
  writeFileSync(
    path.join(RUNTIME, 'bili-dl.json'),
    `${JSON.stringify({ name: 'bili-dl', version: VERSION, portable: true }, null, 2)}\n`,
  );

  copyFileSync(
    path.join(ROOT, 'docs', 'CLI-USAGE.md'),
    path.join(RUNTIME, 'CLI-使用说明.md'),
  );

  if (process.platform === 'win32') {
    writeFileSync(
      path.join(RUNTIME, 'bili-dl.cmd'),
      '@echo off\r\n'
      + 'cd /d "%~dp0"\r\n'
      + '"%~dp0node.exe" "%~dp0packages\\cli\\dist\\index.js" %*\r\n',
    );
  } else {
    const sh = path.join(RUNTIME, 'bili-dl.sh');
    writeFileSync(
      sh,
      '#!/bin/sh\ncd "$(dirname "$0")"\nexec ./bin/node ./packages/cli/dist/index.js "$@"\n',
    );
    chmodSync(sh, 0o755);
  }
}

/** Tauri 打包时把 RUNTIME 原样放到安装目录根，与 GUI 可执行文件同级。 */
function writeTauriPackageConfig() {
  const runtimeAbs = RUNTIME.split(path.sep).join('/');
  const config = {
    bundle: {
      active: true,
      targets: ['nsis'],
      resources: { [`${runtimeAbs}/`]: '' },
      windows: { nsis: { installMode: 'currentUser' } },
    },
  };
  writeFileSync(TAURI_PACKAGE_CONFIG, `${JSON.stringify(config, null, 2)}\n`);
  log(`已写入临时打包配置: ${path.relative(ROOT, TAURI_PACKAGE_CONFIG)}`);
}

function buildInstaller() {
  // tauri build 的工作目录是 apps/desktop，--config 必须给绝对路径。
  const cfgAbs = TAURI_PACKAGE_CONFIG.split(path.sep).join('/');
  run('pnpm', [
    '--filter', '@bili/desktop', 'tauri', 'build',
    '--bundles', 'nsis', '--config', cfgAbs, '--ci',
  ]);

  const bundleDir = path.join(ROOT, 'target', 'release', 'bundle', 'nsis');
  const setup = readdirSync(bundleDir).find((f) => f.endsWith('-setup.exe'));
  if (!setup) throw new Error(`未在 ${bundleDir} 找到 NSIS 安装包`);
  copyFileSync(path.join(bundleDir, setup), SETUP_OUT);
  log(`安装版: ${path.relative(ROOT, SETUP_OUT)}`);
}

function buildPortable() {
  cpSync(RUNTIME, PORTABLE, { recursive: true, dereference: true });
  const exeName = process.platform === 'win32' ? 'bili-desktop.exe' : 'bili-desktop';
  const exe = path.join(ROOT, 'target', 'release', exeName);
  if (!existsSync(exe)) throw new Error(`找不到 GUI 可执行文件: ${exe}`);
  copyFileSync(exe, path.join(PORTABLE, exeName));

  if (process.platform === 'win32') {
    const quoted = (p) => `'${p.replace(/'/g, "''")}'`;
    const command = `Compress-Archive -Path ${quoted(`${PORTABLE}\\*`)} `
      + `-DestinationPath ${quoted(ZIP_OUT)} -Force`;
    run('powershell.exe', ['-NoProfile', '-Command', command], { shell: false });
  } else {
    run('zip', ['-r', ZIP_OUT, '.'], { cwd: PORTABLE, shell: false });
  }

  if (!existsSync(ZIP_OUT)) throw new Error('绿色版 zip 未生成');
  log(`绿色版: ${path.relative(ROOT, ZIP_OUT)}`);
}

function report() {
  for (const file of [SETUP_OUT, ZIP_OUT]) {
    const size = statSync(file).size;
    log(`${path.basename(file)}: ${(size / 1024 / 1024).toFixed(2)} MB`);
  }
  log('发布包内置：GUI 可执行文件、node 运行时、CLI 及依赖、Rust 原生模块、CLI-使用说明.md');
  log(`本轮临时目录（可手动删除）: ${path.relative(ROOT, STAGE)}`);
}

// ---- 主流程 ----
clean();
run('pnpm', ['build:cli']);
run('pnpm', ['--filter', '@bili/desktop', 'build']);
stageCli();
stageNode();
stageRuntimeFiles();
writeTauriPackageConfig();
buildInstaller();
buildPortable();
report();
rmSync(TAURI_PACKAGE_CONFIG, { force: true });
log('全部完成。');
