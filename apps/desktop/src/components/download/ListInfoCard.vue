<script setup lang="ts">
import { computed } from 'vue';
import { useAppState } from '../../composables/useAppState';
import { useImageCache } from '../../composables/useImageCache';
import FluentIcon from '../FluentIcon.vue';

const { listInfo, inspecting, reparseCurrent } = useAppState();
const { imageSrc } = useImageCache();
const coverSrc = computed(() => (listInfo.value?.cover ? imageSrc(listInfo.value.cover) : ''));
const isUser = computed(() => listInfo.value?.source === 'user');
const showOwner = computed(() => !isUser.value && !!listInfo.value?.owner);
</script>

<template>
  <div v-if="listInfo" class="card info-card">
    <!-- UP 主：正方形头像；合集/系列：长方形封面 -->
    <div class="cover" :class="{ square: isUser }">
      <img v-if="listInfo.cover" :src="coverSrc" :alt="$t('封面')" referrerpolicy="no-referrer" />
      <FluentIcon
        v-else
        :name="isUser ? 'people' : listInfo.source === 'series' ? 'series' : 'collection'"
        :size="isUser ? 30 : 26"
      />
    </div>
    <div class="info-main">
      <h2>{{ listInfo.name }}</h2>
      <div v-if="showOwner" class="owner tiny">{{ $t('UP 主：{owner}', { owner: listInfo.owner }) }}</div>
      <div class="tiny muted">
        <template v-if="isUser">
          {{ $t('UP 主 · {count} 个投稿', { count: listInfo.items.length }) }}
        </template>
        <template v-else-if="listInfo.source === 'series'">
          {{ $t('视频列表 · {count} 个视频', { count: listInfo.items.length }) }}
        </template>
        <template v-else>
          {{ $t('合集 · {count} 个视频', { count: listInfo.items.length }) }}
        </template>
      </div>
    </div>
    <button class="text-btn" :disabled="inspecting" @click="reparseCurrent">
      {{ inspecting ? $t('解析中…') : $t('重新解析') }}
    </button>
  </div>
</template>

<style scoped lang="scss">
@use '../../styles/tokens' as *;

.info-card { display: flex; align-items: center; gap: 16px; padding: 16px 20px; }
.info-card .cover {
  width: 116px;
  aspect-ratio: 16 / 10; // 合集/视频列表封面统一 16:10，object-fit: cover 裁剪填满不变形
  flex: none;
  border-radius: 8px;
  overflow: hidden;
  background: var(--cover-grad);
  display: grid;
  place-items: center;
  color: var(--accent);

  // UP 主头像不是封面：保持正方形，不套 16:10。
  &.square {
    width: 68px;
    height: 68px;
    aspect-ratio: auto;
    border-radius: 10px;
    background: linear-gradient(145deg, var(--accent-hover), var(--accent));
    color: var(--accent-on);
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

  .owner {
    @include ellipsis;
    margin: 0 0 2px;
    color: var(--text-2);
  }
}
</style>
