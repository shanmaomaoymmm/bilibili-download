/**
 * Fluent UI Web Components 初始化。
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

/**
 * 在自定义主题对象上覆盖几个品牌色，使 Fluent 控件与本项目既有的 Mica/Segoe 风格一致。
 * key 必须是合法 token 名（setTheme 会自动加 `--` 前缀）。
 */
const brandOverrides = {
  colorBrandBackground: '#0f6cbd',
  colorBrandBackgroundHover: '#115ea3',
  colorBrandBackgroundPressed: '#0b4f8a',
  colorBrandForegroundLink: '#0f6cbd',
  fontFamilyBase:
    '"Segoe UI Variable Text", "Segoe UI", "Microsoft YaHei UI", system-ui, sans-serif',
};

/** 应用 Fluent 主题；dark=true 用官方暗色主题，否则用亮色主题。 */
export function applyFluentTheme(dark: boolean): void {
  const base = dark ? webDarkTheme : webLightTheme;
  // webDarkTheme 的品牌色偏深，暗色下用亮蓝更符合本项目原来的强调色。
  const overrides = dark
    ? { ...brandOverrides, colorBrandBackground: '#4cc2ff', colorBrandForegroundLink: '#4cc2ff' }
    : brandOverrides;
  setTheme({ ...base, ...overrides });
}

/** 组件库是否已在浏览器环境初始化（SSR / Node 下导入需跳过）。 */
export function initFluent(dark: boolean): void {
  if (typeof document === 'undefined') return;
  applyFluentTheme(dark);
}
