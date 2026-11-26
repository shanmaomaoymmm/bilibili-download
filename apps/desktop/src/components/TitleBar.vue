<script setup lang="ts">
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { dark, toggleTheme, windowAction } = useAppState();
</script>

<template>
  <header class="titlebar" data-tauri-drag-region>
    <div class="brand" data-tauri-drag-region>
      <FluentIcon name="app" :size="22" />
      <span class="brand-name" data-tauri-drag-region>B 站下载器</span>
    </div>
    <div class="window-actions">
      <button class="chrome-btn" title="浅色 / 深色" @click="toggleTheme">
        <FluentIcon :name="dark ? 'sun' : 'moon'" :size="15" />
      </button>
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
