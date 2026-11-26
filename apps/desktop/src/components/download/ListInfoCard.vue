<script setup lang="ts">
import { computed } from 'vue';
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';

const { listInfo, inspecting, reparseCurrent } = useAppState();
const isUser = computed(() => listInfo.value?.source === 'user');
</script>

<template>
  <div v-if="listInfo" class="card info-card">
    <!-- UP 主：正方形头像；合集/系列：长方形封面 -->
    <div class="cover" :class="{ square: isUser }">
      <img v-if="listInfo.cover" :src="listInfo.cover" alt="封面" referrerpolicy="no-referrer" />
      <FluentIcon v-else :name="isUser ? 'people' : 'collection'" :size="isUser ? 30 : 26" />
    </div>
    <div class="info-main">
      <h2>{{ listInfo.name }}</h2>
      <div class="tiny muted">
        <template v-if="isUser">
          UP 主 · {{ listInfo.items.length }} 个投稿
        </template>
        <template v-else>
          合集 · {{ listInfo.items.length }} 个视频
        </template>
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

  // UP 主头像：正方形
  &.square {
    width: 68px;
    height: 68px;
    border-radius: 10px;
    background: linear-gradient(145deg, #7fd3ff, #1a6fc4);
    color: white;
  }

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
