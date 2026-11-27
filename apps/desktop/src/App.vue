<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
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
import './styles/fluent.scss';
import './styles/layout.scss';

const { nav, modalOpen, init, dispose } = useAppState();

onMounted(init);
onBeforeUnmount(dispose);
</script>

<template>
  <div class="app-shell" :class="{ 'modal-open': modalOpen }">
    <TitleBar />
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
    <CloseDialog />
  </div>
</template>

<style scoped lang="scss">
.app-shell {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: transparent;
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
  // overflow: auto;
  // padding: 2px 4px 10px 0;
}
</style>
