<script setup lang="ts">
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';
import BvParsePanel from './BvParsePanel.vue';
import BvResultView from './BvResultView.vue';
import ListResultView from './ListResultView.vue';
import CollectionResultView from './CollectionResultView.vue';

const { kind, inspectResult, showResult, switchKind, resetInspect } = useAppState();

/** 兼容 WebView2 109：change 事件的 detail/target 形态不一致，点击时直接按 id 切换。 */
function onTabChange(e: Event) {
  const anyEvent = e as any;
  const id = anyEvent.detail?.id ?? anyEvent.target?.activetab?.id ?? kind.value;
  switchKind(id);
}
</script>

<template>
  <section class="page download-page">
    <div class="page-head">
      <div>
        <h1>{{ $t('视频下载') }}</h1>
        <p class="section-sub">{{ $t('解析后勾选条目与分 P，再批量下载。') }}</p>
      </div>
    </div>

    <!-- 视图由阶段状态决定，与解析结果数据解耦；重新解析期间保持在结果页 -->
    <div v-if="showResult" class="back-bar">
      <button class="text-btn" @click="resetInspect">
        <FluentIcon name="back" :size="16" />{{ $t('返回') }}</button>
    </div>
    <fluent-tablist v-else class="mode-tabs" :activeid="kind" @change="onTabChange">
      <fluent-tab id="auto" @click="switchKind('auto')"><FluentIcon slot="start" name="link" :size="16" />{{ $t('自动') }}</fluent-tab>
      <fluent-tab id="video" @click="switchKind('video')"><FluentIcon slot="start" name="film" :size="16" />{{ $t('视频') }}</fluent-tab>
      <fluent-tab id="user" @click="switchKind('user')"><FluentIcon slot="start" name="people" :size="16" />{{ $t('UP 主') }}</fluent-tab>
      <fluent-tab id="season" @click="switchKind('season')"><FluentIcon slot="start" name="collection" :size="16" />{{ $t('合集') }}</fluent-tab>
      <fluent-tab id="series" @click="switchKind('series')"><FluentIcon slot="start" name="series" :size="16" />{{ $t('视频列表') }}</fluent-tab>
      <fluent-tab id="collection" @click="switchKind('collection')"><FluentIcon slot="start" name="collection" :size="16" />{{ $t('装扮收藏集') }}</fluent-tab>
    </fluent-tablist>

    <!-- 形态一（输入）↔ 形态二（结果）：Fluent 2 淡入 + 轻微上移切换。
         mode="out-in" 让旧视图先退出，避免两个 flex:1 视图重叠抖动；
         每个分支给 key，重新解析仍停在同一视图不会触发动画。 -->
    <Transition name="view" mode="out-in">
      <div v-if="!showResult" key="parse" class="workspace single entry">
        <div class="col"><BvParsePanel /></div>
      </div>
      <CollectionResultView v-else-if="inspectResult?.kind === 'collection'" key="collection" />
      <BvResultView v-else-if="inspectResult?.kind === 'video'" key="video" />
      <ListResultView v-else key="list" />
    </Transition>
  </section>
</template>

<style scoped lang="scss">
.mode-tabs {
  display: block;
  margin-bottom: 12px;

  // 选中下划线的左右内缩：默认等于 tab 的左右 padding（正好贴住内容），
  // 这里减去 8px，让下划线比内容（图标 + 文字）左右各宽出 8px。
  --tabIndicatorInsetInline: calc(var(--tabPaddingInline, 10px) - 8px);

  // tab 宽度按内容自适应：不设 min-width，短标签（视频/合集）不会被撑到与长标签同宽。
  fluent-tab {
    min-width: 0;
  }

  // WebView2 109（winlegacy 包）不支持 CSS Anchor Positioning，Fluent 3.2.5
  // 把下划线整块写在 `@supports (anchor-name: --a)` 内，老内核只会显示整块高亮。
  // 用外层 !important 覆盖 tab shadow DOM 里的 :host([aria-selected])::after，
  // 把高亮改画成底部指示线；新内核走 Fluent 原生动画，不受这里影响。
  @supports not ((anchor-name: --a) and (text-size-adjust: auto)) {
    fluent-tab[aria-selected='true']::after {
      inset: auto var(--tabIndicatorInsetInline) 0 !important;
      height: var(--strokeWidthThicker, 2px) !important;
      margin: 0 !important;
      background-color: var(--colorCompoundBrandStroke, #0f6cbd) !important;
      pointer-events: none;
    }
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
