<script setup lang="ts">
import { IS_WEB } from '../bridge';
import { computed, ref, watch } from 'vue';
import { useAppState } from '../composables/useAppState';
import { useImageCache } from '../composables/useImageCache';
import type { Task, TaskItem } from '../types';
import FluentIcon from './FluentIcon.vue';

const { coverSrc } = useImageCache();

const {
  tasks, clearQueue, pauseTask, resumeTask, redownloadTask,
  openVideoFile, showInFolder, askDelete,
} = useAppState();

/** 扁平化后的队列行：每个实际下载的视频（分 P）独立一行。 */
interface QueueRow {
  key: string;
  task: Task;
  item: TaskItem;
}

const rows = computed<QueueRow[]>(() => {
  const out: QueueRow[] = [];
  for (const task of tasks.value) {
    if (!task.items.length) {
      // 旧任务/未收到 plan：保留一行占位，避免任务凭空消失。
      out.push({
        key: `${task.id}-legacy`, task,
        item: {
          bvid: task.bvid, page: 1, title: task.title, pic: '', file: '',
          owner: '', source: 'video', collectionName: '', collectionKind: '',
          index: 0, taskId: task.id, status: task.status,
        },
      });
      continue;
    }
    for (const item of task.items) {
      out.push({ key: `${task.id}-${item.bvid}-${item.page}-${item.file}`, task, item });
    }
  }
  return out;
});

const selected = ref<Set<string>>(new Set());

function rowStatusLabel(item: TaskItem): string {
  if (item.status === 'running') return `下载中 ${progressOf(item)}%`;
  if (item.status === 'paused') return '已暂停';
  if (item.status === 'done') return '已下载';
  if (item.status === 'failed') return '失败';
  return '排队中';
}

function badgeClass(status: string): string {
  if (status === 'done') return 'success';
  if (status === 'failed') return 'warn';
  if (status === 'paused') return 'paused';
  if (status === 'running') return 'running';
  return '';
}

/** 进度条数值：已完成 100、失败/排队 0、其余取上报的字节百分比。 */
function progressOf(item: TaskItem): number {
  if (item.status === 'done') return 100;
  if (item.status === 'queued' || item.status === 'failed') return 0;
  return item.progress ?? 0;
}

/** 是否显示进度条：进行中、暂停、完成的行都显示（排队显示空槽）。 */
function showProgress(item: TaskItem): boolean {
  return item.status !== 'failed';
}

/** 来源标注：仅合集/视频列表需要额外标注；单视频与 UP 主空间由 owner 字段体现。 */
function sourceTag(item: TaskItem): string {
  const name = item.collectionName;
  if (item.source === 'series') return name ? `视频列表 · ${name}` : '视频列表';
  if (item.source === 'season') return name ? `合集 · ${name}` : '合集';
  return '';
}

/** 标题兜底：plan 未带标题时用任务标题 + 分 P 号。 */
function itemTitle(item: TaskItem, task: Task): string {
  return item.title || `${task.title} · P${item.page}`;
}

/** UP 主兜底：旧任务 items 无 owner，按任务标题推断（user 来源标题即 UP 主名）。 */
function ownerOf(row: QueueRow): string {
  if (row.item.owner) return row.item.owner;
  // 单视频任务的标题就是视频标题，无法推断 UP 主；合集/列表用任务名做兜底。
  if (row.item.collectionName) return row.item.collectionName.split(' · ')[0];
  if (row.item.source === 'user' || row.item.source === 'season' || row.item.source === 'series') {
    return row.task.title || '';
  }
  return '';
}

/** 相对路径兜底：旧任务无 relPath 时从 task.files 按文件名匹配。 */
function relPathOf(row: QueueRow): string {
  if (row.item.relPath) return row.item.relPath;
  if (!row.task.dir) return '';
  const hit = row.task.files.find((f) => f.split(/[\\/]/).pop() === row.item.file);
  return hit || row.item.file;
}

// 细粒度更新：ref 包裹的 Set 是响应式的，原地增删只触发相关行的 patch，
// 避免整表替换导致所有行重渲染（队列很大时这是主要卡顿来源之一）。
function toggle(key: string) {
  selected.value.has(key) ? selected.value.delete(key) : selected.value.add(key);
}

function toggleAll() {
  const all = rows.value.map((r) => r.key);
  const shouldSelect = !all.every((k) => selected.value.has(k));
  for (const k of all) shouldSelect ? selected.value.add(k) : selected.value.delete(k);
}

const allSelected = computed(() => rows.value.length > 0 && rows.value.every((r) => selected.value.has(r.key)));
const selectedRows = computed(() => rows.value.filter((r) => selected.value.has(r.key)));
/** 批量操作映射到所属任务：一个下载进程 = 一个任务，去重后执行。 */
const selectedTaskIds = computed(() => [...new Set(selectedRows.value.map((r) => r.task.id))]);
const canPause = computed(() => selectedRows.value.some((r) => r.item.status === 'running' || r.item.status === 'queued'));
const canResume = computed(() => selectedRows.value.some((r) => r.item.status === 'paused'));
const canRedownload = computed(() => selectedRows.value.some((r) => r.item.status !== 'running'));

// 任务被删除后清掉对应的勾选，避免出现「全选 (0/1)」里残留的幽灵选中。
watch(rows, (list) => {
  const keys = new Set(list.map((r) => r.key));
  for (const k of [...selected.value]) if (!keys.has(k)) selected.value.delete(k);
});

function batchPause() {
  for (const id of selectedTaskIds.value) void pauseTask(id);
}
function batchResume() {
  for (const id of selectedTaskIds.value) void resumeTask(id);
}
function batchRedownload() {
  for (const id of selectedTaskIds.value) void redownloadTask(id);
}
</script>

<template>
  <section class="page queue-page">
    <div class="page-head">
      <div>
        <h1>任务队列</h1>
        <p class="section-sub">每个视频独立一行，实时查看分 P 下载与合成状态，支持暂停续传与批量操作。</p>
      </div>
      <div class="head-actions">
        <fluent-button :disabled.prop="!canPause" title="暂停勾选视频所属的下载任务" @click="batchPause">
          <FluentIcon slot="start" name="pause" :size="15" /> 暂停
        </fluent-button>
        <fluent-button :disabled.prop="!canResume" title="继续勾选视频所属的下载任务（断点续传）" @click="batchResume">
          <FluentIcon slot="start" name="play" :size="15" /> 继续
        </fluent-button>
        <fluent-button :disabled.prop="!canRedownload" title="重新下载勾选视频" @click="batchRedownload">
          <FluentIcon slot="start" name="redo" :size="15" /> 重新下载
        </fluent-button>
        <fluent-button :disabled.prop="!selectedRows.length" appearance="steer" title="删除勾选视频" @click="askDelete(selectedTaskIds, selectedRows.length)">
          <FluentIcon slot="start" name="delete" :size="15" /> 删除
        </fluent-button>
        <fluent-button title="清空已完成/失败任务" @click="clearQueue">
          <FluentIcon slot="start" name="refresh" :size="15" /> 清空队列
        </fluent-button>
      </div>
    </div>

    <div class="card queue-page-card">
      <div class="list-toolbar">
        <label class="select-all">
          <input type="checkbox" :checked="allSelected" @change="toggleAll" />
          <span class="tiny muted">全选（{{ selectedRows.length }}/{{ rows.length }}）</span>
        </label>
        <span class="tiny muted batch-hint">暂停 / 继续作用于同一批下载任务</span>
      </div>

      <div class="queue-scroll">
        <div
          v-for="row in rows"
          :key="row.key"
          class="video-row"
          :class="{ selected: selected.has(row.key), legacy: !row.item.file }"
        >
          <input class="row-check" type="checkbox" :checked="selected.has(row.key)" @change="toggle(row.key)" />

          <div class="video-cover" :class="row.item.status">
            <img v-if="row.item.pic" :src="coverSrc(row.item.pic)" alt="封面" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
            <FluentIcon v-else name="film" :size="20" />
          </div>

          <div class="video-info">
            <div class="video-title">{{ itemTitle(row.item, row.task) }}</div>
            <div class="video-meta tiny muted">
              <template v-if="ownerOf(row)">
                <span class="video-owner">{{ ownerOf(row) }}</span>
                <span class="dot">·</span>
              </template>
              <span>{{ row.item.bvid }}</span>
              <span class="dot">·</span>
              <span>P{{ row.item.page }}</span>
              <template v-if="sourceTag(row.item)">
                <span class="dot">·</span>
                <span class="source-tag">{{ sourceTag(row.item) }}</span>
              </template>
            </div>
          </div>

          <span class="badge" :class="badgeClass(row.item.status)">{{ rowStatusLabel(row.item) }}</span>

          <div class="row-actions">
            <template v-if="row.item.status === 'done'">
              <button class="action-btn" title="打开视频" @click="openVideoFile(row.task.dir || '', relPathOf(row))">
                <FluentIcon name="play" :size="16" />
              </button>
              <button v-if="!IS_WEB" class="action-btn" title="打开视频所在目录" @click="showInFolder(row.task.dir || '', relPathOf(row))">
                <FluentIcon name="folder" :size="16" />
              </button>
            </template>
            <button v-if="row.item.status === 'running' || row.item.status === 'queued'" class="action-btn" title="暂停所属下载任务" @click="pauseTask(row.task.id)">
              <FluentIcon name="pause" :size="16" />
            </button>
            <button v-if="row.item.status === 'paused'" class="action-btn" title="继续（断点续传）" @click="resumeTask(row.task.id)">
              <FluentIcon name="play" :size="16" />
            </button>
            <button v-if="row.item.status !== 'running'" class="action-btn" title="重新下载" @click="redownloadTask(row.task.id)">
              <FluentIcon name="redo" :size="16" />
            </button>
            <button class="action-btn danger" title="删除" @click="askDelete([row.task.id], 1)">
              <FluentIcon name="delete" :size="16" />
            </button>
          </div>

          <!-- 进度条独占一行，位于视频信息与操作按钮下方；百分比已并入「下载中」标签。 -->
          <div v-if="showProgress(row.item)" class="progress-row">
            <div class="mini-progress">
              <div
                class="mini-progress-fill"
                :class="{ done: row.item.status === 'done', paused: row.item.status === 'paused' }"
                :style="{ width: progressOf(row.item) + '%' }"
              ></div>
            </div>
          </div>
        </div>

        <div v-if="!rows.length" class="empty-state muted">队列为空，去「下载」页添加任务吧。</div>
      </div>
    </div>

  </section>
</template>

<style scoped lang="scss">
@use '../styles/tokens' as *;

// 队列页固定高度：页头不动，列表区自身滚动（父级 .content 已有确定高度）。
.queue-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;

  .page-head { flex: none; }
}

.head-actions { display: flex; gap: 6px; flex-wrap: wrap; }
.queue-page-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 8px 12px;
}
.list-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 8px 10px;
  border-bottom: 1px solid var(--stroke);
  flex: none;
}
.select-all { display: flex; align-items: center; gap: 8px; cursor: pointer; }
// 全选框与行选框保持一致：同样的强调色、同样的 16px 尺寸。
.select-all input[type='checkbox'] {
  width: 16px;
  height: 16px;
  accent-color: var(--accent);
  cursor: pointer;
}
.batch-hint { opacity: 0.7; }

.queue-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

/* 每个视频一行：勾选框 / 封面（跨两行）/ 信息与状态 / 操作，进度条独占第二行且从封面右侧开始。 */
.video-row {
  display: grid;
  // 第一列 16→20px：让行选框（16px）右侧多留 4px，与封面的间距 +4px。
  grid-template-columns: 20px 76px minmax(0, 1fr) auto auto;
  grid-template-rows: auto auto;
  column-gap: 11px;
  row-gap: 6px;
  align-items: center;
  min-height: 58px;
  padding: 7px 8px;
  // 选中/悬停高亮要整行铺满、不带圆角矩形：行本身不设 border-radius，
  // 否则选中的 accent-soft 背景会呈现四角圆润的色块，与列表分隔线割裂。
  // 视口外行跳过渲染：队列无 absolute 浮层（操作都是普通按钮），可安全使用，
  // 几千行时显著降低首屏与滚动开销；contain-intrinsic-size 提供占位高度防跳动。
  content-visibility: auto;
  contain-intrinsic-size: auto 58px;

  & + .video-row { border-top: 1px solid var(--stroke); }
  &:hover { background: var(--hover); }
  &.selected { background: var(--accent-soft); }
}
.row-check {
  grid-column: 1;
  grid-row: 1 / span 2; // 跨两行并垂直居中，与封面（也跨两行）视觉对齐
  align-self: center;
  width: 16px;
  height: 16px;
  accent-color: var(--accent);
  cursor: pointer;
}
.badge { grid-column: 4; grid-row: 1; justify-self: end; }
.row-actions { grid-column: 5; grid-row: 1; display: flex; gap: 2px; }

.video-cover {
  grid-column: 2;
  grid-row: 1 / span 2;
  // 封面统一 16:10：仍占合并的两行网格区（进度条从封面右侧开始），
  // 但用确定宽高代替 stretch，否则 stretch 会覆盖 aspect-ratio。
  align-self: center;
  width: 76px;
  aspect-ratio: 16 / 10;
  border-radius: 6px;
  overflow: hidden;
  background: var(--accent-soft);
  display: grid;
  place-items: center;
  color: var(--accent);

  img { width: 100%; height: 100%; object-fit: cover; display: block; }
  &.done { background: linear-gradient(150deg, #d9f7e2, #93d8a8); }
  &.failed { background: linear-gradient(150deg, #ffe0e4, #f4a3ad); }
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

/* 进度条独占第二行：从第 3 列（封面右侧）铺到第 5 列（操作按钮下方），不再显示文字提示。 */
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
  .queue-page { height: auto; min-height: 0; }
  .queue-page > .page-head { flex-direction: column; }
  .queue-page-card { overflow: visible; padding: 8px; }
  .queue-scroll { overflow: visible; }
  .list-toolbar { flex-wrap: wrap; }
  .video-row {
    grid-template-columns: 20px 56px minmax(0, 1fr) auto;
    // 第三行专放操作按钮：PC 端仍与状态标签同排，移动端移到进度条下方。
    grid-template-rows: auto auto auto;
    column-gap: 8px;
    padding: 8px;
  }
  // 勾选框与封面贯穿三行，随卡片整体高度垂直居中。
  .row-check, .video-cover { grid-row: 1 / span 3; }
  .video-cover { width: 56px; }
  .badge { grid-column: 4; grid-row: 1; }
  .progress-row { grid-column: 3 / -1; grid-row: 2; }
  .row-actions {
    grid-column: 3 / -1;
    grid-row: 3;
    justify-self: end;
    margin-top: 2px;
  }
  // 失败行不显示进度条：按钮上移到第二行，避免留出空槽。
  .video-row:not(:has(.progress-row)) .row-actions { grid-row: 2; }
}

</style>
