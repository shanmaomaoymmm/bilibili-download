<script setup lang="ts">
import { computed } from 'vue';
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';

const { videoInfo, inspecting, reparseCurrent } = useAppState();
const pageCount = computed(() => videoInfo.value?.pages.length ?? 0);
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
        {{ videoInfo.owner }} · <span class="mono">{{ videoInfo.bvid }}</span> · {{ pageCount }} 个分 P
      </div>
    </div>
    <fluent-button size="small" :disabled="inspecting" @click="reparseCurrent">
      <FluentIcon slot="start" name="refresh" :size="14" /> {{ inspecting ? '解析中…' : '重新解析' }}
    </fluent-button>
  </div>
</template>

<style scoped lang="scss">
@use '../../styles/tokens' as *;

.info-card { display: flex; align-items: center; gap: 16px; padding: 16px 20px; }
.info-card .cover {
  width: 116px;
  height: 68px;
  flex: none;
  border-radius: 8px;
  overflow: hidden;
  background: linear-gradient(150deg, #d9ecff, #8fc4f5);
  display: grid;
  place-items: center;
  color: #1760a6;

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
