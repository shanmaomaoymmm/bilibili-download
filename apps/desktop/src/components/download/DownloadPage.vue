<script setup lang="ts">
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';
import BvParsePanel from './BvParsePanel.vue';
import BvResultView from './BvResultView.vue';
import ListResultView from './ListResultView.vue';

const { kind, inspectResult, switchKind, resetInspect } = useAppState();
</script>

<template>
  <section class="page">
    <div class="page-head">
      <div>
        <h1>视频下载</h1>
        <p class="section-sub">解析后勾选条目与分 P，再批量下载。</p>
      </div>
    </div>

    <!-- 解析后统一改为后退按钮；解析前显示三类选项卡 -->
    <div v-if="inspectResult" class="back-bar">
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

    <!-- 形态一：解析前（三类共用输入框 + 统一历史记录） -->
    <div v-if="!inspectResult" class="workspace single">
      <div class="col"><BvParsePanel /></div>
    </div>
    <!-- 形态二：解析后，视频走分 P 页，UP 主/合集走列表页 -->
    <BvResultView v-else-if="inspectResult.kind === 'video'" />
    <ListResultView v-else />
  </section>
</template>

<style scoped lang="scss">
.mode-tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  margin-bottom: 16px;
  width: fit-content;
  background: var(--field);
  border: 1px solid var(--stroke);
  border-radius: 9px;

  button {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 14px;
    border-radius: 7px;
    font-size: 12.5px;
    color: var(--text-2);

    &:hover { background: var(--hover); }
    &.active {
      background: var(--card-strong);
      color: var(--accent);
      font-weight: 600;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }
  }
}
.back-bar {
  margin-bottom: 16px;

  .btn { background: var(--field); border: 1px solid var(--stroke-strong); }
}
</style>
