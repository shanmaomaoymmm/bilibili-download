<script setup lang="ts">
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';

const { tasks, nav, activeCount, doneCount, overall, concurrency, cacheMB } = useAppState();
</script>

<template>
  <div class="card queue-card">
    <div class="card-head">
      <div>
        <h2 class="section-title">{{ $t('下载队列') }}</h2>
        <p class="section-sub tiny">{{ $t('{active} 个进行中 · {done} 个已完成', { active: activeCount, done: doneCount }) }}</p>
      </div>
      <fluent-button size="small" appearance="subtle" @click="nav = 'queue'">{{ $t('全部') }}<FluentIcon slot="end" name="chevron" :size="12" /></fluent-button>
    </div>
    <div class="mini-stats">
      <div class="stat"><span class="stat-num">{{ overall }}%</span><span class="tiny muted">{{ $t('整体进度') }}</span></div>
      <div class="stat"><span class="stat-num">{{ concurrency }}</span><span class="tiny muted">{{ $t('并发线程') }}</span></div>
      <div class="stat"><span class="stat-num">{{ cacheMB }}</span><span class="tiny muted">{{ $t('缓存 MB') }}</span></div>
    </div>
    <div class="task-list compact">
      <div v-for="task in tasks.slice(0, 4)" :key="task.id" class="task-row">
        <div class="thumb" :class="task.status"><FluentIcon name="film" :size="20" /></div>
        <div class="task-main">
          <div class="task-title">{{ task.title }}</div>
          <div class="task-meta tiny muted">{{ task.quality }} · {{ task.codec }} · {{ task.detail }}</div>
          <div class="progress"><div class="progress-fill" :style="{ width: task.progress + '%' }"></div></div>
        </div>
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
.stat-num { font-size: 19px; font-weight: 600; letter-spacing: -0.3px; font-variant-numeric: tabular-nums; }
.task-list { padding: 0 10px 12px; display: flex; flex-direction: column; gap: 4px; }
</style>
