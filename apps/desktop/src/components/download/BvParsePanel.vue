<script setup lang="ts">
import { computed } from 'vue';
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';
import FluentInput from '../FluentInput.vue';

const { kind, target, inspecting, doInspect, history, useHistory, formatTime } = useAppState();

const inputLabel = computed(() =>
  kind.value === 'user'
    ? 'UP 主空间链接或 UID'
    : kind.value === 'season'
      ? '合集链接或 season_id'
      : kind.value === 'series'
        ? '视频列表链接或 series_id'
        : '视频链接或 BV 号'
);
const inputPlaceholder = computed(() =>
  kind.value === 'user'
    ? '粘贴链接或输入 UID'
    : kind.value === 'season'
      ? '粘贴链接或输入 season_id'
      : kind.value === 'series'
        ? '粘贴链接或输入 series_id'
        : '粘贴链接或输入 BV 号'
);

function kindLabel(k: string): string {
  return k === 'user' ? 'UP主' : k === 'season' ? '合集' : k === 'series' ? '视频列表' : '视频';
}
function kindIcon(k: string): string {
  return k === 'user' ? 'people' : k === 'series' ? 'series' : k === 'season' ? 'collection' : 'film';
}
</script>

<template>
  <div class="card hero-card">
    <div class="hero-body">
          <label class="input-label">{{ inputLabel }}</label>
          <div class="parse-row">
            <div class="input-shell">
              <FluentInput v-model="target" :aria-label="inputLabel" :placeholder="inputPlaceholder" @enter="doInspect">
                <FluentIcon slot="start" name="link" :size="16" />
                <fluent-button
                  v-if="target"
                  slot="end"
                  class="input-clear"
                  appearance="subtle"
                  size="small"
                  aria-label="清空输入"
                  title="清空"
                  @click="target = ''"
                >
                  <FluentIcon name="close" :size="14" />
                </fluent-button>
              </FluentInput>
            </div>
            <fluent-button class="parse-btn" appearance="primary" :disabled.prop="inspecting" @click="doInspect">
              <FluentIcon slot="start" name="search" :size="16" /> {{ inspecting ? '解析中…' : '解析' }}
            </fluent-button>
          </div>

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
              <div class="tiny muted history-sub"><span class="mono">{{ h.kind === 'video' ? h.bvid : h.input.slice(0, 40) }}</span><span v-if="h.owner">{{ ` · ${h.owner}` }}</span></div>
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
  align-items: center;
  gap: 12px;

  .input-shell {
    flex: 1;
    min-width: 0;
    height: 48px;

    :deep(.f-input) {
      display: block;
      width: 100%;
      max-width: none;
      height: 48px;
    }

    :deep(fluent-text-input::part(root)) { height: 48px; }
    // f2d 聚焦时把 border-bottom 从 1px 改成 0，内容盒高度变化会让 start/end 图标下移 0.5px。
    // 保留 1px 透明底边，视觉不变但布局稳定。
    :deep(fluent-text-input:focus-within::part(root)) { border-bottom: 1px solid transparent; }
    :deep(svg) { pointer-events: none; }
  }

  .input-clear {
    width: 34px;
    height: 34px;
    min-width: 0;
    padding: 0;
    color: var(--text-3);
  }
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
// ID / BVID 用等宽便于辨认，UP 主昵称是自然语言，沿用正文 Segoe UI Variable Text，
// 避免中文落在 Cascadia Code 上回退后与数字字形割裂。
.history-sub {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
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
  &.kind-series { background: rgba(201, 123, 29, 0.14); color: #c97b1d; }
}
.history-time { flex: none; }

@media (max-width: 720px) {
  // 手机端历史记录也走单页信息流，不在卡片内单独滚动。
  .history-inline { flex: none; }
  .history-list { overflow: visible; }
}
</style>
