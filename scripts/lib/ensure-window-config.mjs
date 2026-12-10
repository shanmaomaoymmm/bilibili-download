/**
 * 通用版打包前的配置自愈：确保 tauri.conf.json 的主窗口保持透明配置。
 *
 * 背景：Win7 兼容版打包（scripts/win7-compat/build-win7-gui.mjs）会临时把
 * transparent / shadow / noRedirectionBitmap 改成 false 以绕过 Win7 上 tao
 * 创建窗口失败的问题，编译后恢复。若该进程被中断（kill / 崩溃），配置会残留
 * 为不透明；此后任何通用版打包都会在编译期把不透明配置嵌入二进制，导致
 * Win11 Mica 与 macOS vibrancy 全部失效，且不会有任何报错。
 *
 * 此模块在通用版打包前强制把三个字段恢复为 true，使打包可自愈、不依赖
 * 上一次 Win7 构建是否正常收尾。幂等：已是 true 时不写文件。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CONF = path.join(ROOT, 'apps', 'desktop', 'src-tauri', 'tauri.conf.json');
const KEYS = ['transparent', 'shadow', 'noRedirectionBitmap'];

/**
 * 把主窗口的透明相关字段强制设为 true。
 * @param {(msg: string) => void} [log] 可选日志回调
 * @returns {boolean} 是否修改了文件
 */
export function ensureTransparentWindowConfig(log = () => {}) {
  const raw = readFileSync(CONF, 'utf8');
  const conf = JSON.parse(raw);
  let changed = 0;
  for (const win of conf.app?.windows ?? []) {
    for (const key of KEYS) {
      if (win[key] !== true) {
        win[key] = true;
        changed += 1;
      }
    }
  }
  if (changed === 0) return false;
  writeFileSync(CONF, `${JSON.stringify(conf, null, 2)}\n`);
  log(`[window-config] 已自愈 ${changed} 处透明配置（Win7 残留修复），恢复 Win11 Mica / macOS vibrancy`);
  return true;
}

// 直接执行时作为 CLI 调用（macOS bash 打包脚本通过 node 调用）。
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  ensureTransparentWindowConfig((m) => process.stdout.write(`${m}\n`));
}
