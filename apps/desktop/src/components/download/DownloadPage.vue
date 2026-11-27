<script setup lang="ts">
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';
import BvParsePanel from './BvParsePanel.vue';
import BvResultView from './BvResultView.vue';
import ListResultView from './ListResultView.vue';

const { kind, inspectResult, showResult, switchKind, resetInspect } = useAppState();
</script>

<template>
  <section class="page download-page">
    <div class="page-head">
      <div>
        <h1>视频下载</h1>
        <p class="section-sub">解析后勾选条目与分 P，再批量下载。</p>
      </div>
    </div>

    <!-- 视图由阶段状态决定，与解析结果数据解耦；重新解析期间保持在结果页 -->
    <div v-if="showResult" class="back-bar">
      <button class="text-btn" @click="resetInspect">
        <FluentIcon name="back" :size="16" /> 返回
      </button>
    </div>
    <fluent-tablist v-else class="mode-tabs" :activeid="kind" @change="switchKind(($event.target as any).activetab?.id ?? kind)">
      <fluent-tab id="video"><FluentIcon slot="start" name="film" :size="16" /> 视频（BV 号）</fluent-tab>
      <fluent-tab id="user"><FluentIcon slot="start" name="people" :size="16" /> UP 主</fluent-tab>
      <fluent-tab id="season"><FluentIcon slot="start" name="collection" :size="16" /> 合集</fluent-tab>
      <fluent-tab id="series"><FluentIcon slot="start" name="series" :size="16" /> 视频列表</fluent-tab>
    </fluent-tablist>

    <!-- 形态一（输入）↔ 形态二（结果）：Fluent 2 淡入 + 轻微上移切换。
         mode="out-in" 让旧视图先退出，避免两个 flex:1 视图重叠抖动；
         每个分支给 key，重新解析仍停在同一视图不会触发动画。 -->
    <Transition name="view" mode="out-in">
      <div v-if="!showResult" key="parse" class="workspace single entry">
        <div class="col"><BvParsePanel /></div>
      </div>
      <BvResultView v-else-if="inspectResult?.kind === 'video'" key="video" />
      <ListResultView v-else key="list" />
    </Transition>
  </section>
</template>

<style scoped lang="scss">
.mode-tabs {
  display: block;
  margin-bottom: 12px;

  fluent-tab {
    min-width: 96px;
  }
}
.back-bar {
  margin-bottom: 16px;
}

// 解析前 ↔ 解析后视图切换动画：沿用 Fluent 2 的 decelerate 曲线（进入慢收尾），
// 位移仅 6px，避免大范围移动造成的割裂感；退出更快，保证切换干脆。
// 与下拉动画（FluentSelect.vue 的 130ms）保持同一套动效语言。
.view-enter-active {
  transition: opacity 180ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1)),
              transform 180ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1));
}
.view-leave-active {
  transition: opacity 110ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1)),
              transform 110ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1));
}
.view-enter-from { opacity: 0; transform: translateY(6px); }
.view-leave-to { opacity: 0; transform: translateY(-4px); }

@media (prefers-reduced-motion: reduce) {
  .view-enter-active, .view-leave-active { transition: none; }
}
</style>
