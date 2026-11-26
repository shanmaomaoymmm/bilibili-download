<script setup lang="ts">
import { CODEC_OPTIONS, useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';

const {
  videoInfo, selectedPages, togglePage, effectiveSelected,
  pageQuality, pageCodec, qualityOptionsFor, qualityLabelFor,
  fmtDuration, startPageDownload,
} = useAppState();
</script>

<template>
  <div v-if="videoInfo" class="card pages-card">
    <div class="card-head">
      <div>
        <h2 class="section-title">分 P 列表</h2>
        <p class="section-sub tiny">勾选要下载的分 P；一个都不选则下载全部</p>
      </div>
      <span class="badge">{{ effectiveSelected().length }} / {{ videoInfo.pages.length }} 选中</span>
    </div>
    <div class="pages-list">
      <div
        v-for="p in videoInfo.pages"
        :key="p.page"
        class="page-item"
        :class="{ picked: selectedPages.has(p.page) }"
      >
        <input
          type="checkbox"
          class="page-check"
          :checked="selectedPages.has(p.page)"
          @change="togglePage(p.page)"
        />
        <div class="page-no">{{ p.page }}</div>
        <div class="page-body">
          <div class="page-title">{{ p.part }}</div>
          <div class="page-sub tiny muted">{{ fmtDuration(p.duration) }} · {{ p.sizeMB }} MB</div>
          <div class="page-controls">
            <div class="field select-sm">
              <select v-model="pageQuality[p.page]">
                <option v-for="q in qualityOptionsFor(p)" :key="q" :value="q">{{ qualityLabelFor(q) }}</option>
              </select>
              <FluentIcon name="chevron" :size="11" />
            </div>
            <div class="field select-sm">
              <select v-model="pageCodec[p.page]">
                <option value="">跟随批量</option>
                <option v-for="c in CODEC_OPTIONS" :key="c.value" :value="c.value">{{ c.label }}</option>
              </select>
              <FluentIcon name="chevron" :size="11" />
            </div>
            <button class="btn small primary page-download" @click="startPageDownload(p)">
              <FluentIcon name="download" :size="14" /> 下载
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
