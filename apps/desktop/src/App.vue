<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { useAppState } from './composables/useAppState';
import TitleBar from './components/TitleBar.vue';
import NavPane from './components/NavPane.vue';
import DownloadPage from './components/download/DownloadPage.vue';
import QueuePage from './components/QueuePage.vue';
import SettingsPage from './components/SettingsPage.vue';
import ToastMessage from './components/ToastMessage.vue';
import './styles/fluent.css';
import './styles/layout.css';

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
  </div>
</template>
