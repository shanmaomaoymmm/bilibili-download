/**
 * 构建 Windows 兼容版（winlegacy）专用的不透明 GUI exe。
 *
 * 背景：Win7 上 tao/tauri 的 `transparent: true` + `noRedirectionBitmap: true`
 * 会导致 `window_builder.build()` 失败 -> tauri panic "failed to create window"。
 * 关闭透明后，GUI + WebView2 109 在 Win7 上可正常启动。
 *
 * 流程（不改主项目最终交付物）：
 *   1. 备份 tauri.conf.json
 *   2. 临时把窗口 transparent/shadow/noRedirectionBitmap 改为 false、decorations 改为 true（系统原生窗口）
 *   3. cargo build --release --bin bili-desktop --features custom-protocol,win7-compat
 *      （增量编译；win7-compat 注入「在 Win10+ 首次运行提示用通用版」逻辑）
 *   4. 恢复 tauri.conf.json（保证通用 Windows 版仍是自绘窗口）
 *   5. 复制新 exe 到输出目录，用 patch_pe.py 改写 Win8+ 导入
 *
 * 用法：
 *   node scripts/win7-compat/build-win7-gui.mjs --arch=x64|x86
 * 输出：
 *   .deps-cache/win7-gui/bili-desktop.exe              （x64）
 *   .deps-cache/winlegacy-x86/gui/bili-desktop.exe      （x86，均已 PE patch）
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { ROOT, CACHE, resolveArch, winlegacyPaths, clangEnvFor } from './config.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ARCH = resolveArch();
const P = winlegacyPaths(ARCH);
const TAURI_DIR = path.join(ROOT, 'apps', 'desktop', 'src-tauri');
const CONF = path.join(TAURI_DIR, 'tauri.conf.json');
const CONF_BAK = path.join(CACHE, `tauri.conf.json.winlegacy-${ARCH}-bak`);
const CARGO_TARGET = path.join(TAURI_DIR, 'target', `pkg-winlegacy-${ARCH}`);
const BUILT_EXE = path.join(CARGO_TARGET, P.triple, 'release', 'bili-desktop.exe');
const OUT_DIR = P.guiDir;
const OUT_EXE = path.join(OUT_DIR, 'bili-desktop.exe');
const PATCH_PY = path.join(SCRIPT_DIR, 'patch_pe.py');

function log(m) { process.stdout.write(`[winlegacy-gui:${ARCH}] ${m}\n`); }
function run(cmd, args, opts = {}) {
  log(`执行: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd: opts.cwd ?? ROOT, stdio: 'inherit', shell: false, env: opts.env });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`命令失败(${r.status}): ${cmd}`);
}

function main() {
  if (!existsSync(CONF)) throw new Error(`找不到 tauri.conf.json: ${CONF}`);

  // 1. 备份配置
  writeFileSync(CONF_BAK, readFileSync(CONF));
  log(`已备份配置到 ${path.relative(ROOT, CONF_BAK)}`);

  let built = false;
  try {
    // 2. 临时改窗口配置为不透明 + 原生装饰
    const conf = JSON.parse(readFileSync(CONF, 'utf8'));
    let changed = 0;
    for (const w of (conf.app?.windows ?? [])) {
      for (const k of ['transparent', 'shadow', 'noRedirectionBitmap']) {
        if (k in w) { w[k] = false; changed++; }
      }
      // Win7 兼容版由 Windows 画标题栏/边框/阴影/缩放热区，应用不自绘窗口装饰。
      w.decorations = true;
    }
    writeFileSync(CONF, JSON.stringify(conf, null, 2));
    log(`临时关闭 ${changed} 处透明/阴影/无重定向位图配置，并开启原生窗口装饰`);

    // 3. 增量编译 GUI
    // 必须带 --features custom-protocol：否则编译成开发版，前端 URL 指向
    // http://localhost:1420（而不是内嵌的 http://tauri.localhost），发布包里
    // 会显示"localhost 已拒绝连接"。tauri build 会自动带此 feature，但
    // 直接 cargo build 时必须显式指定。
    // 同时带 win7-compat：该 feature 只在这条构建链启用，注入「在 Win10+
    // 上首次运行提示改用通用版」的逻辑；通用版不带此 feature，零影响。
    const env = { ...process.env, ...clangEnvFor(ARCH), CARGO_TARGET_DIR: CARGO_TARGET };
    run('cargo', ['build', '--release', '--target', P.triple, '--bin', 'bili-desktop', '--features', 'custom-protocol,win7-compat'],
        { cwd: TAURI_DIR, env });
    if (!existsSync(BUILT_EXE)) throw new Error(`编译产物不存在: ${BUILT_EXE}`);
    built = true;
  } finally {
    // 4. 无论成功失败都恢复配置
    writeFileSync(CONF, readFileSync(CONF_BAK));
    log('已恢复原 tauri.conf.json（Win10 版保持透明窗口）');
  }

  if (!built) throw new Error('编译未完成');

  // 5. 复制到输出目录并 PE patch
  mkdirSync(OUT_DIR, { recursive: true });
  copyFileSync(BUILT_EXE, OUT_EXE);
  log('执行 PE 导入表改写…');
  run('python', [PATCH_PY, OUT_EXE]);

  log(`完成: ${path.relative(ROOT, OUT_EXE)}`);
}

try { main(); } catch (e) { log(`失败: ${e.message}`); process.exitCode = 1; }
