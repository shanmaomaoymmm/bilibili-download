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
