<script setup lang="ts">
import { CODEC_OPTIONS, QUALITY_OPTIONS, useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const {
  downloadDir, quality, codecPriority, concurrency, cacheMB,
  dark, toggleCodec, toggleTheme, saveSettings,
} = useAppState();
</script>

<template>
  <section class="page">
    <div class="page-head">
      <div>
        <h1>设置</h1>
        <p class="section-sub">这些选项与命令行共用同一份 data/config.json。</p>
      </div>
      <button class="btn primary" @click="saveSettings"><FluentIcon name="check" :size="15" /> 保存设置</button>
    </div>

    <div class="settings-grid">
      <div class="card settings-card">
        <h2 class="section-title">下载</h2>
        <div class="setting-row">
          <div><strong>下载目录</strong><div class="tiny muted">成品 MP4 的保存位置</div></div>
          <div class="field setting-field"><input v-model="downloadDir" /></div>
        </div>
        <div class="setting-row">
          <div><strong>默认清晰度</strong><div class="tiny muted">缺档时自动升一级，帧率取最高</div></div>
          <div class="field setting-field">
            <select v-model="quality">
              <option v-for="q in QUALITY_OPTIONS" :key="q.value" :value="q.value">{{ q.label }}</option>
            </select>
          </div>
        </div>
        <div class="setting-row">
          <div><strong>编码优先级</strong><div class="tiny muted">从左到右尝试，AVC 始终兜底</div></div>
          <div class="chip-row">
            <button
              v-for="c in CODEC_OPTIONS"
              :key="c.value"
              class="chip"
              :class="{ active: codecPriority.includes(c.value) }"
              @click="toggleCodec(c.value)"
            >{{ c.label }}</button>
          </div>
        </div>
        <div class="setting-row">
          <div><strong>并发数</strong><div class="tiny muted">同时下载的分 P 数量</div></div>
          <div class="field setting-field short"><input v-model.number="concurrency" type="number" min="1" max="32" /></div>
        </div>
      </div>

      <div class="card settings-card">
        <h2 class="section-title">性能与外观</h2>
        <div class="setting-row">
          <div><strong>内存下载缓存</strong><div class="tiny muted">上限自动钳制为系统内存的 20%</div></div>
          <div class="field setting-field short"><input v-model.number="cacheMB" type="number" min="0" /></div>
        </div>
        <div class="setting-row">
          <div><strong>外观主题</strong><div class="tiny muted">切换界面的浅色与深色</div></div>
          <button class="btn small" @click="toggleTheme">
            <FluentIcon :name="dark ? 'sun' : 'moon'" :size="14" /> {{ dark ? '浅色' : '深色' }}
          </button>
        </div>
        <div class="divider"></div>
        <div class="tip subtle-card">
          <FluentIcon name="info" :size="18" />
          <span class="tiny muted">缓存只在进程内复用相同 CDN 流；写盘采用双缓冲流式写入，不会等缓存占满才落盘。</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.settings-card {
  padding: 20px 22px;

  h2 { margin-bottom: 8px; }
}
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 13px 0;
  border-bottom: 1px solid var(--stroke);

  &:last-child { border-bottom: 0; }
  strong { font-size: 13px; font-weight: 600; }
}
.setting-field {
  width: 230px;
  flex: none;

  &.short { width: 110px; }
}
.tip { margin-top: 14px; padding: 12px; display: flex; gap: 10px; align-items: flex-start; }

@media (max-width: 1100px) {
  .settings-grid { grid-template-columns: 1fr; }
}
</style>
