/**
 * 任务队列的树形视图模型。
 *
 * 一次发起的下载可能包含多个视频（UP 主 / 合集 / 视频列表）或单个视频的多个分 P。
 * 队列不再把每个分 P 平铺，而是按「集合 → 视频 → 分 P」组织：
 * - 多视频任务：一个集合根节点，下面每个视频一个节点；
 * - 单个多 P 视频：视频本身就是根节点，下面挂分 P；
 * - 单个单 P 视频：保持一行，不额外套一层。
 *
 * 层级最多三层（两次折叠），旧任务（无 items）仍保留占位行。
 */
import { t } from '../i18n';
import type { SourceKind, Task, TaskItem, TaskStatus } from '../types';

export type QueueNodeKind = 'group' | 'video' | 'part' | 'single';

export interface QueueNode {
  /** 稳定 key：进度更新时不会让节点重新挂载、折叠状态也不会丢。 */
  key: string;
  kind: QueueNodeKind;
  task: Task;
  /** 代表项（视频/集合取第一个分 P，分 P 节点取自身）。 */
  item: TaskItem;
  /** 子树内所有实际文件行，用于状态聚合与批量操作。 */
  items: TaskItem[];
  children: QueueNode[];
  title: string;
  /** 分 P 节点没有封面：由行组件用 Pn 占位，不渲染图片。 */
  cover: string;
  owner: string;
  bvid: string;
  /** 仅分 P 节点大于 0。 */
  page: number;
  source: SourceKind;
  collectionName: string;
  collectionKind: '' | 'user' | 'season' | 'series' | 'collection';
  index: number;
  status: TaskStatus;
  /** 子树内所有文件的平均进度（0-100）。 */
  progress: number;
  /** 可打开的代表文件（已完成时取第一个完成项）。 */
  relPath: string;
  file: string;
  /** 仅分 P 节点：分 P 标题。 */
  partTitle: string;
  /** 代表项是否为图片（装扮收藏集的卡面图）：用图片图标与图片查看器语义。 */
  isImage: boolean;
  /** 仅集合/视频节点：视频数与实际文件数。 */
  videoCount: number;
  partCount: number;
}

/** 进度条数值：已完成 100、失败/排队/连接中 0、其余取上报的字节百分比。 */
export function progressOf(item: TaskItem): number {
  if (item.status === 'done') return 100;
  if (item.status === 'queued' || item.status === 'connecting' || item.status === 'failed') return 0;
  return item.progress ?? 0;
}

export function statusLabel(node: Pick<QueueNode, 'status' | 'progress'>): string {
  if (node.status === 'running') return t('下载中 {progress}%', { progress: node.progress });
  if (node.status === 'connecting') return t('连接中');
  if (node.status === 'paused') return t('已暂停');
  if (node.status === 'done') return t('已下载');
  if (node.status === 'failed') return t('失败');
  return t('排队中');
}

export function badgeClass(status: TaskStatus): string {
  if (status === 'done') return 'success';
  if (status === 'failed') return 'warn';
  if (status === 'paused') return 'paused';
  if (status === 'running' || status === 'connecting') return 'running';
  return '';
}

/** 来源标注：集合根节点也要标注（单视频/UP 主由 owner 体现）。 */
export function sourceTag(item: Pick<TaskItem, 'source' | 'collectionName'>): string {
  const name = item.collectionName;
  switch (item.source) {
    case 'series': return name ? t('视频列表 · {name}', { name }) : t('视频列表');
    case 'season': return name ? t('合集 · {name}', { name }) : t('合集');
    case 'collection': return name ? t('装扮收藏集 · {name}', { name }) : t('装扮收藏集');
    // UP 主视频的 owner 就是昵称，视频行不重复标注；集合根节点单独补「UP 主」标签。
    case 'user': return '';
    default: return '';
  }
}

/** 相对路径兜底：旧任务无 relPath 时从 task.files 按文件名匹配。 */
export function relPathOf(item: TaskItem, task: Task): string {
  if (item.relPath) return item.relPath;
  if (!task.dir) return '';
  const hit = task.files.find((f) => f.split(/[\\/]/).pop() === item.file);
  return hit || item.file;
}

/** 视频主标题：优先用 plan 的 videoTitle；旧数据从 title 的主标题部分推断。 */
function videoTitleOf(item: TaskItem, task: Task): string {
  if (item.videoTitle) return item.videoTitle;
  const sep = item.title.indexOf(' · ');
  if (sep > 0) return item.title.slice(0, sep);
  return (task.title || item.title).replace(/ · P\d+$/, '');
}

/** 分 P 标题：优先用 plan 的 part；旧数据从 title 的「 · 」后推断。 */
function partTitleOf(item: TaskItem): string {
  if (item.part) return item.part;
  const sep = item.title.indexOf(' · ');
  return sep > 0 ? item.title.slice(sep + 3) : '';
}

/** 图片文件判定：按扩展名，兼容大小写。收藏集卡面图为 png，动画为 mp4。 */
function isImageFile(file: string): boolean {
  return /\.(png|jpe?g|webp|gif|bmp)$/i.test(file);
}

/** 子树状态：有运行显运行、有连接显连接、全完成显完成、全失败显失败，其余按暂停/排队取。 */
function aggregate(items: TaskItem[]): { status: TaskStatus; progress: number } {
  if (!items.length) return { status: 'queued', progress: 0 };
  const done = items.filter((it) => it.status === 'done').length;
  const running = items.some((it) => it.status === 'running');
  const connecting = items.some((it) => it.status === 'connecting');
  const failed = items.filter((it) => it.status === 'failed').length;
  const paused = items.some((it) => it.status === 'paused');
  let status: TaskStatus = 'queued';
  if (done === items.length) status = 'done';
  else if (running) status = 'running';
  else if (connecting) status = 'connecting';
  else if (failed && failed + done === items.length) status = 'failed';
  else if (paused) status = 'paused';
  const progress = Math.round(items.reduce((n, it) => n + progressOf(it), 0) / items.length);
  return { status, progress };
}

function partNode(task: Task, item: TaskItem): QueueNode {
  const partTitle = partTitleOf(item);
  // 单集分 P 的 part 常与视频主标题相同，此时只显示 Pn，避免重复一整行标题。
  const title = partTitle && partTitle !== videoTitleOf(item, task) ? partTitle : `P${item.page}`;
  return {
    key: `part:${task.id}:${item.bvid}:${item.page}:${item.file}`,
    kind: 'part',
    task,
    item,
    items: [item],
    children: [],
    title,
    cover: '',
    owner: item.owner || '',
    bvid: item.bvid,
    page: item.page,
    source: item.source,
    collectionName: item.collectionName,
    collectionKind: item.collectionKind,
    index: item.index,
    ...aggregate([item]),
    relPath: relPathOf(item, task),
    file: item.file,
    partTitle,
    isImage: isImageFile(item.file),
    videoCount: 0,
    partCount: 1,
  };
}

function videoNode(task: Task, items: TaskItem[]): QueueNode {
  const sorted = [...items].sort((a, b) => a.page - b.page);
  const first = sorted[0];
  const parts = sorted.length > 1 ? sorted.map((it) => partNode(task, it)) : [];
  const open = sorted.find((it) => it.status === 'done') || first;
  return {
    key: `video:${task.id}:${first.bvid}`,
    kind: 'video',
    task,
    item: first,
    items: sorted,
    children: parts,
    title: videoTitleOf(first, task),
    cover: first.pic || '',
    owner: first.owner || '',
    bvid: first.bvid,
    page: 0,
    source: first.source,
    collectionName: first.collectionName,
    collectionKind: first.collectionKind,
    index: first.index,
    ...aggregate(sorted),
    relPath: relPathOf(open, task),
    file: open.file,
    partTitle: '',
    isImage: isImageFile(open.file),
    videoCount: 1,
    partCount: sorted.length,
  };
}

function legacyNode(task: Task): QueueNode {
  const item: TaskItem = {
    bvid: task.bvid, page: 1, title: task.title, videoTitle: task.title, part: '',
    pic: '', file: '', relPath: '', owner: '', source: 'video',
    collectionName: '', collectionKind: '', index: 0, taskId: task.id,
    status: task.status,
  };
  return {
    key: `legacy:${task.id}`,
    kind: 'single',
    task,
    item,
    items: [item],
    children: [],
    title: task.title,
    cover: '',
    owner: '',
    bvid: task.bvid,
    page: 1,
    source: 'video',
    collectionName: '',
    collectionKind: '',
    index: 0,
    ...aggregate([item]),
    relPath: '',
    file: '',
    partTitle: '',
    isImage: false,
    videoCount: 1,
    partCount: 1,
  };
}

/** 把任务列表转换成树；同一任务内按 bvid 归为一个视频，集合按 index 排序。 */
export function buildQueueTree(tasks: Task[]): QueueNode[] {
  const roots: QueueNode[] = [];
  for (const task of tasks) {
    if (!task.items.length) {
      roots.push(legacyNode(task));
      continue;
    }
    const byBvid = new Map<string, TaskItem[]>();
    for (const item of task.items) {
      const key = item.bvid || `file:${item.file}`;
      const list = byBvid.get(key) || [];
      list.push(item);
      byBvid.set(key, list);
    }
    const videos = [...byBvid.values()].map((items) => videoNode(task, items));
    if (videos.every((v) => v.index > 0)) videos.sort((a, b) => a.index - b.index);

    if (videos.length > 1) {
      const all = videos.flatMap((v) => v.items);
      const first = videos[0];
      const open = all.find((it) => it.status === 'done') || all[0];
      roots.push({
        key: `group:${task.id}`,
        kind: 'group',
        task,
        item: first.item,
        items: all,
        children: videos,
        title: task.title || first.collectionName || first.title,
        cover: first.cover,
        owner: first.owner,
        bvid: '',
        page: 0,
        source: first.source,
        collectionName: first.collectionName,
        collectionKind: first.collectionKind,
        index: 0,
        ...aggregate(all),
        relPath: relPathOf(open, task),
        file: open.file,
        partTitle: '',
        isImage: isImageFile(open.file),
        videoCount: videos.length,
        partCount: all.length,
      });
      continue;
    }

    const video = videos[0];
    if (!video.children.length) {
      // 单 P 视频不套可折叠层：整行就是一个视频。
      roots.push({ ...video, kind: 'single', key: `single:${task.id}:${video.bvid}` });
    } else {
      roots.push(video);
    }
  }
  return roots;
}

/** 收集树上全部节点 key，用于清理已删除任务残留的勾选/展开状态。 */
export function allNodeKeys(nodes: QueueNode[]): Set<string> {
  const keys = new Set<string>();
  const walk = (list: QueueNode[]) => {
    for (const node of list) {
      keys.add(node.key);
      walk(node.children);
    }
  };
  walk(nodes);
  return keys;
}

/** 可勾选的视频节点（集合本身不算一个视频），用于「全选 N/M」计数。 */
export function videoNodes(nodes: QueueNode[]): QueueNode[] {
  const out: QueueNode[] = [];
  for (const node of nodes) {
    if (node.kind === 'group') out.push(...node.children);
    else if (node.kind === 'video' || node.kind === 'single') out.push(node);
  }
  return out;
}
