<script setup lang="ts">
import { ref } from 'vue';

const target = ref('');
const logs = ref<string[]>([]);

// GUI 骨架：后续通过 Tauri sidecar 启动 @bili/cli 的 --json 模式，
// 消费 stdout 的 NDJSON 更新此界面。当前仅为占位。
function onDownload() {
  logs.value.push(`[占位] 目标: ${target.value || '(空)'}`);
  logs.value.push('图形界面尚未接入 CLI，请当前使用命令行工具。');
}
</script>

<template>
  <main>
    <h1>Bilibili Downloader</h1>
    <p class="hint">GUI 骨架 · 当前版本请使用命令行</p>
    <input v-model="target" placeholder="BV号 / 空间链接 / 合集 / 列表" />
    <button @click="onDownload">下载</button>
    <pre>{{ logs.join('\n') }}</pre>
  </main>
</template>

<style>
main { font-family: system-ui, sans-serif; padding: 24px; max-width: 720px; }
h1 { font-size: 20px; }
.hint { color: #888; font-size: 13px; }
input { width: 100%; padding: 8px; box-sizing: border-box; }
button { margin-top: 12px; padding: 8px 16px; }
pre { white-space: pre-wrap; color: #444; font-size: 13px; }
</style>
