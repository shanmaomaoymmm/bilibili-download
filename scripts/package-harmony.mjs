/**
 * 鸿蒙电脑（HarmonyOS 2in1 / aarch64）一键打包脚本。
 *
 * 默认目标：鸿蒙电脑（module.json5 的 deviceTypes 含 2in1），arm64 原生库，
 * release 模式的未签名 HAP（开发调试可直接安装；上架/真机分发加 --sign）。
 *
 * 用法（仓库根目录）：
 *   node scripts/package-harmony.mjs                   # arm64 / release / HAP
 *   node scripts/package-harmony.mjs --type app        # 打 .app（应用市场分发）
 *   node scripts/package-harmony.mjs --sign            # 用环境变量里的签名材料签名
 *   node scripts/package-harmony.mjs --arch x86_64     # 模拟器 x86_64
 *   node scripts/package-harmony.mjs --build-mode debug  # 调试包：CDP + 页面调试面板
 *   node scripts/package-harmony.mjs --web-debug --debug-panel
 *                                                # release 包临时打开调试（排障用）
 *   node scripts/package-harmony.mjs --dry-run         # 只打印计划，不写文件
 *
 * 签名材料通过环境变量提供（DevEco 自动签名导出的材料即可）：
 *   HARMONY_SIGN_STORE_FILE      .p12 证书库
 *   HARMONY_SIGN_STORE_PASSWORD  证书库密码
 *   HARMONY_SIGN_KEY_ALIAS       别名
 *   HARMONY_SIGN_KEY_PASSWORD    别名密码
 *   HARMONY_SIGN_CERT            .cer 证书
 *   HARMONY_SIGN_PROFILE         .p7b 授权文件
 *   HARMONY_SIGN_ALG             可选，默认 SHA256withECDSA
 *
 * 产物：releases/bili-dl_<version>_harmony_pc_<arch>_<mode>_<signed|unsigned>.hap
 */
import {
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
const HARMONY = path.join(ROOT, 'apps', 'harmony');
const WEB_SRC = path.join(ROOT, 'apps', 'desktop', 'dist');
const WEB_DEST = path.join(HARMONY, 'entry', 'src', 'main', 'resources', 'rawfile', 'www');
const RELEASES = path.join(ROOT, 'releases');
const VERSION = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const DEBUG_CONFIG = path.join(HARMONY, 'entry', 'src', 'main', 'ets', 'service', 'DebugConfig.ets');

/** 鸿蒙电脑为 ARM64；x86_64 仅用于模拟器。 */
const ARCHES = {
  arm64: { triple: 'aarch64-unknown-linux-ohos', libs: 'arm64-v8a' },
  x86_64: { triple: 'x86_64-unknown-linux-ohos', libs: 'x86_64' },
};

function log(msg) {
  process.stdout.write(`[harmony] ${msg}\n`);
}

function fail(msg) {
  throw new Error(msg);
}

function usage() {
  process.stdout.write(`鸿蒙电脑打包脚本

  node scripts/package-harmony.mjs [选项]

选项：
  --tools <dir>       命令行工具根目录（不传则自动探测 DevEco Studio / 命令行工具）
  --arch arm64|x86_64 目标架构，默认 arm64（鸿蒙电脑）
  --build-mode release|debug  构建模式，默认 release；debug 自动开启 CDP 与调试面板
  --type hap|app      产物类型，默认 hap；app 用于应用市场分发
  --sign              使用签名材料（见文件头环境变量说明）
  --skip-native       跳过 Rust NAPI 构建（已有 libbili_native.so 时使用）
  --skip-web          不同步桌面端 dist 到鸿蒙 rawfile/www
  --install-target    缺少 OHOS Rust target 时自动安装（默认行为，保留兼容）
  --no-install-target 不自动安装 OHOS Rust target
  --web-debug         release 包也开启 WebView/CDP 调试（排障用，默认关闭）
  --debug-panel       release 包也显示页面调试面板（排障用，默认关闭）
  --dry-run           只打印执行计划，不修改任何文件
  --help              显示本帮助
`);
}

// ---------------------------------------------------------------------------
// 参数解析
// ---------------------------------------------------------------------------
const opts = {
  tools: process.env.BILI_HARMONY_TOOLS || process.env.COMMAND_LINE_TOOLS_HOME || '',
  toolsExplicit: false,
  arch: 'arm64',
  buildMode: 'release',
  type: 'hap',
  sign: false,
  skipNative: false,
  skipWeb: false,
  installTarget: true,
  webDebug: false,
  debugPanel: false,
  dryRun: false,
};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 1) {
  const a = argv[i];
  // pnpm run xxx -- --dry-run 会把分隔符原样传进来，忽略它。
  if (a === '--') continue;
  if (a === '--help' || a === '-h') {
    usage();
    process.exit(0);
  } else if (a === '--sign') opts.sign = true;
  else if (a === '--skip-native') opts.skipNative = true;
  else if (a === '--skip-web') opts.skipWeb = true;
  else if (a === '--install-target') opts.installTarget = true;
  else if (a === '--no-install-target') opts.installTarget = false;
  else if (a === '--web-debug') opts.webDebug = true;
  else if (a === '--debug-panel') opts.debugPanel = true;
  else if (a === '--debug') opts.buildMode = 'debug';
  else if (a === '--dry-run') opts.dryRun = true;
  else if (['--tools', '--arch', '--build-mode', '--type'].includes(a)) {
    const value = argv[++i];
    if (!value || value.startsWith('--')) fail(`${a} 缺少参数值`);
    if (a === '--tools') {
      opts.tools = value;
      opts.toolsExplicit = true;
    } else if (a === '--arch') opts.arch = value;
    else if (a === '--build-mode') opts.buildMode = value;
    else if (a === '--type') opts.type = value;
  } else {
    fail(`未知参数：${a}（用 --help 查看用法）`);
  }
}
if (!ARCHES[opts.arch]) fail(`不支持的架构：${opts.arch}（可选 arm64 / x86_64）`);
if (!['release', 'debug'].includes(opts.buildMode)) fail(`不支持的构建模式：${opts.buildMode}`);
if (!['hap', 'app'].includes(opts.type)) fail(`不支持的产物类型：${opts.type}`);
const arch = ARCHES[opts.arch];

// ---------------------------------------------------------------------------
// 工具链定位
// ---------------------------------------------------------------------------
/**
 * 命令行工具有两种常见布局：
 *   1. 独立 command-line-tools：<root>/tool/node、<root>/hvigor、<root>/sdk
 *   2. DevEco Studio：<DevEco>/tools/node、<DevEco>/tools/hvigor、<DevEco>/sdk
 * 新机器不该依赖某个 developer 的绝对路径，这里按 env → 常见安装目录依次探测。
 */
function toolLayout(rootInput) {
  const root = path.resolve(rootInput);
  const nodeCandidates = [
    path.join(root, 'tool', 'node', process.platform === 'win32' ? 'node.exe' : 'bin/node'),
    path.join(root, 'node', process.platform === 'win32' ? 'node.exe' : 'bin/node'),
    path.join(root, 'bin', 'node'),
  ];
  const hvigorCandidates = [
    path.join(root, 'hvigor', 'bin', 'hvigorw.js'),
    path.join(root, 'tools', 'hvigor', 'bin', 'hvigorw.js'),
  ];
  const sdkCandidates = [
    process.env.DEVECO_SDK_HOME,
    process.env.OHOS_SDK_HOME,
    path.join(root, 'sdk'),
    path.join(root, '..', 'sdk'),
    path.join(root, '..', '..', 'sdk'),
  ].filter(Boolean);
  const node = nodeCandidates.find((p) => existsSync(p));
  const hvigor = hvigorCandidates.find((p) => existsSync(p));
  const sdk = sdkCandidates.find((p) => existsSync(p));
  return node && hvigor && sdk ? { root, node, hvigor, sdk } : null;
}

function discoverTools() {
  const candidates = [];
  const push = (p) => { if (p && !candidates.includes(p)) candidates.push(p); };
  push(opts.tools);
  if (process.platform === 'win32') {
    const pf = process.env.ProgramFiles ?? 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)';
    const local = process.env.LOCALAPPDATA ?? path.join(process.env.USERPROFILE ?? '', 'AppData', 'Local');
    for (const base of [pf, pf86, path.join(local, 'Programs')]) {
      push(path.join(base, 'Huawei', 'DevEco Studio', 'tools'));
      push(path.join(base, 'Huawei', 'DevEco Studio'));
    }
    // 兼容本项目早期在本机手工安装的 command-line-tools；不作为默认硬编码路径。
    push(path.join(process.env.USERPROFILE ?? 'C:\\Users', 'command-line-tools'));
  } else {
    push('/opt/huawei/DevEco Studio/tools');
    push('/opt/huawei/DevEco Studio');
    push(path.join(process.env.HOME ?? '', 'command-line-tools'));
  }
  for (const candidate of candidates) {
    const layout = toolLayout(candidate);
    if (layout) return layout;
  }
  fail(
    '未找到鸿蒙命令行工具。请安装 DevEco Studio / command-line-tools，或用 --tools <dir> / BILI_HARMONY_TOOLS 指定根目录。'
    + ` 已探测: ${candidates.join(' | ') || '(无)'}`,
  );
}

const LAYOUT = opts.toolsExplicit ? toolLayout(opts.tools) : discoverTools();
if (!LAYOUT) {
  fail(`--tools ${opts.tools} 不是完整的鸿蒙工具根目录（需包含 node、hvigor 与 sdk）`);
}
const TOOLS = LAYOUT.root;
const NODE_EXE = LAYOUT.node;
const HVIGORW = LAYOUT.hvigor;
const SDK_ROOT = LAYOUT.sdk;
const NODE_HOME = path.dirname(NODE_EXE);

function findOhosSdk() {
  if (existsSync(path.join(SDK_ROOT, 'default', 'openharmony'))) {
    return path.join(SDK_ROOT, 'default', 'openharmony');
  }
  if (existsSync(SDK_ROOT)) {
    for (const name of readdirSync(SDK_ROOT)) {
      const candidate = path.join(SDK_ROOT, name, 'openharmony');
      if (existsSync(candidate)) return candidate;
    }
  }
  fail(`找不到 HarmonyOS SDK：${SDK_ROOT}（应包含 default/openharmony）`);
}
const OHOS_SDK = findOhosSdk();
const NDK = path.join(OHOS_SDK, 'native');
const SYSROOT = path.join(NDK, 'sysroot');
const HDC = path.join(OHOS_SDK, 'toolchains', process.platform === 'win32' ? 'hdc.exe' : 'hdc');

function run(cmd, args, options = {}) {
  const label = `${cmd} ${args.join(' ')}`;
  if (opts.dryRun) {
    log(`[dry-run] ${options.cwd ? `(cd ${options.cwd}) ` : ''}${label}`);
    return;
  }
  log(`执行：${label}`);
  const r = spawnSync(cmd, args, {
    cwd: options.cwd ?? ROOT,
    env: { ...process.env, ...(options.env ?? {}) },
    stdio: 'inherit',
    shell: false,
  });
  if (r.error) throw r.error;
  if (r.status !== 0) fail(`命令失败（退出码 ${r.status}）：${cmd}`);
}

function requireFile(file, hint) {
  if (!existsSync(file)) fail(`${hint}不存在：${file}`);
  return file;
}

requireFile(NODE_EXE, '命令行工具自带 Node');
requireFile(HVIGORW, 'hvigorw.js');
requireFile(path.join(NDK, 'llvm', 'bin', process.platform === 'win32' ? 'clang.exe' : 'clang'), 'OHOS NDK clang');
requireFile(path.join(NDK, 'llvm', 'bin', process.platform === 'win32' ? 'llvm-ar.exe' : 'llvm-ar'), 'OHOS NDK llvm-ar');
requireFile(SYSROOT, 'OHOS NDK sysroot');

/** Windows 下 RUSTFLAGS 是空格分隔的字符串，含空格的 sysroot 会被切断；换成 8.3 短路径。 */
function shortPath(p) {
  if (process.platform !== 'win32' || !/\s/.test(p)) return p;
  const r = spawnSync('cmd.exe', ['/c', `for %I in ("${p}") do @echo %~sI`], {
    encoding: 'utf8', shell: false,
  });
  const short = String(r.stdout ?? '').trim().split(/\r?\n/).pop()?.trim() ?? '';
  return short && existsSync(short) ? short : p;
}
const SYSROOT_ARG = shortPath(SYSROOT);

// 鸿蒙电脑对应 2in1；配置缺失时给出提示，不擅自改用户源码。
const moduleConfig = readFileSync(path.join(HARMONY, 'entry', 'src', 'main', 'module.json5'), 'utf8');
if (!/"2in1"/.test(moduleConfig)) {
  log('警告：entry/module.json5 的 deviceTypes 未包含 2in1，产物可能无法安装到鸿蒙电脑。');
}

log(`命令行工具：${TOOLS}`);
log(`HarmonyOS SDK：${OHOS_SDK}`);
log(`目标设备：鸿蒙电脑（2in1）/${opts.arch} · ${opts.buildMode} · ${opts.type.toUpperCase()}`);

// ---------------------------------------------------------------------------
// 1. 同步桌面端前端（单文件内联，resource://rawfile 下相对路径会被 CORS 拦截）
// ---------------------------------------------------------------------------
function listFiles(base, dir = '', out = []) {
  for (const entry of readdirSync(path.join(base, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) listFiles(base, rel, out);
    else out.push(rel);
  }
  return out;
}

function ensureFrontend() {
  if (existsSync(path.join(WEB_SRC, 'index.html'))) return;
  if (opts.dryRun) {
    log('[dry-run] 桌面端 dist 缺失，将自动执行 pnpm install + pnpm --filter @bili/desktop build');
    return;
  }
  log('桌面端 dist 缺失，自动构建前端');
  run('pnpm', ['install', '--frozen-lockfile']);
  run('pnpm', ['--filter', '@bili/desktop', 'build']);
}

function syncWeb() {
  ensureFrontend();
  requireFile(path.join(WEB_SRC, 'index.html'), '桌面端 dist');
  requireFile(path.join(WEB_DEST, 'tauri-bridge.js'), '鸿蒙端 tauri-bridge.js');
  const assets = path.join(WEB_SRC, 'assets');
  const css = readdirSync(assets).find((f) => f.endsWith('.css'));
  const js = readdirSync(assets).find((f) => f.endsWith('.js'));
  if (!css || !js) fail(`桌面端 dist/assets 缺少 CSS 或 JS：${assets}`);
  const bridge = readFileSync(path.join(WEB_DEST, 'tauri-bridge.js'), 'utf8');
  const html =
    '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8" />' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />' +
    '<title>Bilibili Downloader</title>' +
    `<style>${readFileSync(path.join(assets, css), 'utf8')}</style>` +
    `<script>${bridge}</script>` +
    `<script type="module">${readFileSync(path.join(assets, js), 'utf8')}</script></head>` +
    '<body><div id="app"></div></body></html>';
  if (opts.dryRun) {
    log(`[dry-run] 同步 dist → ${WEB_DEST}，重建内联 index.html 与 remote/ 资源清单`);
    return;
  }
  rmSync(path.join(WEB_DEST, 'assets'), { recursive: true, force: true });
  cpSync(assets, path.join(WEB_DEST, 'assets'), { recursive: true });
  // Web 远程模式需要原始 dist（非内联）；同步生成 manifest，避免新克隆缺少 remote/。
  const remote = path.join(WEB_DEST, 'remote');
  rmSync(remote, { recursive: true, force: true });
  cpSync(WEB_SRC, remote, { recursive: true });
  const files = listFiles(WEB_SRC);
  writeFileSync(path.join(remote, 'files.json'), `${JSON.stringify(files)}\n`, 'utf8');
  writeFileSync(path.join(WEB_DEST, 'index.html'), html, 'utf8');
  log(`已同步前端：${path.relative(ROOT, WEB_DEST)}/index.html（${(html.length / 1024).toFixed(0)} KiB），remote/ ${files.length} 个文件`);
}
if (!opts.skipWeb) syncWeb();
else log('跳过前端同步（--skip-web）');

// ---------------------------------------------------------------------------
// 2. 构建 Rust NAPI（aarch64-unknown-linux-ohos）
// ---------------------------------------------------------------------------
function buildNative() {
  const target = arch.triple;
  const linker = path.join(NDK, 'llvm', 'bin', process.platform === 'win32' ? 'clang.exe' : 'clang');
  const ar = path.join(NDK, 'llvm', 'bin', process.platform === 'win32' ? 'llvm-ar.exe' : 'llvm-ar');
  const env = {
    OHOS_NDK_HOME: NDK,
    DEVECO_SDK_HOME: SDK_ROOT,
    DEVECO_NODE_HOME: NODE_HOME,
    [`CARGO_TARGET_${target.toUpperCase().replace(/-/g, '_')}_LINKER`]: linker,
    [`CC_${target.replace(/-/g, '_')}`]: linker,
    [`AR_${target.replace(/-/g, '_')}`]: ar,
    RUSTFLAGS: `-C link-arg=--target=${target} -C link-arg=--sysroot=${SYSROOT_ARG} -C link-arg=-fuse-ld=lld`,
  };
  if (SYSROOT_ARG !== SYSROOT) {
    log(`sysroot 含空格，已改用 8.3 短路径: ${SYSROOT_ARG}`);
  }
  if (!opts.dryRun) {
    const installed = spawnSync('rustup', ['target', 'list', '--installed'], { encoding: 'utf8' });
    if (installed.status === 0 && !installed.stdout.split(/\s+/).includes(target)) {
      if (!opts.installTarget) {
        fail(`缺少 Rust target ${target}，请先执行：rustup target add ${target}（或用 --install-target）`);
      }
      run('rustup', ['target', 'add', target]);
    }
  } else {
    log(`[dry-run] 检查 Rust target ${target}`);
  }
  run('cargo', ['build', '-p', 'bili-native', '--release', '--target', target], { env });

  const so = path.join(ROOT, 'target', target, 'release', 'libbili_native.so');
  const dest = path.join(HARMONY, 'entry', 'libs', arch.libs, 'libbili_native.so');
  if (opts.dryRun) {
    log(`[dry-run] 复制 ${path.relative(ROOT, so)} → ${path.relative(ROOT, dest)}`);
    return;
  }
  requireFile(so, 'NAPI 产物');
  mkdirSync(path.dirname(dest), { recursive: true });
  copyFileSync(so, dest);
  log(`已安装原生库：${path.relative(ROOT, dest)}（${(statSync(dest).size / 1024 / 1024).toFixed(1)} MiB）`);
}
if (!opts.skipNative) buildNative();
else {
  log('跳过 NAPI 构建（--skip-native）');
  const so = path.join(HARMONY, 'entry', 'libs', arch.libs, 'libbili_native.so');
  if (!opts.dryRun && !existsSync(so)) {
    log(`警告：${path.relative(ROOT, so)} 不存在，产物将缺少原生库`);
  }
}

// ---------------------------------------------------------------------------
// 3. 签名配置（可选）：临时注入 build-profile.json5，构建后原样恢复
// ---------------------------------------------------------------------------
const PROFILE_FILE = path.join(HARMONY, 'build-profile.json5');
let originalProfile = null;

function injectSigning() {
  const keys = {
    storeFile: 'HARMONY_SIGN_STORE_FILE',
    storePassword: 'HARMONY_SIGN_STORE_PASSWORD',
    keyAlias: 'HARMONY_SIGN_KEY_ALIAS',
    keyPassword: 'HARMONY_SIGN_KEY_PASSWORD',
    certpath: 'HARMONY_SIGN_CERT',
    profile: 'HARMONY_SIGN_PROFILE',
  };
  const material = {};
  for (const [field, envName] of Object.entries(keys)) {
    const value = process.env[envName];
    if (!value) fail(`--sign 需要环境变量 ${envName}`);
    material[field] = value;
  }
  material.signAlg = process.env.HARMONY_SIGN_ALG || 'SHA256withECDSA';
  const signing = [{ name: 'default', type: 'HarmonyOS', material }];
  originalProfile = readFileSync(PROFILE_FILE, 'utf8');
  const next = originalProfile.replace(/("signingConfigs"\s*:\s*)\[[^\]]*\]/, `$1${JSON.stringify(signing)}`);
  if (next === originalProfile) fail(`无法在 ${PROFILE_FILE} 中定位 signingConfigs`);
  if (opts.dryRun) {
    log('[dry-run] 临时注入签名配置（构建后恢复原文件）');
  } else {
    writeFileSync(PROFILE_FILE, next, 'utf8');
    log(`已临时注入签名配置：${path.relative(ROOT, PROFILE_FILE)}`);
  }
}
if (opts.sign) injectSigning();

// ---------------------------------------------------------------------------
// 3b. 调试开关：debug 模式由 BuildProfile.DEBUG 控制；release 下可通过参数临时打开。
// ---------------------------------------------------------------------------
let originalDebugConfig = null;

function injectDebugFlags() {
  if (!opts.webDebug && !opts.debugPanel) return;
  originalDebugConfig = readFileSync(DEBUG_CONFIG, 'utf8');
  let next = originalDebugConfig;
  if (opts.webDebug) {
    next = next.replace('const FORCE_WEB_DEBUG: boolean = false;', 'const FORCE_WEB_DEBUG: boolean = true;');
  }
  if (opts.debugPanel) {
    next = next.replace('const FORCE_PANEL: boolean = false;', 'const FORCE_PANEL: boolean = true;');
  }
  if (next === originalDebugConfig) fail(`无法在 ${DEBUG_CONFIG} 中定位调试开关常量`);
  if (opts.dryRun) {
    log('[dry-run] 临时注入调试开关（构建后恢复原文件）');
  } else {
    writeFileSync(DEBUG_CONFIG, next, 'utf8');
    log(`已临时开启调试开关：web-debug=${opts.webDebug}，debug-panel=${opts.debugPanel}`);
  }
}
injectDebugFlags();

// ---------------------------------------------------------------------------
// 4. hvigor 打包
// ---------------------------------------------------------------------------
function buildHap() {
  const task = opts.type === 'app' ? 'assembleApp' : 'assembleHap';
  const env = {
    DEVECO_SDK_HOME: SDK_ROOT,
    DEVECO_NODE_HOME: NODE_HOME,
    NODE_HOME: NODE_HOME,
    OHOS_SDK_HOME: OHOS_SDK,
  };
  run(
    NODE_EXE,
    [HVIGORW, '--mode', 'module', '-p', 'product=default', '-p', `buildMode=${opts.buildMode}`, task, '--no-daemon'],
    { cwd: HARMONY, env },
  );
}

function collectArtifact() {
  if (opts.dryRun) {
    log(`[dry-run] 搜索 ${path.relative(ROOT, HARMONY)}/{entry/,}build/**/*.${opts.type} 并复制到 releases/`);
    return;
  }
  const ext = opts.type;
  const found = [];
  const walk = (dir) => {
    if (!existsSync(dir)) return;
    for (const name of readdirSync(dir)) {
      const p = path.join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith(`.${ext}`) && !name.includes('ohosTest')) found.push(p);
    }
  };
  // HAP 在模块级 build/ 下，APP（assembleApp）在应用级 build/ 下，两处都找。
  walk(path.join(HARMONY, 'entry', 'build'));
  walk(path.join(HARMONY, 'build'));
  if (!found.length) fail(`未找到 ${ext} 产物，请检查 hvigor 构建日志`);
  found.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  mkdirSync(RELEASES, { recursive: true });
  const out = path.join(
    RELEASES,
    `bili-dl_${VERSION}_harmony_pc_${opts.arch}_${opts.buildMode}_${opts.sign ? 'signed' : 'unsigned'}.${ext}`,
  );
  copyFileSync(found[0], out);
  log(`产物：${path.relative(ROOT, out)}（${(statSync(out).size / 1024 / 1024).toFixed(1)} MiB）`);
  log(`安装到鸿蒙电脑：${HDC} -t <设备ID> app install -r "${out}"`);
}

try {
  buildHap();
  collectArtifact();
} finally {
  if (originalProfile !== null && !opts.dryRun) {
    writeFileSync(PROFILE_FILE, originalProfile, 'utf8');
    log('已恢复 build-profile.json5 原始签名配置');
  }
  if (originalDebugConfig !== null && !opts.dryRun) {
    writeFileSync(DEBUG_CONFIG, originalDebugConfig, 'utf8');
    log('已恢复 DebugConfig.ets 原始调试开关');
  }
}
log('鸿蒙电脑打包流程结束');
