<script setup lang="ts">
import { computed } from 'vue';
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';
import FluentInput from '../FluentInput.vue';

const { kind, target, inspecting, doInspect, history, useHistory, formatTime } = useAppState();

const inputLabel = computed(() =>
  kind.value === 'user' ? 'UP 主空间链接或 UID' : kind.value === 'season' ? '合集链接' : '视频链接或 BV 号'
);
const inputPlaceholder = computed(() =>
  kind.value === 'user'
    ? 'https://space.bilibili.com/946974 或 UID'
    : kind.value === 'season'
      ? 'https://space.bilibili.com/xxx/lists/yyy?type=season'
      : 'BV1AoHhzwEjA 或 https://www.bilibili.com/video/...'
);

function kindLabel(k: string): string {
  return k === 'user' ? 'UP主' : k === 'season' ? '合集' : '视频';
}
function kindIcon(k: string): string {
  return k === 'user' ? 'people' : k === 'season' ? 'collection' : 'film';
}
</script>

<template>
  <div class="card hero-card">
    <div class="hero-body">
          <label class="input-label">{{ inputLabel }}</label>
          <div class="parse-row">
            <div class="input-large">
              <FluentInput v-model="target" :placeholder="inputPlaceholder" @enter="doInspect" />
            </div>
            <fluent-button appearance="subtle" size="small" @click="target = ''">清空</fluent-button>
          </div>
          <fluent-button class="parse-btn" appearance="primary" :disabled="inspecting" @click="doInspect">
            <FluentIcon slot="start" name="search" :size="16" /> {{ inspecting ? '解析中…' : '解析' }}
          </fluent-button>

      <!-- 历史记录并入解析面板，无独立卡片 -->
      <div class="history-inline">
        <div class="history-inline-head">
          <span>历史记录</span>
          <span class="tiny muted">{{ history.length }} 条 · 点击条目重新解析</span>
        </div>
        <div v-if="!history.length" class="empty-state tiny muted">暂无解析记录</div>
        <div v-else class="history-list">
          <button v-for="h in history" :key="h.bvid" class="history-item" @click="useHistory(h)">
            <FluentIcon :name="kindIcon(h.kind)" :size="16" />
            <div class="history-main">
              <div class="task-title">{{ h.title }}</div>
              <div class="tiny muted mono">{{ h.kind === 'video' ? h.bvid : h.input.slice(0, 40) }}{{ h.owner ? ` · ${h.owner}` : '' }}</div>
            </div>
            <div class="history-meta">
              <span class="history-kind" :class="`kind-${h.kind}`">{{ kindLabel(h.kind) }}</span>
              <span class="tiny muted history-time">{{ formatTime(h.at) }}</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.parse-row {
  display: flex;
  gap: 12px;

  .input-large { flex: 1; min-width: 0; display: flex; }
  fluent-button { flex: none; align-self: center; }
}
.parse-btn { height: 48px; flex: none; }
.history-inline {
  margin-top: 24px;
  flex: 1;
  min-height: 0;
  border-top: 1px solid var(--stroke);
  display: flex;
  flex-direction: column;

  .empty-state { flex: 1; display: grid; place-items: center; padding: 0; }
}
.history-inline-head { display: flex; align-items: baseline; gap: 10px; padding: 16px 8px 8px; font-size: 13px; font-weight: 600; }
.history-list { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; }
.history-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 8px;
  text-align: left;
  width: 100%;
  border-bottom: 1px solid var(--stroke);

  &:last-child { border-bottom: 0; }
  &:hover { background: var(--hover); border-radius: 8px; }
}
.history-main { flex: 1; min-width: 0; }
.history-meta {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}
.history-kind {
  font-size: 11px;
  line-height: 1.4;
  padding: 1px 7px;
  border-radius: 5px;
  white-space: nowrap;

  &.kind-video { background: var(--accent-soft); color: var(--accent); }
  &.kind-user { background: rgba(127, 119, 221, 0.14); color: #8b83e8; }
  &.kind-season { background: rgba(29, 158, 117, 0.14); color: #1d9e75; }
}
.history-time { flex: none; }
</style>
