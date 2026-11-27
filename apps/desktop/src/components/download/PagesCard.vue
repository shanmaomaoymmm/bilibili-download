<script setup lang="ts">
import { CODEC_OPTIONS, useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';
import FluentSelect from '../FluentSelect.vue';

const {
  videoInfo, selectedPages, togglePage, effectiveSelected,
  pageQuality, pageCodec, qualityOptionsFor, qualityLabelFor,
  fmtDuration, startPageDownload,
} = useAppState();

function qualityOpts(p: (typeof videoInfo.value)['pages'][number]) {
  return qualityOptionsFor(p).map((q) => ({ value: q, label: qualityLabelFor(q) }));
}
const codecOpts = [
  { value: '', label: '跟随批量' },
  ...CODEC_OPTIONS.map((c) => ({ value: c.value, label: c.label })),
];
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
        <fluent-checkbox
          class="page-check"
          :checked.prop="selectedPages.has(p.page)"
          @change="togglePage(p.page)"
        />
        <div class="page-no">{{ p.page }}</div>
        <div class="page-body">
          <div class="page-title">{{ p.part }}</div>
          <div class="page-sub tiny muted">{{ fmtDuration(p.duration) }} · {{ p.sizeMB }} MB</div>
          <div class="page-controls">
            <div class="select-sm">
              <FluentSelect v-model="pageQuality[p.page]" :options="qualityOpts(p)" />
            </div>
            <div class="select-sm">
              <FluentSelect v-model="pageCodec[p.page]" :options="codecOpts" />
            </div>
            <fluent-button class="page-download" size="small" appearance="primary" @click="startPageDownload(p)">
              <FluentIcon slot="start" name="download" :size="14" /> 下载
            </fluent-button>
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
  // 复选框与右侧编号之间留 16px（原 12px + 4px）；复选框用 margin-top
  // 相对行号（高约 24px）垂直居中，而不是贴着行顶。
  gap: 16px;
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
// 行号高约 24px、复选框高 16px，上边距 4px 使两者中线对齐。
.page-check { margin: 4px 0 0; flex: none; }
.page-no {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 600;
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
.select-sm {
  flex: 1 1 96px;
  min-width: 96px;
  max-width: 180px;
}
// 与左侧两个 FluentSelect 实际外框等高（34px）。
.page-download { margin-left: auto; flex: none; height: 34px; min-height: 34px; }

@media (max-width: 900px) {
  .select-sm { max-width: none; }
}
</style>
