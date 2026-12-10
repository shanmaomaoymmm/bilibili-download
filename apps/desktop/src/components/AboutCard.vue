<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { icon } from '@fortawesome/fontawesome-svg-core';
import {
  faApple, faArchLinux, faBilibili, faCentos, faChrome, faDebian, faFedora,
  faGithub, faLinux, faMicrosoft, faOpensuse, faRedhat, faSuse, faUbuntu, faWindows,
} from '@fortawesome/free-brands-svg-icons';
import { IS_WEB, invoke, OS_PLATFORM } from '../bridge';
import { APP_VERSION } from '../constants';
import { useAppState } from '../composables/useAppState';
import { t } from '../i18n';
import qisatoLogo from '../assets/qisato-logo.svg';
import qisatoLogoWhite from '../assets/qisato-logo-white.svg';
import harmonyIconRaw from '../assets/harmonyos.svg?raw';
// Win7 用经典飘旗的单色 SVG；Win8/8.1/10 共用 devicon 的单色四格标。
import windows7IconRaw from '../assets/windows7.svg?raw';
import windowsLegacyIconRaw from '../assets/windows-legacy.svg?raw';

interface PlatformInfo {
  id: string;
  label: string;
  icon: string;
}

const { dark, notify } = useAppState();

// 品牌图标走 Font Awesome Free，不再手写内联 SVG。
const githubIconHtml = icon(faGithub, { attributes: { 'aria-hidden': 'true' } }).html[0] ?? '';
const bilibiliIconHtml = icon(faBilibili, { attributes: { 'aria-hidden': 'true' } }).html[0] ?? '';

const PLATFORM_ICONS: Record<string, any> = {
  windows: faWindows,
  windows10: faWindows,
  // Win11 的四格徽标与 Microsoft 品牌徽标一致，直接复用字体图标。
  windows11: faMicrosoft,
  macos: faApple,
  linux: faLinux,
  web: faChrome,
  ubuntu: faUbuntu,
  debian: faDebian,
  fedora: faFedora,
  arch: faArchLinux,
  centos: faCentos,
  redhat: faRedhat,
  opensuse: faOpensuse,
  suse: faSuse,
};
const PLATFORM_LABELS: Record<string, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
  web: 'Web',
  harmony: 'HarmonyOS',
};

// 先按 UA / 原生桥给出静态平台，再异步从 Rust 侧读取发行版。
const platformInfo = ref<PlatformInfo>({
  id: OS_PLATFORM,
  label: PLATFORM_LABELS[OS_PLATFORM] ?? '未知',
  icon: OS_PLATFORM,
});
const platformIconHtml = computed(() => {
  const key = platformInfo.value.icon;
  if (key === 'harmony') return harmonyIconRaw;
  // Win7 是经典飘旗造型，与后续版本的四格斜窗标不同。
  if (key === 'windows7') return windows7IconRaw;
  // Win8 / 8.1 / 10 共用同一款单色四格斜窗标。
  if (['windows8', 'windows81', 'windows10'].includes(key)) return windowsLegacyIconRaw;
  const brand = PLATFORM_ICONS[key] ?? faLinux;
  return icon(brand, { attributes: { 'aria-hidden': 'true' } }).html[0] ?? '';
});
// 发行版名是专有名词，各语言保持原文；只有未知平台的「未知」需要本地化。
const platformLabel = computed(() =>
  platformInfo.value.id === 'unknown' ? t('未知') : platformInfo.value.label,
);
const ffmpegVersion = ref('');

onMounted(async () => {
  // Web 端运行在浏览器，CLI 所在主机系统不代表界面平台，保留 Web 标识。
  if (!IS_WEB) {
    try {
      const info = await invoke<PlatformInfo>('app_platform');
      if (info?.id) platformInfo.value = info;
    } catch {
      // 旧版本桥接不支持该命令时保留静态识别结果。
    }
  }
  try {
    const raw = await invoke<string>('ffmpeg_version');
    ffmpegVersion.value = raw.match(/\d+(?:\.\d+){1,3}/)?.[0] ?? raw.trim();
  } catch {
    ffmpegVersion.value = '';
  }
});

// logo 跟随明暗主题切换。
const copyrightLogo = computed(() => (dark.value ? qisatoLogoWhite : qisatoLogo));

/** 「关于」里的外链：Web 用浏览器新标签页，桌面/鸿蒙走系统默认浏览器。 */
async function openCopyrightLink(url: string) {
  if (IS_WEB) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  try {
    await invoke('open_download_page', { url });
  } catch (e) {
    notify(t('打开链接失败：{error}', { error: String(e) }));
  }
}
</script>

<template>
  <!-- 本软件版权信息：三段式，简介 / 链接 / 许可与版权，用分隔线区隔。 -->
  <div class="settings-section subtle-card copyright-card">
    <h2 class="section-title">{{ $t('关于') }}</h2>
    <div class="copyright-body">
      <div class="copyright-section copyright-intro">
        <p class="copyright-desc">{{ $t('多功能哔哩哔哩下载器，支持视频、合集、收藏集下载。') }}</p>
        <img class="copyright-logo" :src="copyrightLogo" alt="Qisato" draggable="false" />
      </div>
      <div class="divider"></div>
      <div class="copyright-section copyright-meta">
        <div class="meta-row">
          <span class="copyright-label">{{ $t('版本号') }}</span>
          <span class="meta-value">v{{ APP_VERSION }}</span>
        </div>
        <div class="meta-row">
          <span class="copyright-label">{{ $t('平台') }}</span>
          <span class="meta-value"><span class="fa-brand" v-html="platformIconHtml"></span>{{ platformLabel }}</span>
        </div>
        <div class="meta-row">
          <span class="copyright-label">{{ $t('FFmpeg 版本') }}</span>
          <span class="meta-value">v{{ ffmpegVersion || $t('未知') }}</span>
        </div>
      </div>
      <div class="divider"></div>
      <div class="copyright-section">
        <div class="copyright-link-block">
          <span class="copyright-label">{{ $t('项目地址') }}</span>
          <a class="copyright-link" href="https://github.com/shanmaomaoymmm/bilibili-download" target="_blank" rel="noopener noreferrer" @click.prevent="openCopyrightLink('https://github.com/shanmaomaoymmm/bilibili-download')">
            <span class="fa-brand" v-html="githubIconHtml"></span>
            <span>https://github.com/shanmaomaoymmm/bilibili-download</span>
          </a>
        </div>
        <div class="copyright-link-block">
          <span class="copyright-label">{{ $t('猫耳夏川的哔哩哔哩空间') }}</span>
          <a class="copyright-link" href="https://space.bilibili.com/2022345487" target="_blank" rel="noopener noreferrer" @click.prevent="openCopyrightLink('https://space.bilibili.com/2022345487')">
            <span class="fa-brand" v-html="bilibiliIconHtml"></span>
            <span>https://space.bilibili.com/2022345487</span>
          </a>
        </div>
      </div>
      <div class="divider"></div>
      <div class="copyright-section">
        <p class="copyright-license">{{ $t('本应用遵循 MPL-2.0 许可协议，请勿用于任何商业用途。') }}</p>
        <p class="copyright-owner">{{ $t('©2026 猫耳夏川') }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
// 版权卡片：三段式（简介 / 链接 / 许可与版权），复用全局 .divider 分隔。
.copyright-card .section-title { color: var(--text); }
html:not([data-theme="dark"]) .copyright-card .section-title { color: #000; }
.copyright-body {
  display: flex;
  flex-direction: column;
  gap: 0;
  color: var(--text-2);
  font-size: 12.5px;
  line-height: 1.6;

  p { margin: 0; }
}
.copyright-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.copyright-intro {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  .copyright-desc { flex: 1; min-width: 0; }
}
.copyright-logo {
  width: 48px;
  height: 48px;
  flex: none;
  display: block;
}
.copyright-desc { color: var(--text); }
.copyright-meta { gap: 4px; }
.meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;

  // 三行元信息：label 用主题主文字色（浅色近黑、深色近白），value 用灰色。
  .copyright-label { flex: none; width: 104px; color: var(--text); }
  .meta-value {
    display: inline-flex;
    flex: 1;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
    min-width: 0;
    color: var(--text-3);
    text-align: right;
    overflow-wrap: anywhere;
  }
}
.copyright-link-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 0;
}
.copyright-label { flex: none; color: var(--text); }
.copyright-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--accent);
  text-decoration: none;
  overflow-wrap: anywhere;

  &:hover { text-decoration: underline; }
  &:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 3px; }
}
.fa-brand {
  display: inline-flex;
  flex: none;
  width: 15px;
  height: 15px;

  :deep(svg) {
    display: block;
    width: 100%;
    height: 100%;
    fill: currentColor;
  }
}
.copyright-license,
.copyright-owner { color: var(--text); }

// 浅色主题下「关于」卡片的标题与说明文字统一纯黑；
// 两个链接保留 var(--accent) 主题色，Font Awesome 图标用 currentColor 跟随。
// 深色主题仍用各自的主题文字色，避免黑底黑字。
html[data-theme="light"] .copyright-card {
  .section-title,
  .copyright-body,
  .copyright-desc,
  .copyright-label,
  .meta-value,
  .copyright-license,
  .copyright-owner { color: #000; }

  // 版本 / 平台 / FFmpeg 版本三行：label 保持黑色，value 用灰色。
  .copyright-meta .meta-value { color: var(--text-3); }
}
</style>
