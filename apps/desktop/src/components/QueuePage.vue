<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useAppState } from '../composables/useAppState';
import {
  allNodeKeys, buildQueueTree, videoNodes, type QueueNode,
} from '../composables/useQueueTree';
import QueueNodeRow from './QueueNodeRow.vue';
import FluentIcon from './FluentIcon.vue';

const {
  tasks, clearQueue, pauseTask, resumeTask, redownloadTask, askDelete,
} = useAppState();

/** 集合 → 视频 → 分 P；两个层级可折叠，单视频单 P 不套层。 */
const nodes = computed<QueueNode[]>(() => buildQueueTree(tasks.value));
const expanded = ref<Set<string>>(new Set());
/** 勾选粒度是「视频」：勾集合 = 勾内部分 P 全部视频，分 P 不单独勾选。 */
const selected = ref<Set<string>>(new Set());

const nodeByKey = computed(() => {
  const map = new Map<string, QueueNode>();
  const walk = (list: QueueNode[]) => {
    for (const node of list) {
      map.set(node.key, node);
      walk(node.children);
    }
  };
  walk(nodes.value);
  return map;
});

/** 所有可选视频（集合展开为其下视频），用于「全选 N/M 个视频」。 */
const allVideos = computed(() => videoNodes(nodes.value));

/** 选中集合时按其下全部视频计入勾选。 */
const selectedVideos = computed(() => {
  const out = new Map<string, QueueNode>();
  for (const key of selected.value) {
    const node = nodeByKey.value.get(key);
    if (!node) continue;
    if (node.kind === 'group') {
      for (const video of node.children) out.set(video.key, video);
    } else if (node.kind === 'video' || node.kind === 'single') {
      out.set(node.key, node);
    }
  }
  return [...out.values()];
});
const selectedVideoKeys = computed(() => new Set(selectedVideos.value.map((v) => v.key)));

const allSelected = computed(() => allVideos.value.length > 0 && selectedVideos.value.length === allVideos.value.length);
/** 批量操作映射到所属任务：一个下载进程 = 一个任务，去重后执行。 */
const selectedTaskIds = computed(() => [...new Set(selectedVideos.value.map((v) => v.task.id))]);
const canPause = computed(() => selectedVideos.value.some((v) => v.status === 'running' || v.status === 'connecting' || v.status === 'queued'));
const canResume = computed(() => selectedVideos.value.some((v) => v.status === 'paused'));
const canRedownload = computed(() => selectedVideos.value.some((v) => v.status !== 'running' && v.status !== 'connecting'));

/** 细粒度更新：原地增删响应式 Set 只触发相关行，避免整表替换。 */
function toggle(key: string) {
  selected.value.has(key) ? selected.value.delete(key) : selected.value.add(key);
}

function toggleExpand(key: string) {
  expanded.value.has(key) ? expanded.value.delete(key) : expanded.value.add(key);
}

function toggleAll() {
  if (allSelected.value) {
    selected.value.clear();
    return;
  }
  for (const node of nodes.value) selected.value.add(node.key);
}

/** 集合半选态：自身未勾选但内部有视频被勾选。 */
function indeterminateOf(node: QueueNode): boolean {
  if (node.kind !== 'group' || selected.value.has(node.key)) return false;
  const picked = node.children.filter((v) => selectedVideoKeys.value.has(v.key)).length;
  return picked > 0 && picked < node.children.length;
}

// 任务被删除/重建后清掉对应的勾选与展开状态，避免残留的幽灵行。
watch(nodes, (list) => {
  const keys = allNodeKeys(list);
  for (const key of [...selected.value]) if (!keys.has(key)) selected.value.delete(key);
  for (const key of [...expanded.value]) if (!keys.has(key)) expanded.value.delete(key);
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
        <h1>{{ $t('任务队列') }}</h1>
        <p class="section-sub">{{ $t('集合与多 P 视频按层级折叠展示，展开可查看每个视频及其分 P 的实时状态。') }}</p>
      </div>
      <div class="head-actions">
        <fluent-button :disabled.prop="!canPause" :title="$t('暂停勾选视频所属的下载任务')" @click="batchPause">
          <FluentIcon slot="start" name="pause" :size="15" />{{ $t('暂停') }}</fluent-button>
        <fluent-button :disabled.prop="!canResume" :title="$t('继续勾选视频所属的下载任务（断点续传）')" @click="batchResume">
          <FluentIcon slot="start" name="play" :size="15" />{{ $t('继续') }}</fluent-button>
        <fluent-button :disabled.prop="!canRedownload" :title="$t('重新下载勾选视频')" @click="batchRedownload">
          <FluentIcon slot="start" name="redo" :size="15" />{{ $t('重新下载') }}</fluent-button>
        <fluent-button :disabled.prop="!selectedVideos.length" :title="$t('删除勾选视频')" @click="askDelete(selectedTaskIds, selectedVideos.length)">
          <FluentIcon slot="start" name="delete" :size="15" />{{ $t('删除') }}</fluent-button>
        <fluent-button :title="$t('清空已完成/失败任务')" @click="clearQueue">
          <FluentIcon slot="start" name="refresh" :size="15" />{{ $t('清空队列') }}</fluent-button>
      </div>
    </div>

    <div class="card queue-page-card">
      <div class="list-toolbar">
        <label class="select-all">
          <input type="checkbox" :checked="allSelected" @change="toggleAll" />
          <span class="tiny muted">{{ $t('全选（{selected}/{total} 个视频）', { selected: selectedVideos.length, total: allVideos.length }) }}</span>
        </label>
        <span class="tiny muted batch-hint">{{ $t('暂停 / 继续作用于同一批下载任务') }}</span>
      </div>

      <div class="queue-scroll">
        <template v-for="(node, index) in nodes" :key="node.key">
          <div class="queue-root">
            <QueueNodeRow
              :node="node"
              :level="0"
              :first="index === 0"
              :selected="selected.has(node.key)"
              :expanded="expanded.has(node.key)"
              :indeterminate="indeterminateOf(node)"
              @toggle-select="toggle"
              @toggle-expand="toggleExpand"
            />

            <!-- 集合下：视频 → 分 P；单个多 P 视频：直接展开分 P。最多两层折叠。 -->
            <Transition name="collapse">
              <div v-if="expanded.has(node.key)" class="collapse-panel">
                <div class="collapse-inner">
                  <template v-if="node.kind === 'group'">
                    <template v-for="video in node.children" :key="video.key">
                      <QueueNodeRow
                        :node="video"
                        :level="1"
                        :selected="selected.has(video.key)"
                        :expanded="expanded.has(video.key)"
                        @toggle-select="toggle"
                        @toggle-expand="toggleExpand"
                      />
                      <Transition name="collapse">
                        <div v-if="expanded.has(video.key)" class="collapse-panel">
                          <div class="collapse-inner">
                            <QueueNodeRow
                              v-for="part in video.children"
                              :key="part.key"
                              :node="part"
                              :level="2"
                              :selected="false"
                              :expanded="false"
                            />
                          </div>
                        </div>
                      </Transition>
                    </template>
                  </template>
                  <template v-else>
                    <QueueNodeRow
                      v-for="part in node.children"
                      :key="part.key"
                      :node="part"
                      :level="1"
                      :selected="false"
                      :expanded="false"
                    />
                  </template>
                </div>
              </div>
            </Transition>
          </div>
        </template>

        <div v-if="!nodes.length" class="empty-state muted">{{ $t('队列为空，去「下载」页添加任务吧。') }}</div>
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

// 五个批量按钮：用 Grid 按固定列数排列，换行时每行数量尽量均衡（3+2 或 2+2+1），
// 避免 flex-wrap 按内容宽度自然换行出现 4+1 或每个按钮独占一行。
// 列宽 minmax(max-content, 1fr)：永远不会压缩到比按钮文字更窄，任何窗口宽度下文字都保持一行。
.head-actions {
  display: grid;
  grid-template-columns: repeat(5, minmax(max-content, 1fr));
  gap: 6px;
  flex: none;

  fluent-button { white-space: nowrap; }
}
// 按钮区放不下 5 个时降为 3 列（5 个 → 3+2，两行差 1 最均衡）；再窄降为 2 列（2+2+1）。
@media (max-width: 1180px) {
  .head-actions { grid-template-columns: repeat(3, minmax(max-content, 1fr)); }
}
@media (max-width: 860px) {
  .head-actions { grid-template-columns: repeat(2, minmax(max-content, 1fr)); }
}
@media (max-width: 600px) {
  .head-actions { grid-template-columns: minmax(max-content, 1fr); }
}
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
// 每个根节点 = 一次发起的下载（集合 / 多 P 视频 / 单视频）。
.queue-root + .queue-root { border-top: 1px solid var(--stroke); }

// Fluent 2 折叠动效：DecelerateMid 曲线 + 200ms，高度/透明度/位移同步，与设置页手风琴一致。
// grid 行 0fr→1fr 得到真实高度过渡，内层 overflow 裁掉溢出内容。
.collapse-panel {
  display: grid;
  grid-template-rows: 1fr;
  transform-origin: top;
}
.collapse-inner { min-height: 0; overflow: hidden; }
.collapse-enter-active,
.collapse-leave-active {
  transition: grid-template-rows 200ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1)),
    opacity 160ms ease,
    transform 200ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1));
}
.collapse-enter-from,
.collapse-leave-to { grid-template-rows: 0fr; opacity: 0; transform: translateY(-4px); }
.collapse-enter-to,
.collapse-leave-from { grid-template-rows: 1fr; opacity: 1; transform: translateY(0); }

@media (prefers-reduced-motion: reduce) {
  .collapse-enter-active, .collapse-leave-active { transition: none; }
}

@media (max-width: 720px) {
  .queue-page { height: auto; min-height: 0; }
  .queue-page > .page-head { flex-direction: column; }
  .queue-page-card { overflow: visible; padding: 8px; }
  .queue-scroll { overflow: visible; }
  .list-toolbar { flex-wrap: wrap; }
}
</style>
