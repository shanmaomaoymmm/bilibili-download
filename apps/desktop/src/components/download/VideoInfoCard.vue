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
    <button class="btn small" :disabled="inspecting" @click="reparseCurrent">
      <FluentIcon name="refresh" :size="14" /> {{ inspecting ? '解析中…' : '重新解析' }}
    </button>
  </div>
</template>
