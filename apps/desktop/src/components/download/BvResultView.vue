<script setup lang="ts">
import { useAppState } from '../../composables/useAppState';
import VideoInfoCard from './VideoInfoCard.vue';
import PagesCard from './PagesCard.vue';
import BatchCard from './BatchCard.vue';

const { videoInfo } = useAppState();
</script>

<template>
  <div v-if="videoInfo" class="result-view">
    <VideoInfoCard />
    <div class="result-grid">
      <PagesCard />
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
  // 与投稿列表一致：手机端批量操作在分 P 列表上方，整页统一滚动。
  .result-grid {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
  }
  .result-side { order: -1; }
  .pages-card { min-width: 0; }
}
</style>
