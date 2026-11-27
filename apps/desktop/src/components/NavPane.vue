<script setup lang="ts">
import { NAV_ITEMS } from '../constants';
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';
import FluentEmoji from './FluentEmoji.vue';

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
    <button
      v-for="item in NAV_ITEMS"
      :key="item.key"
      class="nav-item"
      :class="{ active: nav === item.key }"
      @click="nav = item.key"
    >
      <FluentEmoji :name="item.icon" :size="22" />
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
  padding: 16px 8px;
  margin-bottom: 8px;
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
  background: linear-gradient(145deg, var(--accent-hover), var(--accent));
  box-shadow: 0 3px 10px var(--accent-ring);
  color: var(--accent-on);

  img { width: 100%; height: 100%; object-fit: cover; display: block; }
}
.nav-user-text { display: flex; flex-direction: column; gap: 2px; font-size: 12.5px; }
.nav-item {
  height: 40px;
  display: flex;
  align-items: center;
  gap: 11px;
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
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.nav-spacer { flex: 1; }

@media (max-width: 720px) {
  .nav-pane {
    width: 100%;
    flex: none;
    flex-direction: row;
    align-items: center;
    gap: 4px;
    padding: 8px;
    overflow-x: auto;
  }

  .nav-user {
    width: auto;
    margin: 0;
    padding: 4px 8px 4px 4px;
  }

  .nav-user-text { display: none; }

  .nav-item {
    flex: none;
    height: 36px;
    margin: 0;
    padding: 0 10px;
  }

  .nav-spacer { display: none; }
}
</style>
