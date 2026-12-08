<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../../i18n';
import { useAppState } from '../../composables/useAppState';
import ListInfoCard from './ListInfoCard.vue';
import ListItemCard from './ListItemCard.vue';
import BatchCard from './BatchCard.vue';

const { listInfo, listSelected, isAllListItemsSelected, toggleAllListItems } = useAppState();
const titleLabel = computed(() =>
  listInfo.value?.source === 'user' ? t('投稿列表') : t('视频列表')
);
const unitLabel = computed(() =>
  listInfo.value?.source === 'user' ? t('投稿') : t('视频')
);
</script>

<template>
  <div v-if="listInfo" class="result-view">
    <ListInfoCard />
    <div class="result-grid">
      <div class="card list-card">
        <div class="card-head">
          <div>
            <h2 class="section-title">{{ titleLabel }}</h2>
            <p class="section-sub tiny">{{ $t('勾选条目；多 P 视频在编码右侧选择分 P，默认全选') }}</p>
          </div>
          <div class="head-actions">
            <label class="select-all">
              <fluent-checkbox
                :checked.prop="isAllListItemsSelected()"
                @change="toggleAllListItems"
              />
              <span>{{ $t('全选') }}</span>
            </label>
            <span class="badge">{{ $t('{selected} / {total} 选中', { selected: listSelected.size, total: listInfo.items.length }) }}</span>
          </div>
        </div>
        <div class="list-body">
          <ListItemCard v-for="item in listInfo.items" :key="item.bvid" :item="item" />
          <div v-if="!listInfo.items.length" class="empty-state tiny muted">{{ $t('没有解析到{unit}', { unit: unitLabel }) }}</div>
        </div>
      </div>
      <div class="col side result-side">
        <BatchCard />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.result-view { display: flex; flex-direction: column; gap: 16px; flex: 1; min-height: 0; }
.result-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(290px, 0.9fr);
  gap: 16px;
  align-items: stretch;
  flex: 1;
  min-height: 0;
}
.list-card { display: flex; flex-direction: column; min-height: 0; }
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
.list-body { padding: 0 16px 8px; overflow: auto; flex: 1; min-height: 0; }
.empty-state { padding: 40px 0; text-align: center; }
.result-side {
  height: 100%;
  min-height: 0;

  .batch-card { flex: 1; display: flex; flex-direction: column; min-height: 0; }
  .path-card { flex: none; }
}

@media (max-width: 900px) {
  .result-grid { grid-template-columns: 1fr; }
  .result-side { height: auto; }
  .result-side .batch-card { flex: none; }
}

@media (max-width: 720px) {
  // 手机端改为单列信息流：批量操作置于列表上方，卡片内不再滚动。
  .result-grid {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
  }
  .result-side { order: -1; }
  .list-card { min-width: 0; }
  .list-body { overflow: visible; padding: 0 12px 8px; }
  .card-head { flex-wrap: wrap; }
  .head-actions { flex-wrap: wrap; gap: 8px; }
}
</style>
