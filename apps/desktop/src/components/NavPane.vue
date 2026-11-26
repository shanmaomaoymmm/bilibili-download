<script setup lang="ts">
import { NAV_ITEMS } from '../constants';
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { nav, doneCount, activeCount } = useAppState();
</script>

<template>
  <nav class="nav-pane card">
    <div class="nav-user">
      <div class="avatar"><FluentIcon name="people" :size="22" /></div>
      <div class="nav-user-text">
        <strong>我的下载库</strong>
        <span class="tiny muted">{{ doneCount }} 个已完成</span>
      </div>
    </div>
    <div class="nav-section-label">工作区</div>
    <button
      v-for="item in NAV_ITEMS"
      :key="item.key"
      class="nav-item"
      :class="{ active: nav === item.key }"
      @click="nav = item.key"
    >
      <FluentIcon :name="item.icon" :size="20" />
      <span>{{ item.label }}</span>
      <span v-if="item.key === 'queue' && activeCount" class="nav-count">{{ activeCount }}</span>
    </button>
    <div class="nav-spacer"></div>
  </nav>
</template>
