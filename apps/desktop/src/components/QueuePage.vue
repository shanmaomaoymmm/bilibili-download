<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAppState } from '../composables/useAppState';
import { useImageCache } from '../composables/useImageCache';
import type { Task, TaskItem } from '../types';
import FluentIcon from './FluentIcon.vue';

const { coverSrc } = useImageCache();

const {
  tasks, clearQueue, pauseTask, resumeTask, redownloadTask, deleteTasks,
  openVideoFile, showInFolder,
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

function rowStatusLabel(status: string): string {
  if (status === 'running') return '下载中';
  if (status === 'paused') return '已暂停';
  if (status === 'done') return '已下载';
  if (status === 'failed') return '失败';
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

/** 进度条旁文案：阶段 + 百分比。 */
function progressText(item: TaskItem): string {
  const pct = progressOf(item);
  if (item.status === 'done') return '已完成';
  if (item.status === 'failed') return '下载失败';
  if (item.status === 'queued') return '排队中';
  const stage = item.stage === 'audio' ? '音频' : item.stage === 'merge' ? '合成' : '视频';
  return `${stage} ${pct}%`;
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

function toggle(key: string) {
  const next = new Set(selected.value);
  next.has(key) ? next.delete(key) : next.add(key);
  selected.value = next;
}

function toggleAll() {
  const all = rows.value.map((r) => r.key);
  selected.value = all.every((k) => selected.value.has(k)) ? new Set() : new Set(all);
}

const allSelected = computed(() => rows.value.length > 0 && rows.value.every((r) => selected.value.has(r.key)));
const selectedRows = computed(() => rows.value.filter((r) => selected.value.has(r.key)));
/** 批量操作映射到所属任务：一个下载进程 = 一个任务，去重后执行。 */
const selectedTaskIds = computed(() => [...new Set(selectedRows.value.map((r) => r.task.id))]);
const canPause = computed(() => selectedRows.value.some((r) => r.item.status === 'running' || r.item.status === 'queued'));
const canResume = computed(() => selectedRows.value.some((r) => r.item.status === 'paused'));
const canRedownload = computed(() => selectedRows.value.some((r) => r.item.status !== 'running'));

/** 删除确认弹窗状态。 */
const confirmOpen = ref(false);
const confirmTaskIds = ref<string[]>([]);
const confirmRowCount = ref(0);
const alsoDeleteFiles = ref(false);

function askDelete(taskIds: string[], rowCount: number) {
  if (!taskIds.length) return;
  confirmTaskIds.value = taskIds;
  confirmRowCount.value = rowCount;
  alsoDeleteFiles.value = false; // 默认不删文件，保留成品
  confirmOpen.value = true;
}

async function confirmDelete() {
  const ids = [...confirmTaskIds.value];
  confirmOpen.value = false;
  const removed = new Set(rows.value.filter((r) => ids.includes(r.task.id)).map((r) => r.key));
  const next = new Set(selected.value);
  for (const k of removed) next.delete(k);
  selected.value = next;
  await deleteTasks(ids, alsoDeleteFiles.value);
}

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
            <img v-if="row.item.pic" :src="coverSrc(row.item.pic)" alt="封面" referrerpolicy="no-referrer" />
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
            <div v-if="showProgress(row.item)" class="progress-row">
              <div class="mini-progress">
                <div
                  class="mini-progress-fill"
                  :class="{ done: row.item.status === 'done', paused: row.item.status === 'paused' }"
                  :style="{ width: progressOf(row.item) + '%' }"
                ></div>
              </div>
              <span class="progress-text tiny muted">{{ progressText(row.item) }}</span>
            </div>
          </div>

          <span class="badge" :class="badgeClass(row.item.status)">{{ rowStatusLabel(row.item.status) }}</span>

          <div class="row-actions">
            <template v-if="row.item.status === 'done'">
              <button class="action-btn" title="打开视频" @click="openVideoFile(row.task.dir || '', relPathOf(row))">
                <FluentIcon name="play" :size="16" />
              </button>
              <button class="action-btn" title="打开视频所在目录" @click="showInFolder(row.task.dir || '', relPathOf(row))">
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
        </div>

        <div v-if="!rows.length" class="empty-state muted">队列为空，去「下载」页添加任务吧。</div>
      </div>
    </div>

    <!-- 删除二次确认 -->
    <Transition name="confirm-fade">
      <div v-if="confirmOpen" class="confirm-overlay" @click.self="confirmOpen = false">
        <div class="card confirm-dialog">
          <div class="dialog-head">
            <strong>删除任务</strong>
            <button class="action-btn" title="关闭" @click="confirmOpen = false">
              <FluentIcon name="close" :size="15" />
            </button>
          </div>
          <p class="confirm-text">
            确定删除选中的 {{ confirmRowCount }} 个视频（属于 {{ confirmTaskIds.length }} 个下载任务）吗？此操作不可撤销。
          </p>
          <label class="confirm-check">
            <input v-model="alsoDeleteFiles" type="checkbox" />
            <span>同时删除已下载的文件</span>
          </label>
          <p class="tiny muted confirm-hint">未勾选时保留已下载文件；未完成的分片文件一律清理。</p>
          <div class="dialog-actions">
            <fluent-button @click="confirmOpen = false">取消</fluent-button>
            <fluent-button appearance="steer" @click="confirmDelete">删除</fluent-button>
          </div>
        </div>
      </div>
    </Transition>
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
.batch-hint { opacity: 0.7; }

.queue-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

/* 每个视频一行：封面（本地缓存）+ 标题/UP主/BV/分P/来源 + 单项状态 */
.video-row {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 58px;
  padding: 7px 8px;
  border-radius: 9px;

  & + .video-row { border-top: 1px solid var(--stroke); border-radius: 0; }
  &:hover { background: var(--hover); }
  &.selected { background: var(--accent-soft); }
}
.row-check { width: 16px; height: 16px; flex: none; accent-color: var(--accent); cursor: pointer; }
.row-actions { display: flex; gap: 2px; flex: none; }

.video-cover {
  width: 76px;
  height: 46px;
  flex: none;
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
.video-info { flex: 1; min-width: 0; }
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

/* 逐行下载进度条：细轨道 + 强调色填充 + 阶段/百分比文案 */
.progress-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 5px;
}
.mini-progress {
  flex: 1;
  min-width: 0;
  height: 4px;
  border-radius: 2px;
  background: var(--subtle);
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
.progress-text {
  flex: none;
  min-width: 62px;
  text-align: right;
  font-variant-numeric: tabular-nums;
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
  background: var(--subtle);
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

.confirm-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(3px);
}
.confirm-dialog { width: 380px; padding: 20px; display: flex; flex-direction: column; gap: 12px; }
.dialog-head { display: flex; align-items: center; justify-content: space-between; }
.confirm-text { margin: 0; font-size: 13px; }
.confirm-check { display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; }
.confirm-hint { margin: -6px 0 0; }
.dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
.confirm-fade-enter-active, .confirm-fade-leave-active { transition: opacity 0.18s ease; }
.confirm-fade-enter-from, .confirm-fade-leave-to { opacity: 0; }
</style>
