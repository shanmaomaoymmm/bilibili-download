/**
 * Fluent UI Web Components 初始化 + 应用主题色。
 *
 * 以包内实际代码为准（v3.2.5）：
 * - 组件通过各自的 `define.js` 注册，导入形如 `@fluentui/web-components/<name>.js`；
 *   v3 已没有旧文档里的 `provideFluentDesignSystem().register(...)`。
 * - 标签前缀由 `FluentDesignSystem.prefix` 决定，实际为 `fluent-`。
 * - 主题用 `setTheme(flatObject)`：把扁平 token 对象写成 `--<tokenName>` CSS 变量，
 *   通过 adoptedStyleSheets 下发，可穿透 Web Components 的 shadow DOM。
 *   明暗主题对象来自 `@fluentui/tokens` 的 `webLightTheme` / `webDarkTheme`。
 */
import { setTheme } from '@fluentui/web-components';
import { webDarkTheme, webLightTheme } from '@fluentui/tokens';

// 按需注册用到的组件；每个副作用导入内部执行一次 Xxx.define(definition)。
import '@fluentui/web-components/button.js';
import '@fluentui/web-components/toggle-button.js';
import '@fluentui/web-components/checkbox.js';
import '@fluentui/web-components/switch.js';
import '@fluentui/web-components/text-input.js';
import '@fluentui/web-components/textarea.js';
import '@fluentui/web-components/dropdown.js';
import '@fluentui/web-components/listbox.js';
import '@fluentui/web-components/option.js';
import '@fluentui/web-components/tablist.js';
import '@fluentui/web-components/tab.js';
import '@fluentui/web-components/progress-bar.js';
import '@fluentui/web-components/spinner.js';
import '@fluentui/web-components/badge.js';
import '@fluentui/web-components/avatar.js';
import '@fluentui/web-components/tooltip.js';
import '@fluentui/web-components/divider.js';
import '@fluentui/web-components/link.js';

/** 由基础色推导出的整套强调色，同时服务 Fluent token 与项目 CSS 变量。 */
export interface AccentColors {
  /** 主色：按钮底色、链接、强调文字。 */
  main: string;
  hover: string;
  pressed: string;
  /** rgba 透明底色，用于 badge / 选中行。 */
  soft: string;
  /** 略深的透明底色，用于阴影圈与聚焦环。 */
  ring: string;
  /** 主色上的前景色（白或深灰），保证对比度。 */
  onAccent: string;
  /** 浅色实色底（Fluent 的 Background2 系列）。 */
  tint: string;
}

type Rgb = [number, number, number];

function hexToRgb(input: string): Rgb {
  const hex = input.trim().replace(/^#/, '');
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
  const n = Number.parseInt(full, 16);
  if (!Number.isFinite(n) || full.length !== 6) return [15, 108, 189];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(rgb: Rgb): string {
  return `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
}

/** t=0 返回 a，t=1 返回 b。 */
function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [0, 1, 2].map((i) => a[i] * (1 - t) + b[i] * t) as Rgb;
}

/** WCAG 相对亮度，用于保证强调色作为前景文字时可读。 */
function luminance(rgb: Rgb): number {
  const linear = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

/**
 * 从用户/系统给的基础色推导明暗两套强调色。
 * 系统强调色可能是很浅的黄色或很深的蓝色，直接用作文字会看不清，
 * 因此先按主题把亮度夹到可读范围，再生成 hover / pressed / 透明底。
 */
export function resolveAccent(input: string, dark: boolean): AccentColors {
  const original = hexToRgb(input);
  const lum = luminance(original);
  let base: Rgb = original;
  if (!dark && lum > 0.42) base = mix(original, [0, 0, 0], 0.34);
  if (dark && lum < 0.12) base = mix(original, [255, 255, 255], 0.34);

  const hover = mix(base, dark ? [255, 255, 255] : [0, 0, 0], 0.12);
  const pressed = mix(base, dark ? [255, 255, 255] : [0, 0, 0], 0.22);
  const tint = mix(base, dark ? [32, 33, 38] : [255, 255, 255], dark ? 0.82 : 0.88);
  const [r, g, b] = base;
  return {
    main: rgbToHex(base),
    hover: rgbToHex(hover),
    pressed: rgbToHex(pressed),
    soft: `rgba(${r}, ${g}, ${b}, ${dark ? 0.16 : 0.10})`,
    ring: `rgba(${r}, ${g}, ${b}, ${dark ? 0.30 : 0.20})`,
    onAccent: luminance(base) > 0.55 ? '#1b1b1f' : '#ffffff',
    tint: rgbToHex(tint),
  };
}

/** 把强调色同步到项目自身的 CSS 变量（组件 scoped 样式也都引用它们）。 */
export function applyAccentVars(colors: AccentColors): void {
  const root = document.documentElement;
  root.style.setProperty('--accent', colors.main);
  root.style.setProperty('--accent-hover', colors.hover);
  root.style.setProperty('--accent-pressed', colors.pressed);
  root.style.setProperty('--accent-soft', colors.soft);
  root.style.setProperty('--accent-ring', colors.ring);
  root.style.setProperty('--accent-on', colors.onAccent);
  root.style.setProperty('--accent-tint', colors.tint);
}

/**
 * 应用 Fluent 主题；dark=true 用官方暗色主题，否则用亮色主题。
 * 品牌色 token 全部按当前强调色覆盖，覆盖不到时退回官方蓝。
 */
export function applyFluentTheme(dark: boolean, colors?: AccentColors): void {
  const base = dark ? webDarkTheme : webLightTheme;
  const a = colors ?? resolveAccent('#0f6cbd', dark);
  setTheme({
    ...base,
    colorBrandBackground: a.main,
    colorBrandBackgroundHover: a.hover,
    colorBrandBackgroundPressed: a.pressed,
    colorBrandBackgroundSelected: a.hover,
    colorBrandBackground2: a.tint,
    colorBrandBackground2Hover: a.ring,
    colorBrandBackground2Pressed: a.ring,
    colorBrandForeground1: a.main,
    colorBrandForeground2: a.hover,
    colorBrandForeground2Hover: a.hover,
    colorBrandForeground2Pressed: a.pressed,
    colorBrandForegroundLink: a.main,
    colorBrandForegroundLinkHover: a.hover,
    colorBrandForegroundLinkPressed: a.pressed,
    colorBrandForegroundLinkSelected: a.main,
    colorBrandForegroundOnLight: a.main,
    colorBrandForegroundOnLightHover: a.hover,
    colorBrandForegroundOnLightPressed: a.pressed,
    // primary 按钮 / badge 的文字画在强调色底上；官方 token 固定白色，
    // 亮黄、亮绿等系统强调色下会看不清，按当前强调色亮度切前景色。
    colorNeutralForegroundOnBrand: a.onAccent,
    colorBrandStroke1: a.main,
    colorBrandStroke2: a.main,
    colorBrandStroke2Hover: a.hover,
    colorBrandStroke2Pressed: a.pressed,
    colorCompoundBrandBackground: a.main,
    colorCompoundBrandBackgroundHover: a.hover,
    colorCompoundBrandBackgroundPressed: a.pressed,
    colorCompoundBrandForeground1: a.main,
    colorCompoundBrandForeground1Hover: a.hover,
    colorCompoundBrandForeground1Pressed: a.pressed,
    colorCompoundBrandStroke: a.main,
    colorCompoundBrandStrokeHover: a.hover,
    colorCompoundBrandStrokePressed: a.pressed,
    // Fluent 2：控件正文用 Variable Text，与 _tokens.scss 的 --font 保持一致。
    fontFamilyBase:
      '"Segoe UI Variable Text", "Segoe UI Variable", "Segoe UI", "Microsoft YaHei UI", system-ui, sans-serif',
  });
}

/** 组件库是否已在浏览器环境初始化（SSR / Node 下导入需跳过）。 */
export function initFluent(dark: boolean, colors?: AccentColors): void {
  if (typeof document === 'undefined') return;
  applyAccentVars(colors ?? resolveAccent('#0f6cbd', dark));
  applyFluentTheme(dark, colors);
}
