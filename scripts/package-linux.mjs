/**
 * 构建 Linux 发布包：deb / rpm 安装版 + tar.gz 便携版。
 * 必须在 Linux（WSL / Debian）上执行：node scripts/package-linux.mjs [架构...] [目标...]
 *
 * 用法（仓库根目录）：
 *   pnpm package:linux                                  # 当前架构 + 当前系统优先包类型
 *   pnpm package:linux -- --arch all --type all         # 全部架构 + 全部包类型
 *   pnpm package:linux -- --arch arm64 --type tgz       # arm64 便携版
 *   pnpm package:linux -- --arch i386,armhf             # 多架构
 *
 * 架构名与 Rust target / Debian multiarch 的映射见 ARCH_CONFIG。
 * 交叉编译需在 WSL 里先运行 setup-cross.sh <架构> 安装目标架构依赖。
 *
 * 产物：
 *   releases/bili-dl_<version>_linux_<arch>_setup.deb
 *   releases/bili-dl_<version>_linux_<arch>_setup.rpm
 *   releases/bili-dl_<version>_linux_<arch>_portable.tar.gz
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
import { currentArch, parseSelection, preferredType } from './lib/package-selection.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;

const RELEASES = path.join(ROOT, 'releases');
const DEPS_CACHE = path.join(ROOT, '.deps-cache');
// 容器内默认使用镜像预置源码；外部 Linux 构建可用 BILI_FFMPEG_SRC 指向自定义源码根目录。
const FFMPEG_SRC = process.env.BILI_FFMPEG_SRC || '/opt/ffmpeg-src';
const CLI_NAME = 'bili-dl';
const GUI_NAME = 'bili-desktop';
const DOC_NAME = 'CLI-USAGE.md';

/** 架构名 → Rust triple / Debian multiarch / 交叉工具。 */
const ARCH_CONFIG = {
  x64: {
    triple: 'x86_64-unknown-linux-gnu',
    pkgConfigDir: '/usr/share/pkgconfig:/usr/lib/x86_64-linux-gnu/pkgconfig',
    cc: null, cxx: null,
  },
  i386: {
    triple: 'i686-unknown-linux-gnu',
    pkgConfigDir: '/usr/lib/i386-linux-gnu/pkgconfig',
    cc: 'i686-linux-gnu-gcc', cxx: 'i686-linux-gnu-g++',
  },
  arm64: {
    triple: 'aarch64-unknown-linux-gnu',
    pkgConfigDir: '/usr/lib/aarch64-linux-gnu/pkgconfig',
    cc: 'aarch64-linux-gnu-gcc', cxx: 'aarch64-linux-gnu-g++',
  },
  armhf: {
    triple: 'armv7-unknown-linux-gnueabihf',
    pkgConfigDir: '/usr/lib/arm-linux-gnueabihf/pkgconfig',
    cc: 'arm-linux-gnueabihf-gcc', cxx: 'arm-linux-gnueabihf-g++',
  },
  riscv64: {
    triple: 'riscv64gc-unknown-linux-gnu',
    pkgConfigDir: '/usr/lib/riscv64-linux-gnu/pkgconfig',
    cc: 'riscv64-linux-gnu-gcc', cxx: 'riscv64-linux-gnu-g++',
  },
  loongarch64: {
    triple: 'loongarch64-unknown-linux-gnu',
    // Debian trixie 源无 loong64 索引，GUI 依赖由 sid loong64 源解析后解压到独立 sysroot
    pkgConfigDir: `${process.env.HOME}/loong64-sysroot/usr/lib/loongarch64-linux-gnu/pkgconfig:${process.env.HOME}/loong64-sysroot/usr/share/pkgconfig`,
    sysroot: `${process.env.HOME}/loong64-sysroot`,
    cc: 'loongarch64-linux-gnu-gcc', cxx: 'loongarch64-linux-gnu-g++',
    // webkit 依赖链需沿 DT_NEEDED 解析间接符号，并显式链接仅提供静态库的 flite 组件
    fliteLibs: ['flite', 'flite_cmulex', 'flite_usenglish', 'flite_cmu_us_awb',
      'flite_cmu_us_kal', 'flite_cmu_us_kal16', 'flite_cmu_us_rms', 'flite_cmu_us_slt',
      'flite_cmu_time_awb', 'flite_cmu_grapheme_lang', 'flite_cmu_grapheme_lex',
      'flite_cmu_indic_lang', 'flite_cmu_indic_lex'],
  },
};

const TARGETS = ['deb', 'rpm', 'tgz'];

function log(msg) {
  process.stdout.write(`[package-linux] ${msg}\n`);
}

/** 交叉编译环境变量：cargo 与 tauri 都会继承。 */
function crossEnv(cfg, { withFlite = true } = {}) {
  const env = { ...process.env };
  if (!cfg.cc) return env;
  const tripleU = cfg.triple.toUpperCase().replace(/-/g, '_');
  const tripleC = cfg.triple.replace(/-/g, '_');
  env[`CARGO_TARGET_${tripleU}_LINKER`] = cfg.cc;
  env[`CC_${tripleC}`] = cfg.cc;
  env[`CXX_${tripleC}`] = cfg.cxx;
  env.PKG_CONFIG_PATH = cfg.pkgConfigDir;
  env.PKG_CONFIG_ALLOW_CROSS = '1';
  if (cfg.sysroot) env.PKG_CONFIG_SYSROOT_DIR = cfg.sysroot;
  if (cfg.fliteLibs && withFlite) {
    const libDir = `${cfg.sysroot}/usr/lib/loongarch64-linux-gnu`;
    const flags = [
      `-Wl,-rpath-link,${libDir}`,
      '-Wl,--no-as-needed',
      `-L${libDir}`,
      ...cfg.fliteLibs.map((name) => `-l${name}`),
    ];
    env.RUSTFLAGS = `${env.RUSTFLAGS ?? ''} ${flags.map((f) => `-C link-arg=${f}`).join(' ')}`.trim();
  }
  return env;
}

function run(cmd, args, options = {}) {
  log(`执行: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, {
    cwd: options.cwd ?? ROOT,
    stdio: 'inherit',
    shell: options.shell ?? false,
    env: options.env ?? process.env,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`命令失败（退出码 ${r.status}）: ${cmd}`);
}

function stageRuntime(stage, cfg) {
  const runtime = path.join(stage, 'runtime');
  mkdirSync(runtime, { recursive: true });

  const cliSrc = path.join(ROOT, 'target', cfg.triple, 'release', CLI_NAME);
  if (!existsSync(cliSrc)) throw new Error(`找不到 Rust CLI: ${cliSrc}`);
  const cliDst = path.join(runtime, CLI_NAME);
  copyFileSync(cliSrc, cliDst);
  chmodSync(cliDst, 0o755);

  writeFileSync(
    path.join(runtime, 'bili-dl.json'),
    `${JSON.stringify({ name: 'bili-dl', version: VERSION, portable: true, runtime: 'rust', web: 'web' }, null, 2)}\n`,
  );
  copyFileSync(path.join(ROOT, 'docs', DOC_NAME), path.join(runtime, DOC_NAME));
  // 开源许可证：MPL-2.0 要求分发可执行文件时附带许可证全文；第三方声明随附。
  copyFileSync(path.join(ROOT, 'LICENSE'), path.join(runtime, 'LICENSE-MPL-2.0.txt'));
  copyFileSync(path.join(ROOT, 'THIRD_PARTY_NOTICES.md'), path.join(runtime, 'THIRD_PARTY_NOTICES.md'));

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

function buildDebRpm(stage, runtime, cfg, targets, env) {
  const config = writeTauriConfig(stage, runtime, targets);
  const configAbs = config.split(path.sep).join('/');
  const bundleRoot = path.join(ROOT, 'target', cfg.triple, 'release', 'bundle');
  // 构建前清掉同类型旧 bundle，避免 readdirSync 取到过期产物（同名包默认覆盖，
  // 不保留旧副本）。必须放在 tauri build 之前，否则新产物也会被一起删掉。
  for (const target of targets) {
    const dir = path.join(bundleRoot, target);
    if (!existsSync(dir)) continue;
    const ext = target === 'deb' ? '.deb' : '.rpm';
    for (const old of readdirSync(dir)) {
      if (old.endsWith(ext)) {
        rmSync(path.join(dir, old), { force: true });
        log(`清理旧 bundle: ${path.relative(ROOT, path.join(dir, old))}`);
      }
    }
  }
  try {
    run('pnpm', [
      '--filter', '@bili/desktop', 'tauri', 'build',
      '--bundles', targets.join(','), '--target', cfg.triple, '--config', configAbs,
    ], { env });
  } finally {
    rmSync(config, { force: true });
  }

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

/** src-tauri 下最新的源码/清单 mtime；用于判断缓存的 GUI 二进制是否已过期。 */
function guiSourceMtime() {
  const roots = [
    path.join(ROOT, 'apps/desktop/src-tauri/src'),
    path.join(ROOT, 'apps/desktop/src-tauri/Cargo.toml'),
    path.join(ROOT, 'apps/desktop/src-tauri/tauri.conf.json'),
    path.join(ROOT, 'crates'),
  ];
  let newest = 0;
  const walk = (p) => {
    if (!existsSync(p)) return;
    const st = statSync(p);
    if (st.isDirectory()) {
      for (const name of readdirSync(p)) walk(path.join(p, name));
    } else if (st.mtimeMs > newest) {
      newest = st.mtimeMs;
    }
  };
  for (const r of roots) walk(r);
  return newest;
}

function buildTgz(stage, runtime, cfg, arch) {
  const portable = path.join(stage, `bili-dl_${VERSION}_linux_${arch}`);
  cpSync(runtime, portable, { recursive: true, dereference: true });
  const guiSrc = path.join(ROOT, 'target', cfg.triple, 'release', GUI_NAME);
  // 纯 --type tgz 不会触发 tauri build；若缓存二进制早于 Rust 源码（例如刚改过
  // main.rs 的便携环境逻辑），直接复用会把旧逻辑打进包，必须重新 cargo build。
  const stale = existsSync(guiSrc) && statSync(guiSrc).mtimeMs < guiSourceMtime();
  if (!existsSync(guiSrc) || stale) {
    // 用带 flite 链接参数的 crossEnv，确保 webkit 依赖链的间接符号能解析。
    log(`${stale ? 'GUI 二进制已过期，重新' : 'GUI 未构建，'}cargo 构建: ${cfg.triple}`);
    run('cargo', ['build', '-p', 'bili-desktop', '--release', '--target', cfg.triple],
      { env: crossEnv(cfg) });
  }
  if (!existsSync(guiSrc)) throw new Error(`找不到 GUI 可执行文件: ${guiSrc}`);
  copyFileSync(guiSrc, path.join(portable, GUI_NAME));
  chmodSync(path.join(portable, GUI_NAME), 0o755);

  // 仅 tar.gz 走自包含路线：内置裁剪版 FFmpeg（构建镜像预置源码，产物按架构缓存）。
  const ffmpegOut = path.join(DEPS_CACHE, `ffmpeg-linux-${arch}`);
  const ffmpegBin = path.join(ffmpegOut, 'out', 'bin', 'ffmpeg');
  const ffmpegLicense = path.join(ffmpegOut, 'out', 'bin', 'FFMPEG-LICENSE.txt');
  run('bash', ['scripts/ffmpeg-build-linux.sh', arch, FFMPEG_SRC, ffmpegOut]);
  if (!existsSync(ffmpegBin)) throw new Error(`找不到裁剪版 FFmpeg: ${ffmpegBin}`);
  if (!existsSync(ffmpegLicense)) throw new Error(`找不到 FFmpeg 许可证: ${ffmpegLicense}`);
  copyFileSync(ffmpegBin, path.join(portable, 'ffmpeg'));
  chmodSync(path.join(portable, 'ffmpeg'), 0o755);
  copyFileSync(ffmpegLicense, path.join(portable, 'FFMPEG-LICENSE.txt'));
  log(`内置裁剪版 FFmpeg: ${path.relative(ROOT, ffmpegBin)}`);

  // 仅 tar.gz 收集运行依赖闭包；deb/rpm 与 loong 手工脚本只复制白名单文件，不带 lib/share。
  run('bash', ['scripts/container/linux/collect-runtime-deps.sh', arch, portable]);

  const tgz = path.join(RELEASES, `bili-dl_${VERSION}_linux_${arch}_portable.tar.gz`);
  if (existsSync(tgz)) {
    log(`覆盖已有产物: ${path.basename(tgz)}`);
    rmSync(tgz, { force: true });
  }
  run('tar', ['-czf', tgz, '-C', stage, path.basename(portable)]);
  if (!existsSync(tgz)) throw new Error('tar.gz 便携版未生成');
  return tgz;
}

// ---- 参数解析 ----
// 不填时：当前架构 + 当前系统最优先支持的包类型（Debian → deb，Fedora → rpm）。
const preferred = preferredType('linux');
const defaultType = preferred === 'portable' ? 'tgz' : preferred;
const detectedArch = currentArch('linux');
const selection = parseSelection(process.argv.slice(2).filter((a) => a !== '--'), {
  archValues: Object.keys(ARCH_CONFIG),
  typeValues: TARGETS,
  typeAliases: {
    installer: defaultType === 'tgz' ? 'deb' : defaultType,
    setup: defaultType === 'tgz' ? 'deb' : defaultType,
    portable: 'tgz',
  },
  defaultArch: detectedArch in ARCH_CONFIG ? detectedArch : 'x64',
  defaultType,
});
if (selection.rest.length) throw new Error(`未知参数: ${selection.rest.join(', ')}`);
const selectedArchs = selection.archs.includes('all') ? Object.keys(ARCH_CONFIG) : selection.archs;
const selectedTargets = selection.types.includes('all') ? TARGETS : selection.types;

if (process.platform !== 'linux') {
  throw new Error('Linux 发布包必须在 Linux（如 WSL）上构建');
}

mkdirSync(RELEASES, { recursive: true });

const results = [];
for (const arch of selectedArchs) {
  const cfg = ARCH_CONFIG[arch];
  const env = crossEnv(cfg);
  const stage = path.join(RELEASES, `.stage-linux-${VERSION}-${arch}-${Date.now()}`);
  mkdirSync(stage, { recursive: true });
  log(`\n[${arch}] 开始构建（target ${cfg.triple}）`);
  try {
    run('pnpm', ['--filter', '@bili/desktop', 'build']);
    run('rustup', ['target', 'add', cfg.triple]);
    // CLI 不依赖 GUI 库：构建时排除 flite 链接参数，避免引入 webkit 传递依赖
    const cliEnv = crossEnv(cfg, { withFlite: false });
    run('cargo', ['build', '-p', 'bili-cli', '--release', '--target', cfg.triple], { env: cliEnv });

    const runtime = stageRuntime(stage, cfg);

    const pkgTargets = selectedTargets.filter((t) => t !== 'tgz');
    if (pkgTargets.length) {
      const built = buildDebRpm(stage, runtime, cfg, pkgTargets, env);
      for (const { target, src } of built) {
        const ext = target === 'deb' ? '.deb' : '.rpm';
        const dest = path.join(RELEASES, `bili-dl_${VERSION}_linux_${arch}_setup${ext}`);
        if (existsSync(dest)) {
          log(`覆盖已有产物: ${path.basename(dest)}`);
          rmSync(dest, { force: true });
        }
        copyFileSync(src, dest);
        results.push({ arch, file: dest });
        log(`[${arch}] 安装版: ${path.relative(ROOT, dest)}`);
      }
    }

    if (selectedTargets.includes('tgz')) {
      const tgz = buildTgz(stage, runtime, cfg, arch);
      results.push({ arch, file: tgz });
      log(`[${arch}] 便携版: ${path.relative(ROOT, tgz)}`);
    }
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

log('--- 发布结果 ---');
for (const { file } of results) {
  log(`${path.basename(file)}: ${(statSync(file).size / 1024 / 1024).toFixed(2)} MB`);
}
log('全部完成。');
