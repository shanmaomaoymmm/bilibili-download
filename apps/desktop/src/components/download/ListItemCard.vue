<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { t } from '../../i18n';
import { useAppState } from '../../composables/useAppState';
import type { InspectItem } from '../../types';
import FluentIcon from '../FluentIcon.vue';
import FluentSelect from '../FluentSelect.vue';

const props = defineProps<{ item: InspectItem }>();

const {
  listSelected, itemPages, itemQuality, itemCodec, toggleListItem, isItemAllPages, toggleItemAllPages,
  toggleItemPage, qualityOptionsForItem, qualityLabelFor, codecOptionsForItem, codecLabelFor,
  fmtDuration, startItemDownload, itemDetailLoading, observeItemDetail, unobserveItemDetail,
} = useAppState();

// 滚动到视口时懒加载该项详情（分 P/时长/封面），避免一次性探测几万个视频。
// 用应用级共享的单个 IntersectionObserver，避免成千上万行各建一个实例。
const root = ref<HTMLElement | null>(null);
onMounted(() => {
  if (root.value) observeItemDetail(root.value, props.item.bvid);
});
onBeforeUnmount(() => {
  if (root.value) unobserveItemDetail(root.value);
});

const picked = computed(() => listSelected.value.has(props.item.index));
const selectedPagesForItem = computed(() => itemPages.value[props.item.index] || new Set<number>());
const allPicked = computed(() => isItemAllPages(props.item.index));
const hasMultiPage = computed(() => props.item.pages.length > 1);
const pageLabel = computed(() => {
  if (!hasMultiPage.value) return '';
  const n = selectedPagesForItem.value.size;
  return n === props.item.pages.length ? t('全部分 P') : t('{count} 个分 P', { count: n });
});
const qualityOpts = computed(() =>
  qualityOptionsForItem(props.item).map((q) => ({ value: q, label: qualityLabelFor(q) })),
);
// 副标题顺序：作者 · 时长 · 大小 · 分 P。时长/大小来自详情回填，多 P 视频已是各分 P 总和。
const subText = computed(() => {
  const parts: string[] = [];
  if (props.item.owner) parts.push(props.item.owner);
  if (props.item.duration || props.item.sizeMB) {
    const meta: string[] = [];
    if (props.item.duration) meta.push(fmtDuration(props.item.duration));
    if (props.item.sizeMB) meta.push(`${props.item.sizeMB} MB`);
    parts.push(meta.join(' · '));
  } else if (itemDetailLoading.has(props.item.bvid)) {
    parts.push(t('加载中…'));
  }
  if (hasMultiPage.value) parts.push(t('{count} 个分 P', { count: props.item.pages.length }));
  return parts.join(' · ');
});
// 编码选项：首项「默认」= 跟随批量，其余为该项探测出的可下载编码。
const codecOpts = computed(() => [
  { value: '', label: t('默认') },
  ...codecOptionsForItem(props.item).map((c) => ({ value: c, label: codecLabelFor(c) })),
]);
</script>

<template>
  <div ref="root" class="list-item">
    <div class="item-top">
      <fluent-checkbox
        class="item-check"
        :checked.prop="picked"
        @change="toggleListItem(item.index)"
      />
      <div class="cover">
        <img v-if="item.pic" :src="item.pic" :alt="$t('封面')" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
        <FluentIcon v-else name="film" :size="18" />
      </div>
      <div class="item-no">{{ item.index }}</div>
      <div class="item-body">
        <div class="item-title" :title="item.title">{{ item.title }}</div>
        <div class="item-sub tiny muted">{{ subText }}</div>
      </div>
    </div>

    <div class="item-controls">
      <div class="select-sm">
        <FluentSelect v-model="itemQuality[item.index]" :options="qualityOpts" />
      </div>
      <div class="select-sm">
        <FluentSelect v-model="itemCodec[item.index]" :options="codecOpts" />
      </div>

      <!-- 多 P 视频：编码下拉右侧的分 P 多选下拉 -->
      <details v-if="hasMultiPage" class="page-menu">
        <summary class="select-sm page-summary">
          <span>{{ pageLabel }}</span>
          <FluentIcon name="chevron" :size="11" />
        </summary>
        <div class="page-popover">
          <label class="page-option all-option" :class="{ checked: allPicked }">
            <fluent-checkbox
              :checked.prop="allPicked"
              @change="toggleItemAllPages(item.index)"
            />
            <span>{{ $t('选择全部') }}</span>
          </label>
          <div class="page-divider"></div>
          <label
            v-for="p in item.pages"
            :key="p.page"
            class="page-option"
            :class="{ checked: selectedPagesForItem.has(p.page) }"
          >
            <fluent-checkbox
              :checked.prop="selectedPagesForItem.has(p.page)"
              @change="toggleItemPage(item.index, p.page)"
            />
            <span class="page-opt-label">P{{ p.page }} · {{ p.part }}</span>
            <span class="tiny muted page-opt-dur" v-if="p.duration">{{ fmtDuration(p.duration) }}</span>
          </label>
        </div>
      </details>

      <fluent-button
        class="item-download"
        size="small"
        appearance="primary"
        :disabled.prop="!picked || (props.item.pages.length > 0 && selectedPagesForItem.size === 0)"
        @click="startItemDownload(item.index)"
      >
        <FluentIcon slot="start" name="download" :size="14" />{{ $t('下载') }}</fluent-button>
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
  // 选中态只由左侧多选框表达，不再额外画蓝条。
}
.item-top {
  display: flex;
  align-items: center;
  // 复选框与右侧封面之间留 14px（原 10px + 4px）；整行 align-items:center
  // 已让复选框相对封面垂直居中。
  gap: 14px;
}
.item-check {
  flex: none;
}
.cover {
  width: 64px;
  aspect-ratio: 16 / 10; // 封面统一 16:10（64×40），object-fit: cover 裁剪填满不变形
  flex: none;
  border-radius: 5px;
  overflow: hidden;
  background: var(--cover-grad);
  display: grid;
  place-items: center;
  color: var(--accent);

  img { width: 100%; height: 100%; object-fit: cover; display: block; }
}
.item-no {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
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
// 与 BV 分 P 页一致：弹性宽度、上限 180px。单 P 项（两个下拉）能撑到接近
// BV 的 180px；多 P 项（三个下拉 + 下载按钮）按空间均分，也不会把分 P 标签
// 挤成只剩一个字母。
.select-sm {
  flex: 1 1 110px;
  min-width: 96px;
  max-width: 180px;
}
// 与左侧 FluentSelect 实际外框等高（34px），避免小按钮显得矮一截。
.item-download { margin-left: auto; flex: none; height: 34px; min-height: 34px; }

// 分 P 多选下拉：与 BV 下载页的 FluentSelect（Win11 设置风格）保持一致
.page-menu {
  position: relative;
  flex: 1 1 110px;
  min-width: 96px;
  max-width: 180px;

  .page-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-sizing: border-box;
    height: 34px;
    padding: 0 10px;
    list-style: none;
    cursor: pointer;
    user-select: none;
    background: var(--field);
    border: 1px solid var(--stroke-strong);
    border-radius: 8px;
    font-size: 12px;

    &::-webkit-details-marker { display: none; }
    &:hover { background: var(--hover); }
    span { @include ellipsis; }
  }
}
.page-popover {
  position: absolute;
  z-index: 20;
  // Win11：列表从触发控件顶部展开，覆盖按钮本身，而不是贴在下方。
  top: 0;
  left: 0;
  min-width: 210px;
  max-height: 260px;
  overflow: auto;
  padding: 4px;
  background: var(--card-strong);
  border: 1px solid transparent;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.08);
  transform-origin: top center;
}
.page-menu[open] .page-popover {
  animation: page-menu-in 130ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1));
}
.page-option {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 6px 12px 6px 3px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;

  &:hover { background: var(--hover); }
  &.checked { background: var(--hover); color: var(--text); }
  fluent-checkbox { flex: none; }
  .page-opt-label { @include ellipsis; flex: 1; }
  .page-opt-dur { flex: none; }
  &.all-option { font-weight: 600; }
}
.page-divider { height: 1px; background: var(--stroke); margin: 4px 8px; }

@keyframes page-menu-in {
  from { opacity: 0; transform: translateY(-6px) scaleY(0.96); }
  to { opacity: 1; transform: translateY(0) scaleY(1); }
}

@media (max-width: 900px) {
  .select-sm, .page-menu { max-width: none; }
}

@media (max-width: 720px) {
  .item-top { gap: 10px; }
  // 用两列网格替代 flex：下拉各占半行，下载按钮独占整行；
  // 有多 P 时「分 P」下拉自动落到第二行，绝不与其它控件叠在一起。
  .item-controls {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin: 10px 0 0;
  }
  .select-sm, .page-menu { min-width: 0; max-width: none; }
  .item-download { grid-column: 1 / -1; width: 100%; }
  // 分 P 弹层按视口收敛，避免在窄屏上横向溢出。
  .page-popover { min-width: 190px; max-width: calc(100vw - 48px); }
}
</style>
