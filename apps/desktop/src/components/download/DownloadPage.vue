<script setup lang="ts">
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';
import BvParsePanel from './BvParsePanel.vue';
import BvResultView from './BvResultView.vue';
import QuickDownload from './QuickDownload.vue';

const { kind, videoInfo, inspectResult, switchKind, resetInspect } = useAppState();
</script>

<template>
  <section class="page">
    <div class="page-head">
      <div>
        <h1>视频下载</h1>
        <p class="section-sub">BV 号视频先解析再选分 P；UP 主与合集沿用快速下载。</p>
      </div>
    </div>

    <!-- 方式切换：解析后的视频页改为后退按钮 -->
    <div v-if="kind === 'video' && videoInfo" class="back-bar">
      <button class="btn small" @click="resetInspect">
        <FluentIcon name="back" :size="15" /> 返回
      </button>
    </div>
    <div v-else class="mode-tabs">
      <button :class="{ active: kind === 'video' }" @click="switchKind('video')">
        <FluentIcon name="film" :size="16" /> 视频（BV 号）
      </button>
      <button :class="{ active: kind === 'user' }" @click="switchKind('user')">
        <FluentIcon name="people" :size="16" /> UP 主
      </button>
      <button :class="{ active: kind === 'season' }" @click="switchKind('season')">
        <FluentIcon name="collection" :size="16" /> 合集
      </button>
    </div>

    <!-- ============ 视频（BV 号）：解析式两形态 ============ -->
    <template v-if="kind === 'video'">
      <!-- 形态一：解析前 -->
      <div v-if="!inspectResult" class="workspace single">
        <div class="col"><BvParsePanel /></div>
      </div>
      <!-- 形态二：解析后 -->
      <BvResultView v-else-if="videoInfo" />
    </template>

    <!-- ============ UP 主 / 合集：沿用原来的直接下载 ============ -->
    <QuickDownload v-else />
  </section>
</template>
