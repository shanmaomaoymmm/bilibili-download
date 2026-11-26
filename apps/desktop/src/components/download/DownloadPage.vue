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
      <fluent-button size="small" @click="resetInspect">
        <FluentIcon slot="start" name="back" :size="15" /> 返回
      </fluent-button>
    </div>
    <fluent-tablist v-else class="mode-tabs" :activeid="kind" @change="switchKind(($event.target as any).activetab?.id ?? kind)">
      <fluent-tab id="video"><FluentIcon slot="start" name="film" :size="16" /> 视频（BV 号）</fluent-tab>
      <fluent-tab id="user"><FluentIcon slot="start" name="people" :size="16" /> UP 主</fluent-tab>
      <fluent-tab id="season"><FluentIcon slot="start" name="collection" :size="16" /> 合集</fluent-tab>
    </fluent-tablist>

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
  display: block;
  margin-bottom: 12px;

  fluent-tab {
    min-width: 96px;
  }
}
.back-bar {
  margin-bottom: 16px;
}
</style>
