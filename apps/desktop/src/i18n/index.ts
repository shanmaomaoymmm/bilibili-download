/**
 * GUI 多语言：7 种界面语言 + 「自动」（跟随系统）。
 *
 * 译文按「界面原文 → 目标文案」组织；未收录的条目回退英文，仍然缺则返回原文。
 * CLI 仅支持中英双语，其语言配置在 config.json；这里的偏好存入独立的 config.gui.json。
 */
import { computed, ref, type App } from 'vue';
import en from './locales/en.json';
import zhCN from './locales/zhCN.json';
import zhTW from './locales/zhTW.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import fr from './locales/fr.json';
import es from './locales/es.json';

export type GuiLocale = 'en' | 'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'fr' | 'es';
export type GuiLocalePref = 'auto' | GuiLocale;

export const GUI_LOCALES: GuiLocale[] = ['en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'fr', 'es'];

/** 语言选择器使用各自语言的原生名称，便于在任意语言下辨认。 */
export const LOCALE_NAMES: Record<GuiLocalePref, string> = {
  auto: 'Auto',
  en: 'English',
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  ja: '日本語',
  ko: '한국어',
  fr: 'Français',
  es: 'Español',
};

export const MESSAGES: Record<GuiLocale, Record<string, string>> = {
  en,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  ja,
  ko,
  fr,
  es,
};

function normalizePref(value: unknown): GuiLocalePref {
  return value === 'auto' || GUI_LOCALES.includes(value as GuiLocale) ? value as GuiLocalePref : 'auto';
}

/** 从浏览器/系统语言标签解析 GUI 语言；不支持的语言一律回到英文。 */
export function resolveSystemLocale(tag: string | undefined): GuiLocale {
  const raw = (tag || '').toLowerCase().replace(/_/g, '-');
  if (!raw) return 'en';
  if (raw.startsWith('zh')) {
    // 繁体地区与脚本标记；其余 zh-*（含 zh-sg、zh-hans）按简体处理。
    if (/^zh-(tw|hk|mo|hant)/.test(raw)) return 'zh-TW';
    return 'zh-CN';
  }
  if (raw.startsWith('ja')) return 'ja';
  if (raw.startsWith('ko')) return 'ko';
  if (raw.startsWith('fr')) return 'fr';
  if (raw.startsWith('es')) return 'es';
  if (raw.startsWith('en')) return 'en';
  return 'en';
}

function readSystemTag(): string {
  if (typeof navigator === 'undefined') return '';
  const nav = navigator as Navigator & { userLanguage?: string };
  return nav.language || nav.userLanguage || nav.languages?.[0] || '';
}

const preference = ref<GuiLocalePref>('auto');
const systemTag = ref(readSystemTag());

/** 实际生效语言：auto 跟随系统，未知语言回退英文。 */
export const locale = computed<GuiLocale>(() =>
  preference.value === 'auto' ? resolveSystemLocale(systemTag.value) : preference.value,
);

/** 供设置页双向绑定的原始偏好（可能是 auto）。 */
export const localePreference = preference;

/** 语言选择器的 label：左侧用当前显示语言，右侧固定英文标记；英文自身不再追加。 */
export const languageLabel = computed(() => {
  const name = t('语言');
  return locale.value === 'en' ? name : `${name}(Language)`;
});

export const localeOptions = computed(() => [
  { value: 'auto' as const, label: t('自动') },
  ...GUI_LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] })),
]);

function interpolate(text: string, params?: Record<string, string | number>): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (all, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : all,
  );
}

/** 翻译函数：优先当前语言，其次英文，最后返回原文。 */
export function t(key: string, params?: Record<string, string | number>): string {
  const current = MESSAGES[locale.value]?.[key];
  const value = current ?? MESSAGES.en[key] ?? key;
  return interpolate(value, params);
}

/** 初始化/更新语言偏好；调用方负责持久化。 */
export function setLocalePref(value: unknown) {
  preference.value = normalizePref(value);
  if (typeof document !== 'undefined') document.documentElement.lang = locale.value;
}

/** 系统语言可能在运行中变化；自动模式下重新解析。 */
export function refreshSystemLocale() {
  systemTag.value = readSystemTag();
  if (typeof document !== 'undefined') document.documentElement.lang = locale.value;
}

export function useI18n() {
  return { locale, localePreference, localeOptions, languageLabel, t, setLocalePref, resolveSystemLocale };
}

/** 把常量里的中文选项标签按当前语言转换，value 保持不变。 */
export function tOptions<T extends string | number>(options: Array<{ value: T; label: string }>) {
  return options.map((o) => ({ ...o, label: t(o.label) }));
}

/** 让模板里直接写 $t('原文')，无需每个组件重复 import。 */
export function installI18n(app: App) {
  app.config.globalProperties.$t = t;
}

declare module 'vue' {
  interface ComponentCustomProperties {
    $t: (key: string, params?: Record<string, string | number>) => string;
  }
}
