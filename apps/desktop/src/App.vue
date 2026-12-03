<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { getWebSession, IS_WEB, PLATFORM_OPAQUE, webLogout, type WebSession } from './bridge';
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
import UpgradeNoticeDialog from './components/UpgradeNoticeDialog.vue';
import WebGate from './components/WebGate.vue';
import './styles/fluent.scss';
import './styles/layout.scss';

const { nav, modalOpen, init, dispose } = useAppState();

// 顶栏切换页面时把内容区滚回顶部；桌面端各页面自带滚动容器，这里
// 只影响手机端唯一的 .content 滚动容器（对不滚动的容器赋值无副作用）。
const contentEl = ref<HTMLElement | null>(null);
watch(nav, async () => {
  await nextTick();
  if (contentEl.value) contentEl.value.scrollTop = 0;
});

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

/** 退出 Web 会话（只清远程登录 Cookie，不影响 B 站账号的登录态）。 */
async function logoutWeb() {
  await webLogout();
  session.value = await getWebSession();
  ready.value = false;
  dispose();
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
  <div
    v-else-if="ready"
    class="app-shell"
    :class="{ 'modal-open': modalOpen, 'web-mode': IS_WEB, 'opaque': PLATFORM_OPAQUE }"
  >
    <div v-if="IS_WEB" class="web-logout-wrap">
      <fluent-button class="web-logout" appearance="outline" title="退出 Web 登录（不影响 B 站登录）" @click="logoutWeb">
        退出登录
      </fluent-button>
    </div>
    <TitleBar v-if="!IS_WEB" />
    <div class="body">
      <NavPane :web-logout-action="IS_WEB ? logoutWeb : undefined" />
      <main ref="contentEl" class="content">
        <DownloadPage v-if="nav === 'download'" />
        <QueuePage v-else-if="nav === 'queue'" />
        <SettingsPage v-else />
      </main>
    </div>
    <ToastMessage />
    <LoginDialog />
    <ConfirmDialog />
    <CloseDialog v-if="!IS_WEB" />
    <UpgradeNoticeDialog v-if="!IS_WEB" />
  </div>
</template>

<style scoped lang="scss">
.app-shell {
  position: relative;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: transparent;
}

.app-shell.web-mode {
  height: 100dvh;
  background: var(--bg);
}

// Linux 与鸿蒙没有窗口背景材质，也不支持系统强调色（参照 Web 策略）：
// 根节点用不透明底色，半透明卡片在其上正常渲染。
.app-shell.opaque {
  background: var(--bg);
}

// 弹窗打开时直接模糊主体内容（而不是只靠遮罩的 backdrop-filter），
// 避免 WebView 对部分合成图层不生效、出现「页头清晰、卡片模糊」的割裂感。
.app-shell > .titlebar,
.app-shell > .body,
.app-shell > .web-logout-wrap {
  transition: filter 0.18s ease;
}
.app-shell.modal-open > .titlebar,
.app-shell.modal-open > .body,
.app-shell.modal-open > .web-logout-wrap {
  filter: blur(4px);
}

// Web 没有原生标题栏，右上角常驻一个「退出 Web 登录」按钮。仅清远程会话 Cookie，
// 与设置页里的「退出登录 B 站账号」完全不同。
.web-logout-wrap {
  position: absolute;
  top: 8px;
  right: 18px;
  z-index: 5;

  fluent-button { --borderRadiusMedium: 8px; }
}

.body {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: 12px;
  padding: 0 12px 12px;
}

// Web 模式没有 TitleBar，需自行留出顶部边距，避免内容贴住浏览器地址栏。
.app-shell.web-mode .body {
  padding-top: 12px;
}

.content {
  flex: 1;
  min-width: 0;
}

// 手机：导航移到顶部横向排列，内容全宽，取消桌面端的最小高度约束。
@media (max-width: 720px) {
  // 手机端退出登录改为顶栏里的 Fluent 图标（见 NavPane）。
  .web-logout-wrap { display: none; }
  .app-shell.web-mode .body {
    flex-direction: column;
    gap: 8px;
    padding: 8px;
  }

  // 唯一的滚动容器：卡片内部不再各自滚动，整页信息流由这里统一滚动。
  .app-shell.web-mode .content {
    min-height: 0;
    overflow: auto;
  }
}
</style>
