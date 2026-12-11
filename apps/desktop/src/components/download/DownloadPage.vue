<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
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

// Win7 兼容版专用标签样式：WebView2 109 没有 CSS Anchor Positioning，
// Fluent 3.2.5 的选中下划线整块被 @supports 跳过。老内核改用独立的 DOM
// 指示线（JS 量实际位置），不依赖 Fluent shadow DOM 的伪元素。
const legacyTabs = typeof navigator !== 'undefined'
  && (/Windows NT 6\.1/.test(navigator.userAgent)
    || (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('anchor-name', '--a')));
const legacyVars = {
  // 老内核里 Fluent 用整块高亮表示选中，透明化后只保留自绘下划线。
  '--colorCompoundBrandStroke': 'transparent',
  '--legacy-tab-line': '#0f6cbd',
} as any;
const tablistRef = ref<HTMLElement | null>(null);
const indicator = ref({ left: 0, width: 0 });
const indicatorStyle = computed(() => ({
  left: `${indicator.value.left}px`,
  width: `${indicator.value.width}px`,
}));

function updateIndicator() {
  const list = tablistRef.value;
  if (!list) return;
  const tabs = Array.from(list.querySelectorAll('fluent-tab')) as HTMLElement[];
  const active = tabs.find((tab) => tab.id === kind.value)
    ?? tabs.find((tab) => tab.getAttribute('aria-selected') === 'true');
  if (!active) return;
  // 与 Fluent 原生 --tabIndicatorInsetInline 一致：左右各内缩 2px。
  indicator.value = { left: active.offsetLeft + 2, width: Math.max(0, active.offsetWidth - 4) };
}

let tabObserver: ResizeObserver | null = null;
function observeTabs() {
  if (!legacyTabs || typeof ResizeObserver === 'undefined') return;
  tabObserver?.disconnect();
  const list = tablistRef.value;
  if (!list) return;
  // 首次打开时 Fluent 自定义元素 upgrade / 字体加载会改变标签尺寸，
  // 仅靠 onMounted 的一次测量会偏短。监听尺寸变化，稳定后再画底线。
  tabObserver = new ResizeObserver(() => updateIndicator());
  tabObserver.observe(list);
  for (const tab of Array.from(list.querySelectorAll('fluent-tab'))) tabObserver.observe(tab);
}

function scheduleIndicatorUpdate() {
  if (!legacyTabs) return;
  void nextTick(() => requestAnimationFrame(() => {
    updateIndicator();
    observeTabs();
  }));
}

watch([kind, showResult], scheduleIndicatorUpdate);
onMounted(() => {
  if (!legacyTabs) return;
  scheduleIndicatorUpdate();
  window.addEventListener('resize', updateIndicator);
  document.fonts?.ready.then(() => {
    updateIndicator();
    observeTabs();
  });
});
onBeforeUnmount(() => {
  tabObserver?.disconnect();
  if (legacyTabs) window.removeEventListener('resize', updateIndicator);
});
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
    <div v-else class="mode-tabs-wrap" :class="{ 'legacy-tabs': legacyTabs }" :style="legacyTabs ? legacyVars : undefined">
      <fluent-tablist ref="tablistRef" class="mode-tabs" :activeid="kind" @change="onTabChange">
        <fluent-tab id="auto" @click="switchKind('auto')"><FluentIcon slot="start" name="link" :size="16" />{{ $t('自动') }}</fluent-tab>
        <fluent-tab id="video" @click="switchKind('video')"><FluentIcon slot="start" name="film" :size="16" />{{ $t('视频') }}</fluent-tab>
        <fluent-tab id="user" @click="switchKind('user')"><FluentIcon slot="start" name="people" :size="16" />{{ $t('UP 主') }}</fluent-tab>
        <fluent-tab id="season" @click="switchKind('season')"><FluentIcon slot="start" name="collection" :size="16" />{{ $t('合集') }}</fluent-tab>
        <fluent-tab id="series" @click="switchKind('series')"><FluentIcon slot="start" name="series" :size="16" />{{ $t('视频列表') }}</fluent-tab>
        <fluent-tab id="collection" @click="switchKind('collection')"><FluentIcon slot="start" name="collection" :size="16" />{{ $t('装扮收藏集') }}</fluent-tab>
      </fluent-tablist>
      <span v-if="legacyTabs" class="legacy-tab-indicator" :style="indicatorStyle" aria-hidden="true"></span>
    </div>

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
.mode-tabs-wrap {
  position: relative;
  margin-bottom: 12px;
}
.mode-tabs {
  display: block;

  // 选中下划线的左右内缩：默认等于 tab 的左右 padding（正好贴住内容），
  // 这里减去 8px，让下划线比内容（图标 + 文字）左右各宽出 8px。
  --tabIndicatorInsetInline: calc(var(--tabPaddingInline, 10px) - 8px);

  // tab 宽度按内容自适应：不设 min-width，短标签（视频/合集）不会被撑到与长标签同宽。
  fluent-tab {
    min-width: 0;
  }
}

// Win7 / WebView2 109 专用：Fluent 原生指示线缺失，用独立 DOM 元素画底线。
.legacy-tab-indicator {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 2px;
  border-radius: 2px;
  background: var(--legacy-tab-line, #0f6cbd);
  pointer-events: none;
  z-index: 3;
  transition: left 140ms var(--curveDecelerateMid, ease), width 140ms var(--curveDecelerateMid, ease);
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
