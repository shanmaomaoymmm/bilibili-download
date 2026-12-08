<script setup lang="ts">
/** 装扮收藏集解析结果：预览卡面与动画，按资源类型批量下载。 */
import { computed } from 'vue';
import { t } from '../../i18n';
import { useAppState } from '../../composables/useAppState';
import { useImageCache } from '../../composables/useImageCache';
import type { CollectionAssetKind } from '../../types';
import FluentIcon from '../FluentIcon.vue';

const {
  collectionInfo, collectionAssets, toggleCollectionAsset,
  startCollectionDownload, fmtDuration,
} = useAppState();
const { coverSrc } = useImageCache();

const optionDefs: Array<{ key: CollectionAssetKind; label: string }> = [
  { key: 'image', label: '卡面图片' },
  { key: 'video', label: '无水印动画' },
  { key: 'watermark', label: '水印动画' },
];
const options = computed(() => optionDefs.map((o) => ({ ...o, label: t(o.label) })));
const kindLabel = (kind: CollectionAssetKind) =>
  options.value.find((o) => o.key === kind)?.label || kind;
const counts = computed(() => {
  const out: Record<CollectionAssetKind, number> = { image: 0, video: 0, watermark: 0 };
  for (const it of collectionInfo.value?.items || []) out[it.kind]++;
  return out;
});
const visibleItems = computed(() =>
  (collectionInfo.value?.items || []).filter((it) => collectionAssets.value.has(it.kind)),
);
const selectedCount = computed(() =>
  options.value.reduce((n, o) => n + (collectionAssets.value.has(o.key) ? counts.value[o.key] : 0), 0),
);
</script>

<template>
  <div v-if="collectionInfo" class="result-view">
    <div class="card collection-head">
      <div class="head-cover">
        <img v-if="collectionInfo.cover" :src="coverSrc(collectionInfo.cover)" :alt="$t('收藏集封面')" />
        <FluentIcon v-else name="collection" :size="30" />
      </div>
      <div class="head-info">
        <h2 class="section-title">{{ collectionInfo.name }}</h2>
        <p class="tiny muted">
          {{ $t('数字收藏集 · act_id {actId} · lottery_id {lotteryId}', { actId: collectionInfo.actId, lotteryId: collectionInfo.lotteryId }) }}
        </p>
        <div class="head-tags">
          <span v-for="opt in options" :key="opt.key" class="badge soft">
            {{ opt.label }} {{ counts[opt.key] }}
          </span>
        </div>
      </div>
    </div>

    <div class="result-grid">
      <div class="card list-card">
        <div class="card-head">
          <div>
            <h2 class="section-title">{{ $t('资源清单') }}</h2>
            <p class="section-sub tiny">{{ $t('按资源类型筛选；视频与图片均为 CDN 直链') }}</p>
          </div>
          <span class="badge">{{ $t('{count} 项将下载', { count: selectedCount }) }}</span>
        </div>
        <div class="list-body">
          <div v-for="item in visibleItems" :key="`${item.kind}-${item.id}`" class="asset-row">
            <div class="asset-cover">
              <img v-if="item.pic" :src="coverSrc(item.pic)" :alt="item.name" loading="lazy" />
              <FluentIcon v-else name="collection" :size="18" />
            </div>
            <div class="asset-main">
              <div class="asset-name">{{ item.name }}</div>
              <div class="tiny muted">{{ kindLabel(item.kind) }}<template v-if="item.duration"> · {{ fmtDuration(item.duration) }}</template></div>
            </div>
            <span class="kind-badge" :class="item.kind">{{ kindLabel(item.kind) }}</span>
          </div>
          <div v-if="!visibleItems.length" class="empty-state tiny muted">{{ $t('当前筛选下没有资源') }}</div>
        </div>
      </div>

      <div class="col side result-side">
        <div class="card side-card">
          <h2 class="section-title">{{ $t('下载内容') }}</h2>
          <label v-for="opt in options" :key="opt.key" class="asset-option">
            <fluent-checkbox
              :checked.prop="collectionAssets.has(opt.key)"
              @change="toggleCollectionAsset(opt.key)"
            />
            <span>{{ opt.label }}</span>
            <span class="tiny muted">{{ counts[opt.key] }}</span>
          </label>
          <fluent-button class="download-btn" appearance="primary" @click="startCollectionDownload">
            <FluentIcon slot="start" name="download" :size="16" /> {{ $t('下载选中资源') }}
          </fluent-button>
          <p class="tiny muted tip">{{ $t('图片保存为 PNG，动画保存为 MP4，按活动名分目录存放。') }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.result-view { display: flex; flex-direction: column; gap: 16px; flex: 1; min-height: 0; }
.collection-head { display: flex; align-items: center; gap: 16px; padding: 14px 16px; flex: none; }
.head-cover {
  width: 64px;
  height: 64px;
  flex: none;
  border-radius: 10px;
  overflow: hidden;
  background: var(--hover);
  display: grid;
  place-items: center;
  img { width: 100%; height: 100%; object-fit: cover; }
}
.head-info { min-width: 0; }
.head-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px; }
.badge.soft { background: var(--accent-soft); color: var(--accent); }
.result-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(280px, 0.8fr);
  gap: 16px;
  align-items: stretch;
  flex: 1;
  min-height: 0;
}
.list-card { display: flex; flex-direction: column; min-height: 0; }
.list-body { padding: 0 16px 8px; overflow: auto; flex: 1; min-height: 0; }
.asset-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid var(--stroke);
  &:last-child { border-bottom: 0; }
}
.asset-cover {
  width: 48px;
  height: 48px;
  flex: none;
  border-radius: 8px;
  overflow: hidden;
  background: var(--hover);
  display: grid;
  place-items: center;
  img { width: 100%; height: 100%; object-fit: cover; }
}
.asset-main { flex: 1; min-width: 0; }
.asset-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
.kind-badge {
  flex: none;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--hover);
  color: var(--text-2);
  &.image { background: rgba(29, 158, 117, 0.14); color: #1d9e75; }
  &.video { background: var(--accent-soft); color: var(--accent); }
  &.watermark { background: rgba(201, 123, 29, 0.14); color: #c97b1d; }
}
.side-card { display: flex; flex-direction: column; gap: 12px; padding: 16px; }
.asset-option { display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; }
.asset-option .tiny { margin-left: auto; }
.download-btn { margin-top: 4px; }
.tip { line-height: 1.5; }
.empty-state { padding: 40px 0; text-align: center; }

@media (max-width: 900px) {
  .result-grid { grid-template-columns: 1fr; }
  .result-side { height: auto; }
}
@media (max-width: 720px) {
  .result-grid { display: flex; flex-direction: column; gap: 12px; }
  .result-side { order: -1; }
  .list-body { overflow: visible; }
}
</style>
