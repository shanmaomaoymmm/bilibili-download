<script setup lang="ts">
import { QUALITY_OPTIONS, useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';

const {
  batchQuality, codecOrder, dragCodec, force, running, downloadDir,
  onCodecDragStart, onCodecDragOver, onCodecDrop, endCodecDrag,
  startBatchDownload, startListBatchDownload, stopDownload, effectiveSelected,
  listInfo, listSelected,
} = useAppState();

// 视频页按分 P 计数；列表页按勾选的视频数计数。
const isList = () => !!listInfo.value;
const selectedCount = () => (isList() ? listSelected.value.size : effectiveSelected().length);
const unitLabel = () => (isList() ? (listInfo.value?.source === 'user' ? '投稿' : '视频') : '个 P');
const handleStart = () => (isList() ? startListBatchDownload() : startBatchDownload());
</script>

<template>
  <div class="card batch-card">
    <div class="card-head">
      <div>
        <h2 class="section-title">批量操作</h2>
        <p class="section-sub tiny">拖动编码调整优先级</p>
      </div>
    </div>
    <div class="batch-body">
      <label class="input-label">清晰度</label>
      <div class="field">
        <select v-model="batchQuality">
          <option v-for="q in QUALITY_OPTIONS" :key="q.value" :value="q.value">{{ q.label }}</option>
        </select>
        <FluentIcon name="chevron" :size="13" />
      </div>

      <label class="input-label">编码优先级 <span class="tiny muted">左右拖动，越靠前越优先</span></label>
      <div class="codec-sort">
        <div
          v-for="(c, i) in codecOrder"
          :key="c"
          class="codec-sort-item"
          :class="{ dragging: dragCodec === c }"
          draggable="true"
          @dragstart="onCodecDragStart(c, $event)"
          @dragover="onCodecDragOver"
          @drop="onCodecDrop(c, $event)"
          @dragend="endCodecDrag"
        >
          <span class="sort-index">{{ i + 1 }}</span>
          <span class="sort-label">{{ c.toUpperCase() }}</span>
          <FluentIcon name="drag" :size="12" />
        </div>
      </div>

      <label class="toggle-line batch-force">
        <button class="switch" :class="{ on: force }" @click="force = !force"></button>
        <span>强制重新下载</span>
      </label>

      <div class="batch-actions">
        <button v-if="running" class="btn" @click="stopDownload"><FluentIcon name="stop" :size="14" /> 停止</button>
        <button class="btn primary" :disabled="running || selectedCount() === 0" @click="handleStart">
          <FluentIcon name="download" :size="16" /> 开始下载（{{ selectedCount() }} {{ unitLabel() }}）
        </button>
      </div>
    </div>
  </div>

  <div class="card path-card">
    <FluentIcon name="folder" :size="20" />
    <div>
      <div class="tiny muted">下载目录</div>
      <div class="mono tiny">{{ downloadDir }}</div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.batch-body {
  padding: 0 20px 20px;
  flex: 1;
  display: flex;
  flex-direction: column;

  .input-label {
    margin: 16px 0 8px;

    &:first-child { margin-top: 0; }
  }
}
.codec-sort { display: flex; gap: 8px; }
.codec-sort-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 40px;
  border: 1px solid var(--stroke-strong);
  border-radius: 8px;
  background: var(--field);
  cursor: grab;
  user-select: none;
  transition: box-shadow 0.15s ease, border-color 0.15s ease;

  &:hover { border-color: var(--accent); }
  &.dragging {
    opacity: 0.5;
    cursor: grabbing;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
  }
}
.sort-index {
  width: 17px;
  height: 17px;
  border-radius: 5px;
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 700;
  color: white;
  background: var(--accent);
  flex: none;
}
.sort-label { font-size: 12px; font-weight: 600; }
.batch-force { margin-top: 16px; }
.batch-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: auto;
  padding-top: 16px;

  .btn { width: 100%; justify-content: center; }
}

@media (max-width: 1100px) {
  .batch-actions { margin-top: 16px; }
}
</style>
