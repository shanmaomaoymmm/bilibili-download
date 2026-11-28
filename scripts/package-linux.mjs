/**
 * 构建 Linux 发布包：deb / rpm 安装版 + tgz 便携版。
 * 必须在 Linux（WSL / Ubuntu）上执行：node scripts/package-linux.mjs
 *
 * 用法：
 *   node scripts/package-linux.mjs            # 全部：deb + rpm + tgz
 *   node scripts/package-linux.mjs deb tgz    # 只打指定目标
 *
 * 产物（releases/）：
 *   bili-dl_<version>_linux_x64_setup.deb
 *   bili-dl_<version>_linux_x64_setup.rpm
 *   bili-dl_<version>_linux_x64_portable.tgz
 *
 * 每个包含 GUI、Rust CLI、Web 前端、bili-dl.json 标记与 CLI-USAGE.md，无需 Node.js。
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

const RELEASES = path.join(ROOT, 'releases');
const CLI_NAME = 'bili-dl';
const GUI_NAME = 'bili-desktop';
const DOC_NAME = 'CLI-USAGE.md';
const TRIPLE = 'x86_64-unknown-linux-gnu';

function log(msg) {
  process.stdout.write(`[package-linux] ${msg}\n`);
}

function run(cmd, args, options = {}) {
  log(`执行: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, {
    cwd: options.cwd ?? ROOT,
    stdio: 'inherit',
    shell: options.shell ?? false,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`命令失败（退出码 ${r.status}）: ${cmd}`);
}

function stageRuntime(stage) {
  const runtime = path.join(stage, 'runtime');
  mkdirSync(runtime, { recursive: true });

  const cliSrc = path.join(ROOT, 'target', TRIPLE, 'release', CLI_NAME);
  if (!existsSync(cliSrc)) throw new Error(`找不到 Rust CLI: ${cliSrc}`);
  const cliDst = path.join(runtime, CLI_NAME);
  copyFileSync(cliSrc, cliDst);
  chmodSync(cliDst, 0o755);

  writeFileSync(
    path.join(runtime, 'bili-dl.json'),
    `${JSON.stringify({ name: 'bili-dl', version: VERSION, portable: true, runtime: 'rust', web: 'web' }, null, 2)}\n`,
  );
  copyFileSync(path.join(ROOT, 'docs', DOC_NAME), path.join(runtime, DOC_NAME));

  const webSrc = path.join(ROOT, 'apps', 'desktop', 'dist');
  if (!existsSync(path.join(webSrc, 'index.html'))) {
    throw new Error(`找不到 Web 前端资源: ${webSrc}`);
  }
  cpSync(webSrc, path.join(runtime, 'web'), { recursive: true, dereference: true });
  log(`内置 CLI / Web 前端: ${path.relative(ROOT, cliDst)}`);
  return runtime;
}

function writeTauriConfig(stage, runtime, targets) {
  const runtimeAbs = runtime.split(path.sep).join('/');
  const config = path.join(stage, 'tauri-package.json');
  writeFileSync(config, `${JSON.stringify({
    bundle: {
      active: true,
      targets,
      resources: { [`${runtimeAbs}/`]: '' },
    },
  }, null, 2)}\n`);
  return config;
}

function buildDebRpm(stage, runtime, targets) {
  const config = writeTauriConfig(stage, runtime, targets);
  const configAbs = config.split(path.sep).join('/');
  try {
    run('pnpm', [
      '--filter', '@bili/desktop', 'tauri', 'build',
      '--bundles', targets.join(','), '--target', TRIPLE, '--config', configAbs,
    ]);
  } finally {
    rmSync(config, { force: true });
  }

  const bundleRoot = path.join(ROOT, 'target', TRIPLE, 'release', 'bundle');
  const built = [];
  for (const target of targets) {
    const dir = path.join(bundleRoot, target);
    if (!existsSync(dir)) throw new Error(`未找到 ${target} 产物目录: ${dir}`);
    const ext = target === 'deb' ? '.deb' : '.rpm';
    const file = readdirSync(dir).find((f) => f.endsWith(ext));
    if (!file) throw new Error(`未在 ${dir} 找到 ${ext} 安装包`);
    built.push({ target, src: path.join(dir, file) });
  }
  return built;
}

function buildTgz(stage, runtime) {
  const portable = path.join(stage, `bili-dl_${VERSION}_linux_x64`);
  cpSync(runtime, portable, { recursive: true, dereference: true });
  const guiSrc = path.join(ROOT, 'target', TRIPLE, 'release', GUI_NAME);
  if (!existsSync(guiSrc)) throw new Error(`找不到 GUI 可执行文件: ${guiSrc}`);
  copyFileSync(guiSrc, path.join(portable, GUI_NAME));
  chmodSync(path.join(portable, GUI_NAME), 0o755);

  const tgz = path.join(RELEASES, `bili-dl_${VERSION}_linux_x64_portable.tgz`);
  run('tar', ['-czf', tgz, '-C', stage, path.basename(portable)]);
  if (!existsSync(tgz)) throw new Error('tgz 便携版未生成');
  return tgz;
}

const ALL = ['deb', 'rpm', 'tgz'];
const requested = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const targets = requested.length ? requested : ALL;
const invalid = targets.filter((t) => !ALL.includes(t));
if (invalid.length) throw new Error(`未知目标: ${invalid.join(', ')}；可用: ${ALL.join(', ')}`);

if (process.platform !== 'linux') {
  throw new Error('Linux 发布包必须在 Linux（如 WSL）上构建');
}

mkdirSync(RELEASES, { recursive: true });
const stage = path.join(RELEASES, `.stage-linux-${VERSION}-${Date.now()}`);
mkdirSync(stage, { recursive: true });

const results = [];
try {
  log(`构建前端与 CLI（target ${TRIPLE}）…`);
  run('pnpm', ['--filter', '@bili/desktop', 'build']);
  run('rustup', ['target', 'add', TRIPLE]);
  run('cargo', ['build', '-p', 'bili-cli', '--release', '--target', TRIPLE]);

  const runtime = stageRuntime(stage);

  const pkgTargets = targets.filter((t) => t !== 'tgz');
  if (pkgTargets.length) {
    const built = buildDebRpm(stage, runtime, pkgTargets);
    for (const { target, src } of built) {
      const ext = target === 'deb' ? '.deb' : '.rpm';
      const dest = path.join(RELEASES, `bili-dl_${VERSION}_linux_x64_setup${ext}`);
      copyFileSync(src, dest);
      results.push(dest);
      log(`安装版: ${path.relative(ROOT, dest)}`);
    }
  }

  if (targets.includes('tgz')) {
    const tgz = buildTgz(stage, runtime);
    results.push(tgz);
    log(`便携版: ${path.relative(ROOT, tgz)}`);
  }

  log('--- 发布结果 ---');
  for (const f of results) {
    log(`${path.basename(f)}: ${(statSync(f).size / 1024 / 1024).toFixed(2)} MB`);
  }
  log('全部完成。');
} finally {
  rmSync(stage, { recursive: true, force: true });
}
