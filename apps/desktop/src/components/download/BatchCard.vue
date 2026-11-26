<script setup lang="ts">
import { QUALITY_OPTIONS, useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';

const {
  batchQuality, codecOrder, dragCodec, force, running, downloadDir,
  onCodecDragStart, onCodecDragOver, onCodecDrop,
  startBatchDownload, stopDownload, effectiveSelected,
} = useAppState();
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
          @dragstart="onCodecDragStart(c)"
          @dragover="onCodecDragOver"
          @drop="onCodecDrop(c)"
          @dragend="dragCodec = null"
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
        <button class="btn primary" :disabled="running" @click="startBatchDownload">
          <FluentIcon name="download" :size="16" /> 开始下载（{{ effectiveSelected().length }} 个 P）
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
