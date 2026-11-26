<script setup lang="ts">
import { computed } from 'vue';
import { CODEC_OPTIONS, useAppState } from '../../composables/useAppState';
import type { InspectItem } from '../../types';
import FluentIcon from '../FluentIcon.vue';

const props = defineProps<{ item: InspectItem }>();

const {
  listSelected, itemPages, toggleListItem, isItemAllPages, toggleItemAllPages,
  toggleItemPage, batchQuality, codecOrder, fmtDuration, startItemDownload, running,
} = useAppState();

const picked = computed(() => listSelected.value.has(props.item.index));
const selectedPagesForItem = computed(() => itemPages.value[props.item.index] || new Set<number>());
const allPicked = computed(() => isItemAllPages(props.item.index));
const hasMultiPage = computed(() => props.item.pages.length > 1);
const pageLabel = computed(() => {
  if (!hasMultiPage.value) return '';
  const n = selectedPagesForItem.value.size;
  return n === props.item.pages.length ? '全部分 P' : `${n} 个分 P`;
});
// 单项下载时按当前编码顺序；页内编码下拉留作占位（跟随批量）。
const itemCodec = computed(() => codecOrder.value[0] || 'avc');
</script>

<template>
  <div class="list-item" :class="{ picked }">
    <div class="item-top">
      <input
        type="checkbox"
        class="item-check"
        :checked="picked"
        @change="toggleListItem(item.index)"
      />
      <div class="cover">
        <img v-if="item.pic" :src="item.pic" alt="封面" referrerpolicy="no-referrer" />
        <FluentIcon v-else name="film" :size="18" />
      </div>
      <div class="item-no">{{ item.index }}</div>
      <div class="item-body">
        <div class="item-title" :title="item.title">{{ item.title }}</div>
        <div class="item-sub tiny muted">
          <span v-if="item.duration">{{ fmtDuration(item.duration) }}</span>
          <span v-if="item.owner"> · {{ item.owner }}</span>
          <span v-if="hasMultiPage"> · {{ item.pages.length }} 个分 P</span>
        </div>
      </div>
    </div>

    <div class="item-controls">
      <div class="field select-sm">
        <select :value="batchQuality" disabled>
          <option value="auto">自动最高</option>
        </select>
        <FluentIcon name="chevron" :size="11" />
      </div>
      <div class="field select-sm">
        <select :value="itemCodec" disabled>
          <option v-for="c in CODEC_OPTIONS" :key="c.value" :value="c.value">{{ c.label }}</option>
        </select>
        <FluentIcon name="chevron" :size="11" />
      </div>

      <!-- 多 P 视频：编码下拉右侧的分 P 多选下拉 -->
      <details v-if="hasMultiPage" class="page-menu">
        <summary class="field select-sm page-summary">
          <span>{{ pageLabel }}</span>
          <FluentIcon name="chevron" :size="11" />
        </summary>
        <div class="page-popover">
          <label class="page-option all-option">
            <input
              type="checkbox"
              :checked="allPicked"
              @change="toggleItemAllPages(item.index)"
            />
            <span>选择全部</span>
          </label>
          <div class="page-divider"></div>
          <label
            v-for="p in item.pages"
            :key="p.page"
            class="page-option"
          >
            <input
              type="checkbox"
              :checked="selectedPagesForItem.has(p.page)"
              @change="toggleItemPage(item.index, p.page)"
            />
            <span class="page-opt-label">P{{ p.page }} · {{ p.part }}</span>
            <span class="tiny muted page-opt-dur" v-if="p.duration">{{ fmtDuration(p.duration) }}</span>
          </label>
        </div>
      </details>

      <button
        class="btn small primary item-download"
        :disabled="running || !picked || selectedPagesForItem.size === 0"
        @click="startItemDownload(item.index)"
      >
        <FluentIcon name="download" :size="14" /> 下载
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '../../styles/tokens' as *;

.list-item {
  position: relative;
  padding: 12px 0;
  border-bottom: 1px solid var(--stroke);

  &:last-child { border-bottom: 0; }
  &.picked::before {
    content: "";
    position: absolute;
    left: -16px;
    top: 12px;
    bottom: 12px;
    width: 3px;
    border-radius: 0 2px 2px 0;
    background: var(--accent);
  }
}
.item-top {
  display: flex;
  align-items: center;
  gap: 10px;
}
.item-check {
  width: 16px;
  height: 16px;
  flex: none;
  accent-color: var(--accent);
  cursor: pointer;
}
.cover {
  width: 64px;
  height: 40px;
  flex: none;
  border-radius: 5px;
  overflow: hidden;
  background: linear-gradient(150deg, #d9ecff, #8fc4f5);
  display: grid;
  place-items: center;
  color: #1760a6;

  img { width: 100%; height: 100%; object-fit: cover; display: block; }
}
.item-no {
  font-size: 17px;
  font-weight: 700;
  color: var(--accent);
  min-width: 20px;
  text-align: center;
  flex: none;
  font-variant-numeric: tabular-nums;
}
.item-body { flex: 1; min-width: 0; }
.item-title {
  @include ellipsis;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}
.item-sub { margin-top: 2px; font-size: 12px; }

.item-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 10px 0 0 26px;
  flex-wrap: wrap;
}
.field.select-sm {
  height: 30px;
  flex: 0 1 104px;
  min-width: 88px;
  padding: 0 9px;

  select { font-size: 12px; padding-right: 12px; }
}
.item-download { margin-left: auto; flex: none; height: 30px; }

// 分 P 多选下拉
.page-menu {
  position: relative;
  flex: 0 1 110px;
  min-width: 96px;

  .page-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    list-style: none;
    cursor: pointer;
    user-select: none;

    &::-webkit-details-marker { display: none; }
    span { @include ellipsis; }
  }
}
.page-popover {
  position: absolute;
  z-index: 20;
  top: calc(100% + 4px);
  left: 0;
  min-width: 210px;
  max-height: 260px;
  overflow: auto;
  padding: 6px 4px;
  background: var(--card-strong);
  border: 1px solid var(--stroke-strong);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
}
.page-option {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 8px;
  border-radius: 5px;
  cursor: pointer;
  font-size: 12px;

  &:hover { background: var(--hover); }
  input { accent-color: var(--accent); cursor: pointer; flex: none; }
  .page-opt-label { @include ellipsis; flex: 1; }
  .page-opt-dur { flex: none; }
  &.all-option { font-weight: 600; }
}
.page-divider { height: 1px; background: var(--stroke); margin: 4px 6px; }

@media (max-width: 1100px) {
  .field.select-sm { flex-basis: 120px; }
}
</style>
