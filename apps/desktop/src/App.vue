<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { getWebSession, IS_WEB, type WebSession } from './bridge';
import { useAppState } from './composables/useAppState';
import TitleBar from './components/TitleBar.vue';
import NavPane from './components/NavPane.vue';
import DownloadPage from './components/download/DownloadPage.vue';
import QueuePage from './components/QueuePage.vue';
import SettingsPage from './components/SettingsPage.vue';
import ToastMessage from './components/ToastMessage.vue';
import LoginDialog from './components/LoginDialog.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';
import CloseDialog from './components/CloseDialog.vue';
import WebGate from './components/WebGate.vue';
import './styles/fluent.scss';
import './styles/layout.scss';

const { nav, modalOpen, init, dispose } = useAppState();

const session = ref<WebSession | null>(null);
// Web 模式需先通过会话门禁；Tauri 模式也必须从这里触发 init()，
// 否则登录态/历史/配置不会加载，关闭窗口的事件监听也不会注册。
const ready = ref(false);
let sessionTimer: ReturnType<typeof setInterval> | null = null;

async function start() {
  if (ready.value) return;
  ready.value = true;
  await init();
}

async function onGateDone() {
  session.value = await getWebSession();
  if (session.value.authenticated) await start();
}

/** Web 凭据 24 小时过期：定时检查会话，过期后回到登录页。 */
async function checkSession() {
  if (!IS_WEB || !ready.value) return;
  try {
    const latest = await getWebSession();
    if (!latest.authenticated) {
      ready.value = false;
      session.value = latest;
      dispose();
    }
  } catch {
    // 网络抖动忽略，下一轮再查
  }
}

onMounted(async () => {
  if (IS_WEB) {
    session.value = await getWebSession();
    if (!session.value.authenticated) return;
  }
  await start();
  if (IS_WEB) sessionTimer = setInterval(checkSession, 60_000);
});

onBeforeUnmount(() => {
  if (sessionTimer) clearInterval(sessionTimer);
  if (ready.value) dispose();
});
</script>

<template>
  <WebGate
    v-if="IS_WEB && session && !session.authenticated"
    :session="session"
    @done="onGateDone"
  />
  <div v-else-if="ready" class="app-shell" :class="{ 'modal-open': modalOpen, 'web-mode': IS_WEB }">
    <TitleBar v-if="!IS_WEB" />
    <div class="body">
      <NavPane />
      <main class="content">
        <DownloadPage v-if="nav === 'download'" />
        <QueuePage v-else-if="nav === 'queue'" />
        <SettingsPage v-else />
      </main>
    </div>
    <ToastMessage />
    <LoginDialog />
    <ConfirmDialog />
    <CloseDialog v-if="!IS_WEB" />
  </div>
</template>

<style scoped lang="scss">
.app-shell {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: transparent;
}

.app-shell.web-mode {
  height: 100dvh;
  background: var(--bg);
}

// 弹窗打开时直接模糊主体内容（而不是只靠遮罩的 backdrop-filter），
// 避免 WebView 对部分合成图层不生效、出现「页头清晰、卡片模糊」的割裂感。
.app-shell > .titlebar,
.app-shell > .body {
  transition: filter 0.18s ease;
}
.app-shell.modal-open > .titlebar,
.app-shell.modal-open > .body {
  filter: blur(4px);
}

.body {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: 12px;
  padding: 0 12px 12px;
}

.content {
  flex: 1;
  min-width: 0;
}

// 手机：导航移到顶部横向排列，内容全宽，取消桌面端的最小高度约束。
@media (max-width: 720px) {
  .app-shell.web-mode .body {
    flex-direction: column;
    gap: 8px;
    padding: 8px;
  }

  .app-shell.web-mode .content {
    min-height: 0;
    overflow: auto;
  }
}
</style>
