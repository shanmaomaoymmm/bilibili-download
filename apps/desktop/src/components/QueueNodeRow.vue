<script setup lang="ts">
/** 任务队列树的一行：集合 / 视频 / 分 P 共用同一套布局，分 P 不渲染封面。 */
import { computed } from 'vue';
import { IS_WEB } from '../bridge';
import { t } from '../i18n';
import { useAppState } from '../composables/useAppState';
import { useImageCache } from '../composables/useImageCache';
import {
  badgeClass, sourceTag, statusLabel,
  type QueueNode,
} from '../composables/useQueueTree';
import FluentIcon from './FluentIcon.vue';

const props = defineProps<{
  node: QueueNode;
  /** 0=根节点，1=集合内的视频 / 单视频的分 P，2=集合内视频的分 P。 */
  level: number;
  selected: boolean;
  expanded: boolean;
  /** 集合被部分勾选时显示半选态。 */
  indeterminate?: boolean;
  /** 首行不画顶部分隔线。 */
  first?: boolean;
}>();

const emit = defineEmits<{
  (e: 'toggle-select', key: string): void;
  (e: 'toggle-expand', key: string): void;
}>();

const { coverSrc } = useImageCache();
const {
  openVideoFile, showInFolder, pauseTask, resumeTask, redownloadTask, askDelete,
} = useAppState();

const isPart = computed(() => props.node.kind === 'part');
const selectable = computed(() => !isPart.value);
const canExpand = computed(() => props.node.children.length > 0);
const taskId = computed(() => props.node.task.id);
const dir = computed(() => props.node.task.dir || '');
const badge = computed(() => badgeClass(props.node.status));
const statusText = computed(() => statusLabel(props.node));
const tag = computed(() => sourceTag(props.node.item)
  || (props.node.kind === 'group' && props.node.collectionKind === 'user' ? t('UP 主') : ''));
const showProgress = computed(() => props.node.status !== 'failed');
// 集合根节点不提供「打开」：它聚合多个视频，没有唯一可打开的文件。
const canOpenFile = computed(() => props.node.kind !== 'group'
  && props.node.items.some((it) => it.status === 'done') && !!props.node.relPath);
// 集合仍可打开其落盘目录（第一个完成项所在目录），但不选中具体文件。
const canOpenFolder = computed(() => props.node.items.some((it) => it.status === 'done') && !!props.node.relPath);

/** 整行可点击展开/收起；勾选框、操作按钮等交互元素各自处理，不触发展开。 */
function onRowClick(e: MouseEvent) {
  if (!canExpand.value) return;
  const target = e.target as HTMLElement | null;
  if (target?.closest('button, input, a, [role="button"]')) return;
  emit('toggle-expand', props.node.key);
}
</script>

<template>
  <div
    class="queue-node-row"
    :class="[`level-${level}`, { selected, first, part: isPart, expandable: canExpand }]"
    @click="onRowClick"
  >
    <div class="row-lead">
      <input
        v-if="selectable"
        class="row-check"
        type="checkbox"
        :checked="selected"
        :indeterminate.prop="!!indeterminate"
        :title="node.kind === 'group' ? $t('选中集合内全部视频') : $t('选中该视频')"
        @change="emit('toggle-select', node.key)"
      />
      <button
        v-if="canExpand"
        class="expand-btn"
        :title="expanded ? $t('收起') : $t('展开')"
        @click="emit('toggle-expand', node.key)"
      >
        <FluentIcon name="chevron" :size="13" :class="{ open: expanded }" />
      </button>
    </div>

    <!-- 分 P 用 Pn 占位，不请求 / 不显示封面；其余层级保留封面。 -->
    <div v-if="isPart" class="part-slot">P{{ node.page }}</div>
    <div v-else class="video-cover">
      <img
        v-if="node.cover"
        :src="coverSrc(node.cover)"
        :alt="$t('封面')"
        loading="lazy"
        decoding="async"
        referrerpolicy="no-referrer"
      />
      <FluentIcon v-else name="film" :size="20" />
    </div>

    <div class="video-info">
      <div class="video-title">{{ node.title }}</div>
      <div class="video-meta tiny muted">
        <template v-if="isPart">
          <span>P{{ node.page }}</span>
          <template v-if="node.partTitle && node.partTitle !== node.title">
            <span class="dot">·</span>
            <span>{{ node.partTitle }}</span>
          </template>
        </template>
        <template v-else-if="node.kind === 'group'">
          <template v-if="node.owner">
            <span class="video-owner">{{ node.owner }}</span>
            <span class="dot">·</span>
          </template>
          <span>{{ $t('{count} 个视频', { count: node.videoCount }) }}</span>
          <span class="dot">·</span>
          <span>{{ $t('{count} 个分 P', { count: node.partCount }) }}</span>
          <template v-if="tag">
            <span class="dot">·</span>
            <span class="source-tag">{{ tag }}</span>
          </template>
        </template>
        <template v-else>
          <template v-if="node.owner">
            <span class="video-owner">{{ node.owner }}</span>
            <span class="dot">·</span>
          </template>
          <span>{{ node.bvid }}</span>
          <template v-if="node.kind === 'single'">
            <span class="dot">·</span>
            <span>P{{ node.page }}</span>
          </template>
          <template v-if="node.partCount > 1">
            <span class="dot">·</span>
            <span>{{ $t('{count} 个分 P', { count: node.partCount }) }}</span>
          </template>
          <template v-if="tag">
            <span class="dot">·</span>
            <span class="source-tag">{{ tag }}</span>
          </template>
        </template>
      </div>
    </div>

    <span class="badge" :class="badge">{{ statusText }}</span>

    <div class="row-actions">
      <template v-if="canOpenFile">
        <button
          class="action-btn"
          :title="node.isImage ? $t('打开图片') : $t('打开视频')"
          @click="openVideoFile(dir, node.relPath)"
        >
          <FluentIcon :name="node.isImage ? 'image' : 'play'" :size="16" />
        </button>
      </template>
      <template v-if="canOpenFolder && !IS_WEB">
        <button
          v-if="node.kind === 'group'"
          class="action-btn"
          :title="$t('打开集合所在目录')"
          @click="showInFolder(dir, node.relPath)"
        >
          <FluentIcon name="folder" :size="16" />
        </button>
        <button
          v-else
          class="action-btn"
          :title="node.isImage ? $t('打开图片所在目录') : $t('打开视频所在目录')"
          @click="showInFolder(dir, node.relPath)"
        >
          <FluentIcon name="folder" :size="16" />
        </button>
      </template>
      <template v-if="!isPart">
        <button
          v-if="node.status === 'running' || node.status === 'connecting' || node.status === 'queued'"
          class="action-btn"
          :title="$t('暂停所属下载任务')"
          @click="pauseTask(taskId)"
        >
          <FluentIcon name="pause" :size="16" />
        </button>
        <button
          v-if="node.status === 'paused'"
          class="action-btn"
          :title="$t('继续（断点续传）')"
          @click="resumeTask(taskId)"
        >
          <FluentIcon name="play" :size="16" />
        </button>
        <button
          v-if="node.status !== 'running' && node.status !== 'connecting'"
          class="action-btn"
          :title="$t('重新下载')"
          @click="redownloadTask(taskId)"
        >
          <FluentIcon name="redo" :size="16" />
        </button>
        <button class="action-btn danger" :title="$t('删除所属下载任务')" @click="askDelete([taskId], 1)">
          <FluentIcon name="delete" :size="16" />
        </button>
      </template>
    </div>

    <div v-if="showProgress" class="progress-row">
      <div class="mini-progress">
        <div
          class="mini-progress-fill"
          :class="{ done: node.status === 'done', paused: node.status === 'paused' }"
          :style="{ width: node.progress + '%' }"
        ></div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '../styles/tokens' as *;

.queue-node-row {
  display: grid;
  grid-template-columns: 40px 76px minmax(0, 1fr) auto auto;
  grid-template-rows: auto auto;
  column-gap: 8px;
  row-gap: 6px;
  align-items: center;
  min-height: 58px;
  padding: 7px 8px;
  border-top: 1px solid var(--stroke);
  content-visibility: auto;
  contain-intrinsic-size: auto 58px;

  &.first { border-top: 0; }
  &:hover { background: var(--hover); }
  &.expandable { cursor: pointer; }
  &.selected { background: var(--accent-soft); }
  // 缩进仅作用于内容区左侧：引导线与封面仍保持整列对齐。
  &.level-1 { padding-left: 20px; }
  &.level-2 { padding-left: 36px; }
}

.row-lead {
  grid-column: 1;
  grid-row: 1 / span 2;
  display: flex;
  align-items: center;
  gap: 3px;
  align-self: center;
}
.row-check {
  width: 16px;
  height: 16px;
  flex: none;
  accent-color: var(--accent);
  cursor: pointer;
}
.expand-btn {
  width: 18px;
  height: 18px;
  flex: none;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;

  &:hover { background: var(--hover); color: var(--text); }
  &:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  :deep(.fluent-icon) { transition: transform 200ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1)); }
  :deep(.fluent-icon.open) { transform: rotate(90deg); }
}

.badge { grid-column: 4; grid-row: 1; justify-self: end; }
.row-actions { grid-column: 5; grid-row: 1; display: flex; gap: 2px; }

.video-cover,
.part-slot {
  grid-column: 2;
  grid-row: 1 / span 2;
  align-self: center;
  width: 76px;
  aspect-ratio: 16 / 10;
  border-radius: 6px;
  overflow: hidden;
}
.video-cover {
  background: var(--cover-grad);
  display: grid;
  place-items: center;
  color: var(--accent);

  img { width: 100%; height: 100%; object-fit: cover; display: block; }
}
// 分 P 不显示封面：只用一个 Pn 占位块保持各层级列宽一致。
.part-slot {
  display: grid;
  place-items: center;
  background: var(--subtle, var(--hover));
  color: var(--text-2);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.video-info { grid-column: 3; grid-row: 1; min-width: 0; }
.video-title { @include ellipsis; font-size: 12.5px; font-weight: 600; }
.video-meta {
  margin-top: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: flex;
  align-items: center;
}
.video-owner { color: var(--text); font-weight: 500; }
.dot { opacity: 0.5; margin: 0 6px; flex: none; }

.progress-row {
  grid-column: 3 / span 3;
  grid-row: 2;
  display: flex;
  align-items: center;
}
.mini-progress {
  flex: 1;
  min-width: 0;
  height: 4px;
  border-radius: 2px;
  background: var(--subtle, var(--hover));
  overflow: hidden;
}
.mini-progress-fill {
  height: 100%;
  border-radius: 2px;
  background: var(--accent);
  transition: width 0.3s ease;

  &.done { background: #2d9d5c; }
  &.paused { background: var(--text-2); }
}
.source-tag {
  color: var(--accent);
  background: var(--accent-soft);
  border-radius: 4px;
  padding: 0 5px;
  line-height: 15px;
}
.badge {
  flex: none;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  color: var(--text-2);
  background: var(--subtle, var(--hover));
  font-variant-numeric: tabular-nums;

  &.success, &.done { color: #176c35; background: rgba(33, 155, 76, 0.14); }
  &.warn, &.failed { color: #a02032; background: rgba(196, 43, 59, 0.14); }
  &.running { color: var(--accent); background: var(--accent-soft); }
  &.paused { color: var(--text-2); background: var(--subtle); }
}
.action-btn {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;

  &:hover { background: var(--hover); color: var(--text); }
  &:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  &.danger:hover { background: rgba(196, 43, 59, 0.12); color: #c42b3b; }
}

@media (max-width: 720px) {
  .queue-node-row {
    grid-template-columns: 40px 56px minmax(0, 1fr) auto;
    grid-template-rows: auto auto auto;
    column-gap: 8px;
    padding: 8px;
  }
  .row-lead, .video-cover, .part-slot { grid-row: 1 / span 3; }
  .video-cover, .part-slot { width: 56px; }
  .badge { grid-column: 4; grid-row: 1; }
  .progress-row { grid-column: 3 / -1; grid-row: 2; }
  .row-actions {
    grid-column: 3 / -1;
    grid-row: 3;
    justify-self: end;
    margin-top: 2px;
  }
  .queue-node-row:not(:has(.progress-row)) .row-actions { grid-row: 2; }
}
</style>
