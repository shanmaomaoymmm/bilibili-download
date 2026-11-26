<script setup lang="ts">
import { NAV_ITEMS } from '../constants';
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { nav, activeCount, user, openUserSpace } = useAppState();
</script>

<template>
  <nav class="nav-pane card">
    <button class="nav-user" :title="user.isLogin ? '打开 B 站个人主页' : '扫码登录'" @click="openUserSpace">
      <div class="avatar">
        <img v-if="user.isLogin && user.face" :src="user.face" alt="头像" referrerpolicy="no-referrer" />
        <FluentIcon v-else name="people" :size="22" />
      </div>
      <div class="nav-user-text">
        <strong>{{ user.isLogin ? user.uname || '已登录' : '登录' }}</strong>
        <span class="tiny muted">{{ user.isLogin ? '查看个人主页' : '扫码登录 B 站' }}</span>
      </div>
    </button>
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

<style scoped lang="scss">
.nav-pane { width: 216px; flex: none; padding: 16px 10px 12px; display: flex; flex-direction: column; }
.nav-user {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 2px 8px 16px;
  text-align: left;
  border-radius: 8px;
  transition: background 0.16s ease;

  &:hover { background: var(--hover); }
}
.avatar {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: linear-gradient(145deg, #7fd3ff, #1a6fc4);
  box-shadow: 0 3px 10px rgba(20, 100, 180, 0.3);
  color: white;

  img { width: 100%; height: 100%; object-fit: cover; display: block; }
}
.nav-user-text { display: flex; flex-direction: column; gap: 2px; font-size: 12.5px; }
.nav-section-label { font-size: 10.5px; font-weight: 600; color: var(--text-3); padding: 0 10px 6px; letter-spacing: 0.6px; }
.nav-item {
  height: 40px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 11px;
  border-radius: 8px;
  color: var(--text-2);
  font-size: 13px;
  margin-bottom: 3px;
  text-align: left;

  &:hover { background: var(--hover); }
  &.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
}
.nav-count {
  margin-left: auto;
  background: var(--accent);
  color: white;
  border-radius: 9px;
  padding: 1px 7px;
  font-size: 10px;
  font-weight: 700;
}
.nav-spacer { flex: 1; }
</style>
