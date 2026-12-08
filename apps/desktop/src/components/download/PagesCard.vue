<script setup lang="ts">
import { t } from '../../i18n';
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';
import FluentSelect from '../FluentSelect.vue';

const {
  videoInfo, selectedPages, togglePage, isAllPagesSelected, toggleAllPages, effectiveSelected,
  pageQuality, pageCodec, qualityOptionsFor, qualityLabelFor, codecOptionsFor, codecLabelFor,
  fmtDuration, startPageDownload,
} = useAppState();

type Page = (typeof videoInfo.value)['pages'][number];
function qualityOpts(p: Page) {
  return qualityOptionsFor(p).map((q) => ({ value: q, label: qualityLabelFor(q) }));
}
// 编码选项：首项「默认」= 跟随批量，其余为该分 P 探测出的可下载编码。
function codecOpts(p: Page) {
  return [
    { value: '', label: t('默认') },
    ...codecOptionsFor(p).map((c) => ({ value: c, label: codecLabelFor(c) })),
  ];
}
</script>

<template>
  <div v-if="videoInfo" class="card pages-card">
    <div class="card-head">
      <div>
        <h2 class="section-title">{{ $t('分 P 列表') }}</h2>
        <p class="section-sub tiny">{{ $t('勾选要下载的分 P；默认全选，可点「全选」快速切换') }}</p>
      </div>
      <div class="head-actions">
        <label class="select-all">
          <fluent-checkbox
            :checked.prop="isAllPagesSelected()"
            @change="toggleAllPages"
          />
          <span>{{ $t('全选') }}</span>
        </label>
        <span class="badge">{{ $t('{selected} / {total} 选中', { selected: effectiveSelected().length, total: videoInfo.pages.length }) }}</span>
      </div>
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
        <div class="page-no">P{{ p.page }}</div>
        <div class="page-body">
          <div class="page-title">{{ p.part }}</div>
          <div class="page-sub tiny muted">{{ fmtDuration(p.duration) }} · {{ p.sizeMB }} MB</div>
          <div class="page-controls">
            <div class="select-sm">
              <FluentSelect v-model="pageQuality[p.page]" :options="qualityOpts(p)" />
            </div>
            <div class="select-sm">
              <FluentSelect v-model="pageCodec[p.page]" :options="codecOpts(p)" />
            </div>
            <fluent-button class="page-download" size="small" appearance="primary" @click="startPageDownload(p)">
              <FluentIcon slot="start" name="download" :size="14" />{{ $t('下载') }}</fluent-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '../../styles/tokens' as *;

.pages-card { display: flex; flex-direction: column; min-height: 0; }
.head-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  flex: none;
}
.select-all {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;

  fluent-checkbox { flex: none; margin: 0; }
}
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
  // 视口外的分 P 行跳过布局/绘制；分 P 下拉是 top-layer popover，不受裁剪影响。
  // contain-intrinsic-size 给占位高度，避免滚动条跳动。
  content-visibility: auto;
  contain-intrinsic-size: auto 108px;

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
  min-width: 36px;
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

@media (max-width: 720px) {
  // 单页信息流：取消分 P 卡片内部滚动，让列表自然展开由外层页面滚动。
  .pages-list { max-height: none; overflow: visible; padding: 0 12px 8px; }
  .card-head { flex-wrap: wrap; }
  .head-actions { flex-wrap: wrap; gap: 8px; }
  .page-item { gap: 10px; }
  .page-no { min-width: 28px; }
  // 与投稿列表一致：两列放下拉，下载按钮独占整行，避免窄屏重叠。
  .page-controls {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin: 10px 0 0;
  }
  .select-sm { min-width: 0; max-width: none; }
  .page-download { grid-column: 1 / -1; width: 100%; }
}
</style>
