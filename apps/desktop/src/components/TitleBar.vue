<script setup lang="ts">
import appIcon from '../assets/app-icon.png';
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { windowAction } = useAppState();
</script>

<template>
  <header class="titlebar" data-tauri-drag-region>
    <div class="brand" data-tauri-drag-region>
      <img class="brand-icon" :src="appIcon" alt="" draggable="false" />
      <span class="brand-name" data-tauri-drag-region>Bilibili Downloader</span>
    </div>
    <div class="window-actions">
      <button class="chrome-btn" title="最小化" @click="windowAction('min')">
        <FluentIcon name="minimize" :size="14" />
      </button>
      <button class="chrome-btn" title="最大化" @click="windowAction('max')">
        <FluentIcon name="maximize" :size="13" />
      </button>
      <button class="chrome-btn close" title="关闭" @click="windowAction('close')">
        <FluentIcon name="close" :size="14" />
      </button>
    </div>
  </header>
</template>

<style scoped lang="scss">
.titlebar {
  height: 46px;
  flex: none;
  display: flex;
  align-items: center;
  padding: 0 4px 0 16px;
  gap: 12px;
  user-select: none;
}

.brand { display: flex; align-items: center; gap: 9px; }
.brand-icon { width: 22px; height: 22px; flex: none; display: block; user-select: none; }
.brand-name { font-size: 13px; font-weight: 600; letter-spacing: 0.2px; }
.window-actions { margin-left: auto; display: flex; align-items: center; }
.chrome-btn {
  width: 42px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  color: var(--text-2);

  &:hover { background: var(--hover); }
  &.close:hover { background: #c42b1c; color: white; }
}
</style>
