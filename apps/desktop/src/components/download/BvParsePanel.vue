<script setup lang="ts">
import { computed } from 'vue';
import { IS_HARMONY, IS_WEB } from '../../bridge';
import { t } from '../../i18n';
import { useAppState } from '../../composables/useAppState';
import FluentIcon from '../FluentIcon.vue';
import FluentInput from '../FluentInput.vue';

const {
  kind, target, inspecting, doInspect, history, useHistory, deleteHistory, clearHistory, formatTime,
  collectionAssets, toggleCollectionAsset, chooseCollectionQr,
} = useAppState();

const assetOptions = computed(() => [
  { key: 'image', label: t('卡面图片') },
  { key: 'video', label: t('无水印动画') },
  { key: 'watermark', label: t('水印动画') },
] as const);

const inputLabel = computed(() =>
  kind.value === 'user'
    ? t('UP 主空间链接或 UID')
    : kind.value === 'season'
      ? t('合集链接或 season_id')
      : kind.value === 'series'
        ? t('视频列表链接或 series_id')
        : kind.value === 'collection'
          ? t('收藏集分享链接')
          : t('视频链接或 BV 号')
);
const inputPlaceholder = computed(() =>
  kind.value === 'user'
    ? t('粘贴链接或输入 UID')
    : kind.value === 'season'
      ? t('粘贴链接或输入 season_id')
      : kind.value === 'series'
        ? t('粘贴链接或输入 series_id')
        : kind.value === 'collection'
          ? t('粘贴 b23.tv 分享链接，或点「选二维码」自动解析')
          : t('粘贴链接或输入 BV 号')
);

function kindLabel(k: string): string {
  return k === 'user' ? t('UP主') : k === 'season' ? t('合集') : k === 'series' ? t('视频列表')
    : k === 'collection' ? t('收藏集') : t('视频');
}
function kindIcon(k: string): string {
  return k === 'user' ? 'people' : k === 'series' ? 'series' : k === 'season' ? 'collection'
    : k === 'collection' ? 'collection' : 'film';
}
</script>

<template>
  <div class="card hero-card">
    <div class="hero-body">
          <label class="input-label">{{ inputLabel }}</label>
          <div class="parse-row">
            <div class="input-shell">
              <FluentInput v-model="target" :aria-label="inputLabel" :placeholder="inputPlaceholder" @enter="doInspect">
                <FluentIcon slot="start" name="link" :size="16" />
                <fluent-button
                  v-if="target"
                  slot="end"
                  class="input-clear"
                  appearance="subtle"
                  size="small"
                  :aria-label="$t('清空输入')"
                  :title="$t('清空')"
                  @click="target = ''"
                >
                  <FluentIcon name="close" :size="14" />
                </fluent-button>
              </FluentInput>
            </div>
            <fluent-button
              v-if="kind === 'collection' && !IS_WEB && !IS_HARMONY"
              class="qr-btn"
              appearance="subtle"
              :disabled.prop="inspecting"
              :title="$t('选择收藏集分享二维码图片，自动解码链接并解析')"
              @click="chooseCollectionQr"
            >
              <FluentIcon slot="start" name="folder" :size="16" />{{ $t('选二维码') }}</fluent-button>
            <fluent-button class="parse-btn" appearance="primary" :disabled.prop="inspecting" @click="doInspect">
              <FluentIcon slot="start" name="search" :size="16" /> {{ inspecting ? $t('解析中…') : $t('解析') }}
            </fluent-button>
          </div>

      <div v-if="kind === 'collection'" class="collection-options">
        <span class="options-label">{{ $t('下载内容') }}</span>
        <label v-for="opt in assetOptions" :key="opt.key" class="asset-option">
          <fluent-checkbox
            :checked.prop="collectionAssets.has(opt.key)"
            @change="toggleCollectionAsset(opt.key)"
          />
          <span>{{ opt.label }}</span>
        </label>
      </div>

      <!-- 历史记录并入解析面板，无独立卡片 -->
      <div class="history-inline">
        <div class="history-inline-head">
          <span>{{ $t('历史记录') }}</span>
          <span class="tiny muted">{{ $t('{count} 条 · 点击条目重新解析', { count: history.length }) }}</span>
          <button v-if="history.length" type="button" class="history-clear" @click="clearHistory">{{ $t('全部删除') }}</button>
        </div>
        <div v-if="!history.length" class="empty-state tiny muted">{{ $t('暂无解析记录') }}</div>
        <div v-else class="history-list">
          <div v-for="h in history" :key="h.bvid" class="history-row">
            <button class="history-item" @click="useHistory(h)">
              <FluentIcon :name="kindIcon(h.kind)" :size="16" />
              <div class="history-main">
                <div class="task-title">{{ h.title }}</div>
                <div class="tiny muted history-sub"><span class="mono">{{ h.kind === 'video' ? h.bvid : h.input.slice(0, 40) }}</span><span v-if="h.owner">{{ ` · ${h.owner}` }}</span></div>
              </div>
            </button>
            <button
              type="button"
              class="history-delete"
              :aria-label="$t('删除 {title} 的历史记录', { title: h.title })"
              :title="$t('删除这条记录')"
              @click="deleteHistory(h.bvid)"
            >
              <FluentIcon name="delete" :size="16" />
            </button>
            <button type="button" class="history-meta" @click="useHistory(h)">
              <span class="history-kind" :class="`kind-${h.kind}`">{{ kindLabel(h.kind) }}</span>
              <span class="tiny muted history-time">{{ formatTime(h.at) }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.parse-row {
  display: flex;
  align-items: center;
  gap: 12px;

  .input-shell {
    flex: 1;
    min-width: 0;
    height: 48px;

    :deep(.f-input) {
      display: block;
      width: 100%;
      max-width: none;
      height: 48px;
    }

    :deep(fluent-text-input::part(root)) { height: 48px; }
    // f2d 聚焦时把 border-bottom 从 1px 改成 0，内容盒高度变化会让 start/end 图标下移 0.5px。
    // 保留 1px 透明底边，视觉不变但布局稳定。
    :deep(fluent-text-input:focus-within::part(root)) { border-bottom: 1px solid transparent; }
    :deep(svg) { pointer-events: none; }
  }

  .input-clear {
    width: 34px;
    height: 34px;
    min-width: 0;
    padding: 0;
    color: var(--text-3);
  }
}
.qr-btn { height: 48px; flex: none; }
.parse-btn { height: 48px; flex: none; }
.collection-options {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 14px;
  padding: 10px 12px;
  border: 1px solid var(--stroke);
  border-radius: 10px;
  background: var(--card-subtle, transparent);
  font-size: 12px;
}
.options-label { font-weight: 600; color: var(--text-2); }
.asset-option { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
.history-inline {
  margin-top: 24px;
  flex: 1;
  min-height: 0;
  border-top: 1px solid var(--stroke);
  display: flex;
  flex-direction: column;

  .empty-state { flex: 1; display: grid; place-items: center; padding: 0; }
}
.history-inline-head { display: flex; align-items: baseline; gap: 10px; padding: 16px 8px 8px; font-size: 13px; font-weight: 600; }
.history-clear {
  margin-left: auto;
  padding: 3px 8px;
  border-radius: 6px;
  color: var(--text-3);
  font-size: 12px;
  font-weight: 400;

  &:hover { background: var(--hover); color: var(--text-2); }
  &:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
}
.history-list { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; }
.history-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 8px;
  border-bottom: 1px solid var(--stroke);

  &:last-child { border-bottom: 0; }
  &:hover,
  &:focus-within { background: var(--hover); border-radius: 8px; }
  &:hover .history-delete,
  &:focus-within .history-delete { opacity: 1; }
}
.history-item {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
  padding: 0;
  text-align: left;

  &:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
}
.history-delete {
  flex: none;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 6px;
  color: var(--text-3);
  opacity: 0;
  transition: opacity 0.12s ease, color 0.12s ease, background 0.12s ease;

  &:hover { color: var(--error); background: var(--hover); }
  &:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
}
.history-main { flex: 1; min-width: 0; }
// ID / BVID 用等宽便于辨认，UP 主昵称是自然语言，沿用正文 Segoe UI Variable Text，
// 避免中文落在 Cascadia Code 上回退后与数字字形割裂。
.history-sub {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.history-meta {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
  padding: 0;
  cursor: pointer;

  &:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
}
.history-kind {
  font-size: 11px;
  line-height: 1.4;
  padding: 1px 7px;
  border-radius: 5px;
  white-space: nowrap;

  &.kind-video { background: var(--accent-soft); color: var(--accent); }
  &.kind-user { background: rgba(127, 119, 221, 0.14); color: #8b83e8; }
  &.kind-season { background: rgba(29, 158, 117, 0.14); color: #1d9e75; }
  &.kind-series { background: rgba(201, 123, 29, 0.14); color: #c97b1d; }
  &.kind-collection { background: rgba(127, 119, 221, 0.16); color: #7f77dd; }
}
.history-time { flex: none; }

@media (max-width: 720px) {
  // 手机端历史记录也走单页信息流，不在卡片内单独滚动。
  .history-inline { flex: none; }
  .history-list { overflow: visible; }
}

// 触屏没有 hover，删除入口保持可见，否则用户无法触发。
@media (hover: none) {
  .history-delete { opacity: 1; }
}
</style>
