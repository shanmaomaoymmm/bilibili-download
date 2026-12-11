/**
 * 打包前的窗口配置切换。
 *
 * tauri.conf.json 的默认配置服务于自绘窗口（通用 Windows 与 macOS：透明背景 +
 * 自绘标题栏/边框），而 Linux 与 Win7 兼容版要求「不透明背景 + 系统原生装饰」。
 * 窗口装饰和透明标志在编译期由 tauri-codegen 写进二进制，运行时再改已经来不及，
 * 所以两条构建链都会临时改写这份配置，构建结束后恢复。
 *
 * 两套字段的规范值：
 *   默认（自绘）  transparent/shadow/noRedirectionBitmap = true，decorations = false
 *   原生（Linux / Win7）transparent/shadow/noRedirectionBitmap = false，decorations = true
 *
 * 若构建进程被中断，残留配置会导致另一条构建链产出错误窗口（典型症状：Win11
 * Mica 失效，或 Linux 窗口透明透出壁纸）。所有构建入口在启动时调用对应模式，
 * 使打包可自愈，不依赖上一次是否正常收尾。幂等：字段一致时不写文件。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const WINDOW_CONFIG_PATH = path.join(ROOT, 'apps', 'desktop', 'src-tauri', 'tauri.conf.json');

const PRESETS = {
  // 通用 Windows / macOS：自绘标题栏，DWM / vibrancy 负责材质。
  default: { transparent: true, shadow: true, noRedirectionBitmap: true, decorations: false },
  // Linux / Win7 兼容版：不透明底色，标题栏、边框、阴影、缩放热区交给系统。
  native: { transparent: false, shadow: false, noRedirectionBitmap: false, decorations: true },
};

/**
 * 把主窗口配置切换为指定预设。
 * @param {'default'|'native'} mode 预设名
 * @param {(msg: string) => void} [log] 可选日志回调
 * @returns {boolean} 是否修改了文件
 */
export function setWindowConfig(mode, log = () => {}) {
  const preset = PRESETS[mode];
  if (!preset) throw new Error(`未知窗口配置预设: ${mode}`);
  const raw = readFileSync(WINDOW_CONFIG_PATH, 'utf8');
  let next = raw;
  let changed = 0;
  // 只替换字段值，不重新序列化整个 JSON：避免每次打包都把
  // `"security": { "csp": null }` 等紧凑写法重排，留下无关 diff。
  for (const [key, value] of Object.entries(preset)) {
    const re = new RegExp(`("${key}"\\s*:\\s*)(true|false)`, 'g');
    next = next.replace(re, (match, prefix, current) => {
      if (current === String(value)) return match;
      changed += 1;
      return `${prefix}${value}`;
    });
  }
  if (changed === 0) return false;
  writeFileSync(WINDOW_CONFIG_PATH, next);
  log(`[window-config] 已切换 ${changed} 处窗口配置（${mode === 'native' ? '系统原生装饰 + 不透明' : '自绘窗口 + 透明材质'}）`);
  return true;
}

/**
 * 恢复通用版自绘/透明配置。
 * 保留旧导出名，供 macOS 打包脚本与通用 Windows 构建前自愈调用。
 */
export function ensureTransparentWindowConfig(log = () => {}) {
  const changed = setWindowConfig('default', log);
  if (changed) {
    log('[window-config] 已自愈残留的原生窗口配置（Win7/Linux 构建中断），恢复 Win11 Mica / macOS vibrancy');
  }
  return changed;
}

// 直接执行时作为 CLI 调用（macOS bash 打包脚本通过 node 调用）。
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  ensureTransparentWindowConfig((m) => process.stdout.write(`${m}\n`));
}
