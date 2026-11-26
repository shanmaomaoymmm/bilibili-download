<script setup lang="ts">
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { tasks, clearQueue } = useAppState();

function statusLabel(status: string): string {
  if (status === 'running') return '下载中';
  if (status === 'done') return '已完成';
  if (status === 'failed') return '失败';
  return '排队中';
}
</script>

<template>
  <section class="page">
    <div class="page-head">
      <div>
        <h1>任务队列</h1>
        <p class="section-sub">实时查看每个分 P 的下载与合成状态。</p>
      </div>
      <fluent-button @click="clearQueue"><FluentIcon slot="start" name="refresh" :size="15" /> 清空队列</fluent-button>
    </div>
    <div class="card queue-page-card">
      <div v-for="task in tasks" :key="task.id" class="task-row large">
        <div class="thumb large" :class="task.status"><FluentIcon name="film" :size="25" /></div>
        <div class="task-main">
          <div class="task-title">{{ task.title }}</div>
          <div class="task-meta tiny muted">{{ task.bvid }} · {{ task.quality }} · {{ task.codec }}</div>
          <div class="progress"><div class="progress-fill" :style="{ width: task.progress + '%' }"></div></div>
          <div class="task-detail tiny muted">{{ task.detail }}</div>
        </div>
        <span class="badge" :class="task.status === 'done' ? 'success' : task.status === 'failed' ? 'warn' : ''">
          {{ statusLabel(task.status) }}
        </span>
      </div>
      <div v-if="!tasks.length" class="empty-state muted">队列为空，去「下载」页添加任务吧。</div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.queue-page-card { padding: 8px 12px; }
.task-row.large {
  padding: 14px 8px;
  border-bottom: 1px solid var(--stroke);

  &:last-child { border-bottom: 0; }
  .task-title { font-size: 13.5px; }
}
.task-detail { margin-top: 5px; }
</style>
