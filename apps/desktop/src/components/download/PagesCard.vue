<script setup lang="ts">
import { CODEC_OPTIONS, useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';

const {
  videoInfo, selectedPages, togglePage, effectiveSelected,
  pageQuality, pageCodec, qualityOptionsFor, qualityLabelFor,
  fmtDuration, startPageDownload,
} = useAppState();
</script>

<template>
  <div v-if="videoInfo" class="card pages-card">
    <div class="card-head">
      <div>
        <h2 class="section-title">分 P 列表</h2>
        <p class="section-sub tiny">勾选要下载的分 P；一个都不选则下载全部</p>
      </div>
      <span class="badge">{{ effectiveSelected().length }} / {{ videoInfo.pages.length }} 选中</span>
    </div>
    <div class="pages-list">
      <div
        v-for="p in videoInfo.pages"
        :key="p.page"
        class="page-item"
        :class="{ picked: selectedPages.has(p.page) }"
      >
        <input
          type="checkbox"
          class="page-check"
          :checked="selectedPages.has(p.page)"
          @change="togglePage(p.page)"
        />
        <div class="page-no">{{ p.page }}</div>
        <div class="page-body">
          <div class="page-title">{{ p.part }}</div>
          <div class="page-sub tiny muted">{{ fmtDuration(p.duration) }} · {{ p.sizeMB }} MB</div>
          <div class="page-controls">
            <div class="field select-sm">
              <select v-model="pageQuality[p.page]">
                <option v-for="q in qualityOptionsFor(p)" :key="q" :value="q">{{ qualityLabelFor(q) }}</option>
              </select>
              <FluentIcon name="chevron" :size="11" />
            </div>
            <div class="field select-sm">
              <select v-model="pageCodec[p.page]">
                <option value="">跟随批量</option>
                <option v-for="c in CODEC_OPTIONS" :key="c.value" :value="c.value">{{ c.label }}</option>
              </select>
              <FluentIcon name="chevron" :size="11" />
            </div>
            <button class="btn small primary page-download" @click="startPageDownload(p)">
              <FluentIcon name="download" :size="14" /> 下载
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '../../styles/tokens' as *;

.pages-card { display: flex; flex-direction: column; min-height: 0; }
.pages-list { padding: 0 20px 8px; display: flex; flex-direction: column; max-height: 560px; overflow: auto; }
.page-item {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid var(--stroke);

  &:last-child { border-bottom: 0; }
  &.picked::before {
    content: "";
    position: absolute;
    left: -20px;
    top: 14px;
    bottom: 14px;
    width: 3px;
    border-radius: 0 2px 2px 0;
    background: var(--accent);
  }
}
.page-check { width: 16px; height: 16px; margin: 2px 0 0; flex: none; accent-color: var(--accent); cursor: pointer; }
.page-no {
  font-size: 22px;
  font-weight: 700;
  color: var(--accent);
  line-height: 1.1;
  min-width: 28px;
  text-align: center;
  flex: none;
  font-variant-numeric: tabular-nums;
}
.page-body { flex: 1; min-width: 0; }
.page-title {
  @include ellipsis;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}
.page-sub { margin-top: 2px; font-size: 12px; }
.page-controls { display: flex; align-items: center; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
.field.select-sm {
  height: 30px;
  flex: 1 1 96px;
  min-width: 96px;
  max-width: 180px;
  padding: 0 10px;

  select { font-size: 12px; padding-right: 12px; }
}
.page-download { margin-left: auto; flex: none; height: 30px; }

@media (max-width: 1100px) {
  .field.select-sm { max-width: none; }
}
</style>
