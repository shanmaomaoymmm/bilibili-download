<script setup lang="ts">
import { computed } from 'vue';
import { QUALITY_OPTIONS, useAppState } from '../../composables/useAppState';
import { t, tOptions } from '../../i18n';
import CodecSort from '../CodecSort.vue';
import FluentIcon from '../FluentIcon.vue';
import FluentSelect from '../FluentSelect.vue';

const {
  batchQuality, codecOrder, force, downloadDir, changeDownloadDir,
  startBatchDownload, startListBatchDownload, effectiveSelected,
  listInfo, listSelected,
} = useAppState();

// 视频页按分 P 计数；列表页按勾选的视频数计数。
const qualityOptions = computed(() => tOptions(QUALITY_OPTIONS));
const isList = () => !!listInfo.value;
const selectedCount = () => (isList() ? listSelected.value.size : effectiveSelected().length);
const unitLabel = () => t(isList() ? (listInfo.value?.source === 'user' ? '投稿' : '视频') : '个 P');
const handleStart = () => (isList() ? startListBatchDownload() : startBatchDownload());
// 下载页只负责发起：按钮始终可点（多任务自动排队）；无选中时由 start* 提示「请选择视频」。
</script>

<template>
  <div class="card batch-card">
    <div class="card-head">
      <div>
        <h2 class="section-title">{{ $t('批量操作') }}</h2>
        <p class="section-sub tiny">{{ $t('拖动编码调整优先级') }}</p>
      </div>
    </div>
    <div class="batch-body">
      <label class="input-label">{{ $t('清晰度') }}</label>
      <FluentSelect v-model="batchQuality" :options="qualityOptions" />

      <label class="input-label">{{ $t('编码优先级') }}</label>
      <CodecSort v-model="codecOrder" />

      <label class="toggle-line batch-force">
        <fluent-switch :checked.prop="force" @change="force = ($event.target as HTMLInputElement).checked"></fluent-switch>
        <span>{{ $t('强制重新下载') }}</span>
      </label>

      <div class="batch-actions">
        <fluent-button appearance="primary" @click="handleStart">
          <FluentIcon slot="start" name="download" :size="16" /> {{ $t('开始下载（{count} {unit}）', { count: selectedCount(), unit: unitLabel() }) }}
        </fluent-button>
      </div>
    </div>

    <!-- 并入批量卡片底部，使右栏只有一张卡片且与左栏卡片底边对齐；点击弹出系统文件夹选择框 -->
    <button class="path-card path-block" type="button" :title="$t('点击更改下载目录')" @click="changeDownloadDir">
      <FluentIcon name="folder" :size="20" />
      <div class="path-text">
        <div class="tiny muted">{{ $t('下载目录') }}<span class="path-hint">{{ $t('（点击更改）') }}</span></div>
        <div class="tiny path-value">{{ downloadDir }}</div>
      </div>
      <FluentIcon class="path-chevron" name="chevron" :size="14" />
    </button>
  </div>
</template>

<style scoped lang="scss">
.batch-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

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
.batch-force { margin-top: 16px; }
.path-block {
  flex: none;
  border-top: 1px solid var(--stroke);

  // 路径是自然语言文本，沿用正文 Segoe UI Variable Text（不用等宽字体）；
  // 仅数字保持等宽对齐，长路径省略显示避免撑破卡片。
  // 改成 button 后重置浏览器默认按钮样式，保留卡片原有视觉与布局。
  &.path-card {
    width: 100%;
    text-align: left;
    color: inherit;
    font: inherit;
    cursor: pointer;
    transition: background 120ms var(--curveDecelerateMid, ease);

    &:hover { background: var(--hover); }
    &:active { background: var(--pressed, var(--hover)); }
  }
  .path-text { flex: 1; min-width: 0; }
  .path-hint { color: var(--text-3); }
  .path-chevron { flex: none; color: var(--text-3); }
  .path-value {
    font-variant-numeric: tabular-nums;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
.batch-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: auto;
  padding-top: 40px;

  fluent-button { width: 100%; }
}

@media (max-width: 900px) {
  .batch-actions { margin-top: 20px; padding-top: 0; }
}
</style>
