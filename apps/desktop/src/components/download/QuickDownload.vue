<script setup lang="ts">
import { CODEC_OPTIONS, QUALITY_OPTIONS, useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';
import QueueMiniCard from './QueueMiniCard.vue';

const {
  target, kind, quality, codecPriority, codecLabel, concurrency,
  force, allPages, running, toggleCodec, startDownload, stopDownload,
} = useAppState();
</script>

<template>
  <div class="workspace">
    <div class="col">
      <div class="card hero-card">
        <div class="hero-body">
          <label class="input-label">目标链接或 ID</label>
          <div class="field input-large">
            <FluentIcon name="link" :size="18" />
            <input
              v-model="target"
              :placeholder="kind === 'user' ? 'UP 主空间链接或 UID' : '合集链接'"
              @keyup.enter="startDownload"
            />
            <button class="btn small ghost" @click="target = ''">清空</button>
          </div>

          <div class="option-grid">
            <div class="option-block">
              <label class="input-label">清晰度</label>
              <div class="field">
                <FluentIcon name="film" :size="16" />
                <select v-model="quality">
                  <option v-for="q in QUALITY_OPTIONS" :key="q.value" :value="q.value">{{ q.label }}</option>
                </select>
                <FluentIcon name="chevron" :size="13" />
              </div>
            </div>
            <div class="option-block">
              <label class="input-label">并发数</label>
              <div class="field">
                <input v-model.number="concurrency" type="number" min="1" max="32" />
                <span class="tiny muted">线程</span>
              </div>
            </div>
          </div>

          <div class="option-block codec-block">
            <label class="input-label">编码优先级 <span class="tiny muted">按顺序尝试，最后自动回退 AVC</span></label>
            <div class="chip-row">
              <button
                v-for="c in CODEC_OPTIONS"
                :key="c.value"
                class="chip"
                :class="{ active: codecPriority.includes(c.value) }"
                @click="toggleCodec(c.value)"
              >
                <FluentIcon v-if="codecPriority.includes(c.value)" name="check" :size="12" />
                {{ c.label }}
              </button>
              <span class="codec-preview tiny muted">当前：{{ codecLabel }}</span>
            </div>
          </div>

          <div class="hero-actions">
            <label class="toggle-line">
              <button class="switch" :class="{ on: force }" @click="force = !force"></button>
              <span>强制重新下载</span>
            </label>
            <label class="toggle-line">
              <button class="switch" :class="{ on: allPages }" @click="allPages = !allPages"></button>
              <span>下载全部分 P</span>
            </label>
            <div class="grow"></div>
            <button v-if="running" class="btn" @click="stopDownload"><FluentIcon name="stop" :size="14" /> 停止</button>
            <button class="btn primary" :disabled="running" @click="startDownload">
              <FluentIcon name="download" :size="17" /> 开始下载
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="col side">
      <QueueMiniCard />
      <div class="subtle-card path-card">
        <FluentIcon name="folder" :size="20" />
        <div>
          <div class="tiny muted">下载目录</div>
          <div class="mono tiny">{{ downloadDir }}</div>
        </div>
      </div>
    </div>
  </div>
</template>
