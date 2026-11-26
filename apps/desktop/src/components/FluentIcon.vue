<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{ name: string; size?: number }>(), { size: 20 });
const uid = Math.random().toString(36).slice(2, 9);
const g = (key: string) => `fluent-${key}-${uid}`;
const width = computed(() => `${props.size}px`);
</script>

<template>
  <svg
    class="fluent-icon"
    :width="width"
    :height="width"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="g('blue')" x1="4" y1="3" x2="19" y2="21" gradientUnits="userSpaceOnUse">
        <stop stop-color="#7FD3FF" />
        <stop offset="0.45" stop-color="#2B88E8" />
        <stop offset="1" stop-color="#0B4FA8" />
      </linearGradient>
      <linearGradient :id="g('steel')" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FFFFFF" />
        <stop offset="0.35" stop-color="#D7E2EC" />
        <stop offset="0.7" stop-color="#93A8BC" />
        <stop offset="1" stop-color="#4E6579" />
      </linearGradient>
      <linearGradient :id="g('glass')" x1="5" y1="4" x2="19" y2="20" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FFFFFF" stop-opacity="0.9" />
        <stop offset="1" stop-color="#9CD8FF" stop-opacity="0.35" />
      </linearGradient>
      <linearGradient :id="g('warm')" x1="5" y1="4" x2="19" y2="21" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FFD98A" />
        <stop offset="0.55" stop-color="#F5A623" />
        <stop offset="1" stop-color="#B96A11" />
      </linearGradient>
      <filter :id="g('shadow')" x="-30%" y="-30%" width="160%" height="170%">
        <feDropShadow dx="0" dy="1" stdDeviation="0.8" flood-color="#123" flood-opacity="0.24" />
      </filter>
    </defs>

    <!-- 应用主图标：带高光的下载托盘 -->
    <g v-if="name === 'app'" :filter="`url(#${g('shadow')})`">
      <rect x="3" y="3" width="18" height="18" rx="5" :fill="`url(#${g('blue')})`" />
      <path d="M6.5 14.2h11l-1.7 2.4a1.5 1.5 0 0 1-1.2.6H9.4a1.5 1.5 0 0 1-1.2-.6L6.5 14.2Z" fill="#F4FBFF" />
      <path d="M11 5.5h2v7.2l2.4-2.4 1.4 1.4-4.8 4.8-4.8-4.8 1.4-1.4 2.4 2.4V5.5Z" fill="white" />
      <path d="M6 6.5c0-.8.6-1.5 1.5-1.5h5" stroke="white" stroke-opacity="0.55" stroke-width="1.2" stroke-linecap="round" />
    </g>

    <!-- 下载：金属托盘 + 蓝色箭头 -->
    <g v-else-if="name === 'download'" :filter="`url(#${g('shadow')})`">
      <path d="M4 14.5h16l-1.6 3.2a2 2 0 0 1-1.8 1.1H7.4a2 2 0 0 1-1.8-1.1L4 14.5Z" :fill="`url(#${g('steel')})`" />
      <path d="M12 3.5v10.2m0 0 4-4m-4 4-4-4" :stroke="`url(#${g('blue')})`" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M6 15.4h12" stroke="white" stroke-opacity="0.8" stroke-width="0.8" />
    </g>

    <!-- 队列：层叠卡片 -->
    <g v-else-if="name === 'queue'" :filter="`url(#${g('shadow')})`">
      <rect x="4" y="4" width="13" height="9" rx="2.2" :fill="`url(#${g('steel')})`" opacity="0.75" />
      <rect x="7" y="8" width="13" height="9" rx="2.2" :fill="`url(#${g('glass')})`" stroke="#4A86C8" stroke-opacity="0.35" />
      <path d="M9.5 11.3h5M9.5 13.8h8" stroke="#2B6CB0" stroke-opacity="0.75" stroke-width="1.2" stroke-linecap="round" />
      <circle cx="18" cy="17.5" r="2.5" :fill="`url(#${g('blue')})`" />
    </g>

    <!-- 设置：金属齿轮 -->
    <g v-else-if="name === 'settings'" :filter="`url(#${g('shadow')})`">
      <path d="M10.4 2.8h3.2l.5 2.2 1.8.8 1.9-1.2 2.3 2.3-1.2 1.9.8 1.8 2.2.5v3.2l-2.2.5-.8 1.8 1.2 1.9-2.3 2.3-1.9-1.2-1.8.8-.5 2.2h-3.2l-.5-2.2-1.8-.8-1.9 1.2-2.3-2.3 1.2-1.9-.8-1.8L2.8 13v-3.2l2.2-.5.8-1.8-1.2-1.9 2.3-2.3 1.9 1.2 1.8-.8.5-2.2Z" :fill="`url(#${g('steel')})`" />
      <circle cx="12" cy="11.4" r="3.5" :fill="`url(#${g('blue')})`" />
      <circle cx="12" cy="11.4" r="1.6" fill="#EAF6FF" />
    </g>

    <!-- 视频：胶片卷 -->
    <g v-else-if="name === 'film'" :filter="`url(#${g('shadow')})`">
      <rect x="3" y="5.5" width="18" height="13" rx="2.6" :fill="`url(#${g('steel')})`" />
      <rect x="6.2" y="8" width="11.6" height="8" rx="1.4" fill="#173A5E" />
      <path d="m10.4 9.9 4.4 2.1-4.4 2.2V9.9Z" fill="#8EE4FF" />
      <g fill="#5D7186">
        <rect x="4.4" y="7" width="1.4" height="1.6" rx="0.4" />
        <rect x="4.4" y="10.6" width="1.4" height="1.6" rx="0.4" />
        <rect x="4.4" y="14.2" width="1.4" height="1.6" rx="0.4" />
        <rect x="18.2" y="7" width="1.4" height="1.6" rx="0.4" />
        <rect x="18.2" y="10.6" width="1.4" height="1.6" rx="0.4" />
        <rect x="18.2" y="14.2" width="1.4" height="1.6" rx="0.4" />
      </g>
    </g>

    <!-- UP 主：拟物徽章 -->
    <g v-else-if="name === 'people'" :filter="`url(#${g('shadow')})`">
      <circle cx="9" cy="8.5" r="3.4" :fill="`url(#${g('warm')})`" />
      <circle cx="16.6" cy="9.7" r="2.4" :fill="`url(#${g('steel')})`" />
      <path d="M2.8 19.2c.4-3.4 2.9-5.4 6.2-5.4s5.8 2 6.2 5.4H2.8Z" :fill="`url(#${g('blue')})`" />
      <path d="M16.5 14.2c2.4.1 4.2 1.8 4.6 4.4h-4.1l-.5-4.4Z" fill="#7B93A8" />
    </g>

    <!-- 合集：层叠盒子 -->
    <g v-else-if="name === 'collection'" :filter="`url(#${g('shadow')})`">
      <path d="m12 3 8.2 4.3L12 11.6 3.8 7.3 12 3Z" :fill="`url(#${g('glass')})`" stroke="#5E9CD6" stroke-opacity="0.5" />
      <path d="m3.8 10.8 8.2 4.3 8.2-4.3v3.3L12 18.4l-8.2-4.3v-3.3Z" :fill="`url(#${g('blue')})`" />
      <path d="m3.8 15 8.2 4.3 8.2-4.3v2.3L12 21.6l-8.2-4.3V15Z" fill="#6E8AA3" />
    </g>

    <!-- Mica 材质：半透明层 -->
    <g v-else-if="name === 'mica'" :filter="`url(#${g('shadow')})`">
      <rect x="3" y="4" width="13" height="10" rx="2.2" fill="#7FB6E8" fill-opacity="0.35" stroke="#9FD1FF" />
      <rect x="7" y="8" width="13" height="10" rx="2.2" :fill="`url(#${g('glass')})`" stroke="#7BB6EE" />
      <path d="M9 10.4h4.2M9 13h7" stroke="#3E7FC0" stroke-opacity="0.6" stroke-width="1" stroke-linecap="round" />
    </g>

    <!-- 常规线性图标 -->
    <g v-else-if="name === 'link'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
      <path d="M10 13.8a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7L11.3 6.8" />
      <path d="M14 10.2a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 1 0 5.7 5.7l1.3-1.3" />
    </g>
    <g v-else-if="name === 'search'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
      <circle cx="10.7" cy="10.7" r="6.2" />
      <path d="m15.4 15.4 4.2 4.2" />
    </g>
    <g v-else-if="name === 'play'" fill="currentColor">
      <path d="M8 5.6c0-.8.9-1.3 1.6-.9l9 6.4c.6.4.6 1.4 0 1.8l-9 6.4c-.7.5-1.6 0-1.6-.9V5.6Z" />
    </g>
    <g v-else-if="name === 'stop'" fill="currentColor">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </g>
    <g v-else-if="name === 'check'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m5 12.5 4.3 4.3L19 7" />
    </g>
    <g v-else-if="name === 'chevron'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="m9 6 6 6-6 6" />
    </g>
    <g v-else-if="name === 'back'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </g>
    <g v-else-if="name === 'close'" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
      <path d="M6 6l12 12M18 6 6 18" />
    </g>
    <g v-else-if="name === 'minimize'" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
      <path d="M5 12h14" />
    </g>
    <g v-else-if="name === 'maximize'" stroke="currentColor" stroke-width="1.5">
      <rect x="6" y="6" width="12" height="12" rx="1.2" />
    </g>
    <g v-else-if="name === 'sun'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3 6.7 6.7M17.3 17.3l1.4 1.4M18.7 5.3 17.3 6.7M6.7 17.3l-1.4 1.4" />
    </g>
    <g v-else-if="name === 'moon'" fill="currentColor">
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </g>
    <g v-else-if="name === 'folder'" :filter="`url(#${g('shadow')})`">
      <path d="M3 7.4c0-1.2 1-2.2 2.2-2.2h4l2 2.2h7.6c1.2 0 2.2 1 2.2 2.2v8.4c0 1.2-1 2.2-2.2 2.2H5.2A2.2 2.2 0 0 1 3 18V7.4Z" :fill="`url(#${g('warm')})`" />
      <path d="M3.4 9.6h17.2v8.2c0 1-.8 1.8-1.8 1.8H5.2c-1 0-1.8-.8-1.8-1.8V9.6Z" fill="#FFD77A" fill-opacity="0.75" />
    </g>
    <g v-else-if="name === 'refresh'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M19.5 9A8 8 0 0 0 6 6.5L4 8.5" />
      <path d="M4.5 15A8 8 0 0 0 18 17.5l2-2" />
      <path d="M4 4.5v4h4M20 19.5v-4h-4" />
    </g>
    <g v-else-if="name === 'info'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 10.8v6M12 7.6v.2" />
    </g>
    <g v-else-if="name === 'drag'" fill="currentColor">
      <circle cx="9" cy="6.5" r="1.5" /><circle cx="15" cy="6.5" r="1.5" />
      <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="17.5" r="1.5" /><circle cx="15" cy="17.5" r="1.5" />
    </g>
  </svg>
</template>

<style scoped lang="scss">
.fluent-icon { display: block; flex: none; }
</style>
