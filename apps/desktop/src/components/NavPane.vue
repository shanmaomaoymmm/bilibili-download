<script setup lang="ts">
import { computed } from 'vue';
import appIcon from '../assets/app-icon.png';
import { IS_WEB } from '../bridge';
import { APP_NAME, NAV_ITEMS } from '../constants';
import { useAppState } from '../composables/useAppState';
import { useImageCache } from '../composables/useImageCache';
import { tOptions } from '../i18n';
import FluentIcon from './FluentIcon.vue';
import FluentEmoji from './FluentEmoji.vue';

const { nav, activeCount, user, openUserSpace } = useAppState();
const { imageSrc } = useImageCache();
// 头像走本地缓存，避免 Win7 内置 WebView2 109 直接请求B站 CDN 时加载失败。
const avatarSrc = computed(() => (user.value.isLogin && user.value.face ? imageSrc(user.value.face) : ''));
const navItems = computed(() => tOptions(NAV_ITEMS));

/** 仅 Web 模式传入：桌面端作为侧栏底部导航项，手机端收进顶栏图标。 */
defineProps<{ webLogoutAction?: () => void }>();
</script>

<template>
  <div class="nav-sidebar">
    <div v-if="IS_WEB" class="nav-brand">
      <img class="nav-brand-icon" :src="appIcon" alt="" draggable="false" />
      <strong>{{ APP_NAME }}</strong>
    </div>
    <nav class="nav-pane card">
      <button class="nav-user" :title="user.isLogin ? $t('打开Bilibili个人主页') : $t('扫码登录')" @click="openUserSpace">
        <div class="avatar">
          <img v-if="user.isLogin && user.face" :src="avatarSrc" :alt="$t('头像')" referrerpolicy="no-referrer" />
          <FluentIcon v-else name="people" :size="22" />
        </div>
        <div class="nav-user-text">
          <strong>{{ user.isLogin ? user.uname || $t('已登录') : $t('登录') }}</strong>
          <span class="tiny muted">{{ user.isLogin ? $t('查看个人主页') : $t('扫码登录Bilibili') }}</span>
        </div>
      </button>
      <button
        v-for="item in navItems"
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
      <button
        v-if="webLogoutAction"
        class="nav-item nav-logout"
        type="button"
        :title="$t('退出 Web 登录（不影响Bilibili登录）')"
        :aria-label="$t('退出 Web 登录')"
        @click="webLogoutAction()"
      >
        <FluentEmoji name="logout" :size="22" />
        <span class="nav-logout-label">{{ $t('退出登录') }}</span>
      </button>
    </nav>
  </div>
</template>

<style scoped lang="scss">
.nav-sidebar {
  width: 216px;
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.nav-pane {
  width: 100%;
  flex: 1;
  min-height: 0;
  padding: 16px 10px 12px;
  display: flex;
  flex-direction: column;
}
.nav-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 8px;
  font-size: 13px;

  strong { font-weight: 600; letter-spacing: 0.2px; }
}
.nav-brand-icon {
  width: 26px;
  height: 26px;
  flex: none;
  display: block;
  border-radius: 7px;
}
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
// Web 退出登录复用导航项外观，固定在侧栏底部；悬停时用错误色提示这是会话退出。
.nav-logout {
  color: var(--text-2);

  &:hover { background: var(--hover); color: var(--error); }
}

@media (max-width: 720px) {
  .nav-sidebar { width: 100%; }

  .nav-pane {
    width: 100%;
    flex: none;
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
    gap: 4px;
    padding: 8px;
    overflow: visible;
    position: sticky;
    top: 8px;
    z-index: 10;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  }

  // 手机顶栏不展示品牌与账户，腾出空间给导航与退出图标。
  .nav-user, .nav-brand { display: none; }

  .nav-item {
    flex: 0 0 auto;
    height: 36px;
    margin: 0;
    padding: 0 8px;
    gap: 6px;
    font-size: 12px;
  }

  .nav-logout {
    display: inline-flex;
    flex: 0 0 36px;
    align-items: center;
    justify-content: center;
    gap: 0;
    width: 36px;
    height: 36px;
    margin-left: auto;
    border-radius: 8px;
    color: var(--text-2);

    .nav-logout-label { display: none; }
    &:hover { background: var(--hover); color: var(--accent); }
  }

  .nav-spacer { display: none; }
}
</style>
