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
import './styles/fluent.scss';
import './styles/layout.scss';

const { nav, init, dispose } = useAppState();

onMounted(init);
onBeforeUnmount(dispose);
</script>

<template>
  <div class="app-shell">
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
  </div>
</template>

<style scoped lang="scss">
.app-shell {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: transparent;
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
