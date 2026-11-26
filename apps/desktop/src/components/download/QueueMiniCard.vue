<script setup lang="ts">
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';

const { tasks, nav, activeCount, doneCount, overall, concurrency, cacheMB } = useAppState();
</script>

<template>
  <div class="card queue-card">
    <div class="card-head">
      <div>
        <h2 class="section-title">下载队列</h2>
        <p class="section-sub tiny">{{ activeCount }} 个进行中 · {{ doneCount }} 个已完成</p>
      </div>
      <fluent-button size="small" appearance="subtle" @click="nav = 'queue'">全部 <FluentIcon slot="end" name="chevron" :size="12" /></fluent-button>
    </div>
    <div class="mini-stats">
      <div class="stat"><span class="stat-num">{{ overall }}%</span><span class="tiny muted">整体进度</span></div>
      <div class="stat"><span class="stat-num">{{ concurrency }}</span><span class="tiny muted">并发线程</span></div>
      <div class="stat"><span class="stat-num">{{ cacheMB }}</span><span class="tiny muted">缓存 MB</span></div>
    </div>
    <div class="task-list compact">
      <div v-for="task in tasks.slice(0, 4)" :key="task.id" class="task-row">
        <div class="thumb" :class="task.status"><FluentIcon name="film" :size="20" /></div>
        <div class="task-main">
          <div class="task-title">{{ task.title }}</div>
          <div class="task-meta tiny muted">{{ task.quality }} · {{ task.codec }} · {{ task.detail }}</div>
          <div class="progress"><div class="progress-fill" :style="{ width: task.progress + '%' }"></div></div>
        </div>
        <span v-if="task.demo" class="demo-tag tiny">示例</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.queue-card { overflow: hidden; }
.mini-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 0 18px 12px; }
.stat {
  background: var(--field);
  border: 1px solid var(--stroke);
  border-radius: 9px;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.stat-num { font-size: 19px; font-weight: 600; letter-spacing: -0.3px; }
.task-list { padding: 0 10px 12px; display: flex; flex-direction: column; gap: 4px; }
.demo-tag { color: var(--text-3); border: 1px solid var(--stroke); border-radius: 5px; padding: 1px 5px; flex: none; }
</style>
