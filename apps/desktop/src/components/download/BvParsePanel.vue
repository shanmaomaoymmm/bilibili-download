<script setup lang="ts">
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';

const { target, inspecting, doInspect, history, useHistory, formatTime } = useAppState();
</script>

<template>
  <div class="card hero-card">
    <div class="hero-body">
      <label class="input-label">视频链接或 BV 号</label>
      <div class="parse-row">
        <div class="field input-large">
          <FluentIcon name="link" :size="18" />
          <input
            v-model="target"
            placeholder="BV1AoHhzwEjA 或 https://www.bilibili.com/video/..."
            @keyup.enter="doInspect"
          />
          <button class="btn small ghost" @click="target = ''">清空</button>
        </div>
        <button class="btn primary parse-btn" :disabled="inspecting" @click="doInspect">
          <FluentIcon name="search" :size="16" /> {{ inspecting ? '解析中…' : '解析' }}
        </button>
      </div>

      <!-- 历史记录并入解析面板，无独立卡片 -->
      <div class="history-inline">
        <div class="history-inline-head">
          <span>历史记录</span>
          <span class="tiny muted">{{ history.length }} 条 · 点击条目重新解析</span>
        </div>
        <div v-if="!history.length" class="empty-state tiny muted">暂无解析记录</div>
        <div v-else class="history-list">
          <button v-for="h in history" :key="h.bvid" class="history-item" @click="useHistory(h)">
            <FluentIcon name="film" :size="16" />
            <div class="history-main">
              <div class="task-title">{{ h.title }}</div>
              <div class="tiny muted mono">{{ h.bvid }} · {{ h.owner }}</div>
            </div>
            <span class="tiny muted history-time">{{ formatTime(h.at) }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
