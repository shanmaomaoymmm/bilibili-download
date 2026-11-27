<script setup lang="ts">
import { computed } from 'vue';
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';

const { videoInfo, inspecting, reparseCurrent, fmtDuration } = useAppState();
const pageCount = computed(() => videoInfo.value?.pages.length ?? 0);
// 与投稿列表项一致：视频总时长/总大小取所有分 P 之和（video 模式 inspect 已逐个探测分 P）。
const totalDuration = computed(() =>
  videoInfo.value?.pages.reduce((n, p) => n + p.duration, 0) ?? 0
);
const totalSizeMB = computed(() =>
  videoInfo.value?.pages.reduce((n, p) => n + p.sizeMB, 0) ?? 0
);
</script>

<template>
  <div v-if="videoInfo" class="card info-card">
    <div class="cover">
      <img v-if="videoInfo.pic" :src="videoInfo.pic" alt="封面" referrerpolicy="no-referrer" />
      <FluentIcon v-else name="film" :size="30" />
    </div>
    <div class="info-main">
      <h2>{{ videoInfo.title }}</h2>
      <div class="tiny muted">
        <span>{{ videoInfo.owner }}</span>
        <span v-if="totalDuration"> · {{ fmtDuration(totalDuration) }}</span>
        <span v-if="totalSizeMB"> · {{ totalSizeMB }} MB</span>
        <span> · {{ pageCount }} 个分 P</span>
        <span> · <span class="mono">{{ videoInfo.bvid }}</span></span>
      </div>
    </div>
    <button class="text-btn" :disabled="inspecting" @click="reparseCurrent">
      {{ inspecting ? '解析中…' : '重新解析' }}
    </button>
  </div>
</template>

<style scoped lang="scss">
@use '../../styles/tokens' as *;

.info-card { display: flex; align-items: center; gap: 16px; padding: 16px 20px; }
.info-card .cover {
  width: 116px;
  aspect-ratio: 16 / 10; // 封面统一 16:10，object-fit: cover 裁剪填满不变形
  flex: none;
  border-radius: 8px;
  overflow: hidden;
  background: linear-gradient(150deg, var(--accent-soft), var(--accent-ring));
  display: grid;
  place-items: center;
  color: var(--accent);

  img { width: 100%; height: 100%; object-fit: cover; display: block; }
}
.info-main {
  flex: 1;
  min-width: 0;

  h2 {
    @include ellipsis;
    margin: 0 0 6px;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.35;
  }
}
</style>
