/**
 * Linux 扩展包入口：从现有自包含 tar.gz 派生 AppImage 与麒麟 arm64-hw deb。
 *
 * 实际工作在 scripts/container/linux/extensions.sh 中完成；Windows 宿主上自动
 * 经 WSL 执行（宿主 Node 不需要 tar / curl / dpkg-deb）。
 *
 * 用法：
 *   pnpm package:linux:extensions
 *   node scripts/linux-appimage.mjs --arch x64 --type appimage
 *   node scripts/linux-appimage.mjs --arch arm64-hw --type deb
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RELEASES = path.join(ROOT, process.env.BILI_RELEASES_DIR || 'releases');
const CACHE = path.join(ROOT, '.deps-cache', 'appimage');
const SCRIPT = path.join(ROOT, 'scripts', 'container', 'linux', 'extensions.sh');
const VERSION = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;

// AppImageKit 官方只提供这四种 runtime；其余架构没有可用的 AppImage runtime。
const APPIMAGE_ARCH = {
  x64: 'x86_64', i386: 'i686', arm64: 'aarch64', armhf: 'armhf', 'arm64-hw': 'aarch64',
};
const ALL_ARCH = [...Object.keys(APPIMAGE_ARCH), 'riscv64', 'loong64'];
const TOOL_URL = process.env.BILI_APPIMAGETOOL_URL
  || 'https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage';
const RUNTIME_BASE = process.env.BILI_APPIMAGE_RUNTIME_BASE
  || 'https://github.com/AppImage/AppImageKit/releases/download/continuous';

function log(msg) { process.stdout.write(`[linux-extension] ${msg}\n`); }

function wslPath(value) {
  const drive = /^([A-Za-z]):/.exec(value)?.[1]?.toLowerCase();
  if (!drive) return value.split(path.sep).join('/');
  return `/mnt/${drive}/${value.slice(3).split(path.sep).join('/')}`;
}

/** WSL 默认没有外网，构建工具统一在宿主侧下载到共享缓存。 */
function curlDownload(url, dest) {
  // Windows 的 curl 走 schannel 时可能报 CRYPT_E_NO_REVOCATION_CHECK（企业代理常见）。
  const args = ['-fL', '--retry', '3', '--max-time', '600'];
  if (process.platform === 'win32') args.push('--ssl-no-revoke');
  // 先写 .part，成功后再改名，避免中断留下被误判为缓存的半截文件。
  const partial = `${dest}.part`;
  args.push(url, '-o', partial);
  const r = spawnSync('curl', args, { cwd: ROOT, stdio: 'inherit', shell: false });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`下载失败（退出码 ${r.status}）: ${url}`);
  if (!statSync(partial).size) { rmSync(partial, { force: true }); throw new Error(`下载结果为空: ${url}`); }
  renameSync(partial, dest);
}

function ensureCache(arch) {
  mkdirSync(CACHE, { recursive: true });
  const tool = path.join(CACHE, 'appimagetool-x86_64.AppImage');
  if (!existsSync(tool)) {
    log(`下载 appimagetool 到共享缓存: ${path.basename(tool)}`);
    curlDownload(TOOL_URL, tool);
  }
  const runtimeName = APPIMAGE_ARCH[arch];
  if (!runtimeName) return;
  const runtime = path.join(CACHE, `runtime-${runtimeName}`);
  if (existsSync(runtime)) return;
  log(`下载 runtime-${runtimeName} 到共享缓存`);
  curlDownload(`${RUNTIME_BASE}/runtime-${runtimeName}`, runtime);
}

function call(arch, type) {
  const args = [arch, type, VERSION, wslPath(RELEASES), wslPath(CACHE)];
  let command;
  let cmdArgs;
  if (process.platform === 'win32') {
    const distro = process.env.BILI_WSL_DISTRO || 'bili-dl-builder';
    command = 'wsl.exe';
    cmdArgs = ['-d', distro, '--cd', wslPath(ROOT), '--', 'bash', wslPath(SCRIPT), ...args];
  } else {
    command = 'bash';
    cmdArgs = [SCRIPT, ...args];
  }
  log(`执行: ${command} ${cmdArgs.join(' ')}`);
  const r = spawnSync(command, cmdArgs, { cwd: ROOT, stdio: 'inherit', shell: false });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`扩展包构建失败（${arch}/${type}，退出码 ${r.status}）`);
}

const argv = process.argv.slice(2).filter((a) => a !== '--');
const arch = (argv.includes('--arch') ? argv[argv.indexOf('--arch') + 1] : null)
  || argv.find((a) => a.startsWith('--arch='))?.slice('--arch='.length) || 'all';
const type = (argv.includes('--type') ? argv[argv.indexOf('--type') + 1] : null)
  || argv.find((a) => a.startsWith('--type='))?.slice('--type='.length) || 'all';

if (!ALL_ARCH.includes(arch) && arch !== 'all') throw new Error(`未知架构: ${arch}`);
if (!['all', 'appimage', 'deb'].includes(type)) throw new Error(`未知类型: ${type}`);

const archs = arch === 'all' ? ALL_ARCH : [arch];
for (const item of archs) {
  if (type === 'all' || type === 'appimage') {
    if (Object.keys(APPIMAGE_ARCH).includes(item)) {
      ensureCache(item);
      call(item, 'appimage');
    } else {
      log(`跳过 ${item} AppImage：上游 AppImageKit 不提供该架构 runtime`);
    }
  }
  if ((type === 'all' || type === 'deb') && item === 'arm64-hw') call(item, 'deb');
}
log('扩展包构建结束。');
