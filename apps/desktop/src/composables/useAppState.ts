/**
 * 应用共享状态（模块级单例）。
 *
 * 所有页面/组件通过 useAppState() 获取同一份状态与方法，避免层层透传 props。
 * 生命周期相关的事件监听由 App.vue 调用 init() / dispose() 驱动。
 */
import { computed, ref } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import {
  CODEC_OPTIONS,
  HISTORY_KEY,
  MAX_HISTORY,
  QUALITY_LABEL_MAP,
  QUALITY_OPTIONS,
} from '../constants';
import type {
  CliEvent,
  Codec,
  DownloadKind,
  HistoryEntry,
  InspectResult,
  InspectVideo,
  NavKey,
  PageInspection,
  Task,
} from '../types';

// ---------------------------------------------------------------------------
// 常量再导出：组件直接从这里取，减少 import 数量
// ---------------------------------------------------------------------------
export { CODEC_OPTIONS, QUALITY_OPTIONS };

const win = getCurrentWindow();

// ---------------------------------------------------------------------------
// 响应式状态
// ---------------------------------------------------------------------------
const nav = ref<NavKey>('download');
const dark = ref(false);
const maximized = ref(false);
const target = ref('');
const kind = ref<DownloadKind>('video');
const quality = ref('auto');
const codecPriority = ref<Codec[]>(['avc']);
const concurrency = ref(2);
const cacheMB = ref(256);
const force = ref(false);
const allPages = ref(false);
// 占位默认值与 core 的 DEFAULT_CONFIG 保持一致；真实值在 onMounted 时由 read_config 覆盖。
const downloadDir = ref('./download');
const running = ref(false);
const logs = ref<Array<{ level: string; text: string }>>([]);
const toast = ref('');
const activeRunId = ref('');
const configRaw = ref<Record<string, unknown>>({});

// 解析式下载两形态
const inspecting = ref(false);
const inspectResult = ref<InspectResult | null>(null);
const selectedPages = ref<Set<number>>(new Set());
const pageQuality = ref<Record<number, string>>({});
const pageCodec = ref<Record<number, Codec | ''>>({});
const batchQuality = ref('auto');
const codecOrder = ref<Codec[]>(['avc', 'hevc', 'av1']);
const dragCodec = ref<Codec | null>(null);
const history = ref<HistoryEntry[]>([]);

// ---------------------------------------------------------------------------
// 演示任务（仅用于队列视觉占位，首次启动后会被真实任务替换）
// ---------------------------------------------------------------------------
function seedTasks(): Task[] {
  return [
    {
      id: 'demo-1',
      title: 'H.264、H.265、AV1 到底差在哪？视频压缩从原理到现状讲透',
      bvid: 'BV19pW26jEbP',
      quality: '1080P+ · 60fps',
      codec: 'AV1',
      status: 'running',
      progress: 68,
      detail: '视频流 68% · 14.2 MB/s',
      demo: true,
    },
    {
      id: 'demo-2',
      title: '4K 霓虹城市夜景延时摄影',
      bvid: 'BV1SG4y1o7zp',
      quality: '4K · 60fps',
      codec: 'AV1',
      status: 'queued',
      progress: 0,
      detail: '等待中',
      demo: true,
    },
    {
      id: 'demo-3',
      title: 'B 站下载器画质与编码对比说明',
      bvid: 'BV1AoHhzwEjA',
      quality: '720P',
      codec: 'AVC',
      status: 'done',
      progress: 100,
      detail: '已完成 · 226 MB',
      demo: true,
    },
  ];
}
const tasks = ref<Task[]>(seedTasks());

// ---------------------------------------------------------------------------
// 计算属性
// ---------------------------------------------------------------------------
const isVideo = computed(() => inspectResult.value?.kind === 'video');
const videoInfo = computed(() =>
  inspectResult.value?.kind === 'video' ? (inspectResult.value as InspectVideo) : null,
);
const listInfo = computed(() =>
  inspectResult.value?.kind === 'list' ? inspectResult.value : null,
);
const activeCount = computed(
  () => tasks.value.filter((t) => t.status === 'running' || t.status === 'queued').length,
);
const doneCount = computed(() => tasks.value.filter((t) => t.status === 'done').length);
const overall = computed(() => {
  if (!tasks.value.length) return 0;
  return Math.round(tasks.value.reduce((n, t) => n + t.progress, 0) / tasks.value.length);
});
const codecLabel = computed(() => codecPriority.value.map((c) => c.toUpperCase()).join(' → '));
const codecOrderLabel = computed(() => codecOrder.value.map((c) => c.toUpperCase()).join(' → '));

// ---------------------------------------------------------------------------
// 工具函数
// ---------------------------------------------------------------------------
let unlistens: UnlistenFn[] = [];
let toastTimer: number | undefined;

function notify(text: string) {
  toast.value = text;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toast.value = ''), 2800);
}

function addLog(level: string, text: string) {
  logs.value.push({ level, text });
  if (logs.value.length > 80) logs.value.splice(0, logs.value.length - 80);
}

function qualityLabelFor(token: string): string {
  return QUALITY_LABEL_MAP[token] || token.toUpperCase();
}

function qualityOptionsFor(p: PageInspection): string[] {
  return ['auto', ...p.qualities.filter((q) => q !== 'auto')];
}

function fmtDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// ---------------------------------------------------------------------------
// 历史记录
// ---------------------------------------------------------------------------
function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) history.value = JSON.parse(raw);
  } catch {
    /* 忽略损坏的历史 */
  }
}

function saveHistory() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value));
  } catch {
    /* 忽略 */
  }
}

function pushHistory(e: HistoryEntry) {
  history.value = [e, ...history.value.filter((h) => h.bvid !== e.bvid)].slice(0, MAX_HISTORY);
  saveHistory();
}

function useHistory(h: HistoryEntry) {
  target.value = h.input;
  void doInspect();
}

// ---------------------------------------------------------------------------
// 分 P 选择
// ---------------------------------------------------------------------------
/** 多选框：一个都不选 = 全选。 */
function togglePage(page: number) {
  const s = new Set(selectedPages.value);
  if (s.has(page)) s.delete(page);
  else s.add(page);
  selectedPages.value = s;
}

function effectiveSelected(): number[] {
  const pages = videoInfo.value?.pages || [];
  if (!selectedPages.value.size) return pages.map((p) => p.page);
  return pages.filter((p) => selectedPages.value.has(p.page)).map((p) => p.page);
}

// ---------------------------------------------------------------------------
// 编码优先级
// ---------------------------------------------------------------------------
function toggleCodec(c: Codec) {
  const list = codecPriority.value;
  if (list.includes(c)) {
    if (list.length === 1) return notify('至少保留一种编码');
    codecPriority.value = list.filter((x) => x !== c);
  } else {
    codecPriority.value = [...list, c];
  }
}

/** 批量栏编码优先级：单个块水平拖动重排，越靠前优先级越高。 */
function onCodecDragStart(c: Codec) {
  dragCodec.value = c;
}
function onCodecDragOver(e: DragEvent) {
  e.preventDefault();
}
function onCodecDrop(targetCodec: Codec) {
  const from = dragCodec.value;
  dragCodec.value = null;
  if (!from || from === targetCodec) return;
  const list = [...codecOrder.value];
  const fi = list.indexOf(from);
  const ti = list.indexOf(targetCodec);
  if (fi < 0 || ti < 0) return;
  list.splice(fi, 1);
  list.splice(ti, 0, from);
  codecOrder.value = list;
}

// ---------------------------------------------------------------------------
// 解析流程
// ---------------------------------------------------------------------------
/** 切换下载方式：只有「视频(BV号)」走解析式两形态；UP主/合集重置解析态。 */
function switchKind(next: DownloadKind) {
  if (next === kind.value) return;
  kind.value = next;
  resetInspect();
  inspecting.value = false;
}

function resetInspect() {
  inspectResult.value = null;
  selectedPages.value = new Set();
  pageQuality.value = {};
  pageCodec.value = {};
}

/** 重新解析当前视频：以当前 BV 号重新调用解析流程。 */
function reparseCurrent() {
  if (!videoInfo.value) return;
  target.value = videoInfo.value.bvid;
  void doInspect();
}

/** 解析输入：调用 Tauri 桥（底层是 CLI info --json）。 */
async function doInspect() {
  if (kind.value !== 'video') return; // 仅「视频(BV号)」走解析式下载
  const value = target.value.trim();
  if (!value) return notify('请先输入视频链接或 BV 号');
  if (inspecting.value) return;
  inspecting.value = true;
  inspectResult.value = null;
  selectedPages.value = new Set();
  pageQuality.value = {};
  pageCodec.value = {};
  try {
    const result = await invoke<InspectResult>('inspect_video', { target: value });
    inspectResult.value = result;
    if (result.kind === 'video') {
      for (const p of result.pages) {
        pageQuality.value[p.page] = 'auto';
        pageCodec.value[p.page] = '';
      }
      pushHistory({ input: value, title: result.title, bvid: result.bvid, owner: result.owner, at: Date.now() });
    }
    addLog('success', `解析完成：${result.kind === 'video' ? result.title : result.name}`);
  } catch (e) {
    notify('解析失败');
    addLog('error', `解析失败：${e}`);
  } finally {
    inspecting.value = false;
  }
}

// ---------------------------------------------------------------------------
// 下载启动 / 进度
// ---------------------------------------------------------------------------
/** 用给定参数启动一次 CLI 下载。 */
function launchDownload(args: string[], title: string, bvid: string, qualityLabel: string, codecLabelText: string) {
  const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const task: Task = {
    id, title, bvid, quality: qualityLabel, codec: codecLabelText,
    status: 'running', progress: 0, detail: '正在解析…',
  };
  tasks.value = [task, ...tasks.value.filter((t) => !t.demo)];
  running.value = true;
  activeRunId.value = id;
  logs.value = [];
  addLog('info', `开始下载：${title}`);
  return invoke('run_cli', { args, runId: id }).catch((e) => {
    running.value = false;
    addLog('error', String(e));
    task.status = 'failed';
    task.detail = String(e);
    notify('启动下载失败');
  });
}

/** 批量下载：批量栏清晰度/编码 + 勾选的分 P（不勾=全部）。 */
function startBatchDownload() {
  if (running.value) return notify('已有任务正在下载');
  const info = videoInfo.value;
  if (!info) return notify('请先解析视频');
  const pages = effectiveSelected();
  if (!pages.length) return notify('没有可下载的分 P');

  const args: string[] = ['video', info.bvid, '-p', pages.join(',')];
  if (batchQuality.value !== 'auto') args.push('-q', batchQuality.value);
  if (codecOrder.value.length) args.push('-dc', ...codecOrder.value);
  args.push('--concurrency', String(concurrency.value));
  if (force.value) args.push('-f');
  const qlabel = batchQuality.value === 'auto' ? '自动最高' : batchQuality.value.toUpperCase();
  launchDownload(args, info.title, info.bvid, qlabel, codecOrderLabel.value);
}

/** 单个分 P 下载：用该 P 下拉里选的清晰度/编码覆盖全局值。 */
function startPageDownload(p: PageInspection) {
  if (running.value) return notify('已有任务正在下载');
  const info = videoInfo.value;
  if (!info) return;
  const q = pageQuality.value[p.page] && pageQuality.value[p.page] !== 'auto' ? pageQuality.value[p.page] : '';
  const single = pageCodec.value[p.page];
  const codecs: Codec[] = single ? [single] : [...codecOrder.value];
  const args: string[] = ['video', info.bvid, '-p', String(p.page)];
  if (q) args.push('-q', q);
  if (codecs.length) args.push('-dc', ...codecs);
  args.push('--concurrency', String(concurrency.value));
  if (force.value) args.push('-f');
  const qlabel = q ? qualityLabelFor(q) : '自动最高';
  launchDownload(args, `${info.title} · P${p.page}`, info.bvid, qlabel, codecs.map((c) => c.toUpperCase()).join(' → '));
}

/** UP 主 / 合集：沿用原来的直接下载。 */
async function startDownload() {
  const value = target.value.trim();
  if (!value) return notify('请先输入视频链接或 BV 号');
  if (running.value) return notify('已有任务正在下载');

  const id = `task-${Date.now()}`;
  const bvid = value.match(/BV[0-9A-Za-z]{10}/)?.[0] || value.slice(0, 22);
  const task: Task = {
    id,
    title: value.length > 42 ? `${value.slice(0, 42)}…` : value,
    bvid,
    quality: quality.value === 'auto' ? '自动最高' : quality.value.toUpperCase(),
    codec: codecLabel.value,
    status: 'running',
    progress: 0,
    detail: '正在解析…',
  };
  tasks.value = [task, ...tasks.value.filter((t) => !t.demo)];
  running.value = true;
  activeRunId.value = id;
  logs.value = [];
  addLog('info', `开始 ${kind.value} 任务：${value}`);

  const args: string[] = [kind.value, value];
  if (quality.value !== 'auto') args.push('-q', quality.value);
  if (codecPriority.value.length && !(codecPriority.value.length === 1 && codecPriority.value[0] === 'avc')) {
    args.push('-dc', ...codecPriority.value);
  }
  args.push('--concurrency', String(concurrency.value));
  if (force.value) args.push('-f');
  if (allPages.value) args.push('--all-pages');

  try {
    await invoke('run_cli', { args, runId: id });
  } catch (e) {
    running.value = false;
    addLog('error', String(e));
    task.status = 'failed';
    task.detail = String(e);
    notify('启动下载失败');
  }
}

async function stopDownload() {
  try {
    await invoke('cancel_cli');
    running.value = false;
    notify('已发送停止指令');
    addLog('warn', '用户取消下载，临时文件已清理');
  } catch (e) {
    addLog('error', String(e));
  }
}

function markTask(message: string) {
  const active = tasks.value.find((t) => t.status === 'running') || tasks.value.find((t) => t.status === 'queued');
  if (!active) return;
  if (message.includes('清晰度')) {
    const m = message.match(/(\d{3,4}x\d{3,4})/);
    if (m) active.detail = `已选流 ${m[1]}`;
  } else if (message.includes('完成：成功')) {
    active.status = 'done';
    active.progress = 100;
    active.detail = '已完成';
  }
}

function handleCliLine(line: string) {
  let ev: CliEvent;
  try {
    ev = JSON.parse(line);
  } catch {
    addLog('info', line);
    return;
  }
  if (ev.type === 'log') {
    const text = ev.message || '';
    addLog(ev.level || 'info', text);
    markTask(text);
  } else if (ev.type === 'progress') {
    const task = tasks.value.find((t) => t.status === 'running');
    if (task && ev.total) {
      task.progress = Math.round(((ev.current || 0) / ev.total) * 100);
      task.detail = ev.label ? `正在处理 ${ev.current}/${ev.total}` : `${task.progress}%`;
    }
  } else if (ev.type === 'error') {
    addLog('error', ev.message || '未知错误');
    running.value = false;
    const task = tasks.value.find((t) => t.status === 'running');
    if (task) {
      task.status = 'failed';
      task.detail = ev.message || '下载失败';
    }
  } else if (ev.type === 'done') {
    running.value = false;
    activeRunId.value = '';
    for (const t of tasks.value) {
      if (t.status === 'running' || t.status === 'queued') {
        t.status = 'done';
        t.progress = 100;
        t.detail = '已完成';
      }
    }
    addLog('success', '任务已完成');
  }
}

// ---------------------------------------------------------------------------
// 配置 / 外观 / 窗口
// ---------------------------------------------------------------------------
async function loadConfig() {
  try {
    const cfg = await invoke<Record<string, any>>('read_config');
    configRaw.value = cfg;
    if (typeof cfg.concurrency === 'number') concurrency.value = cfg.concurrency;
    if (typeof cfg.downloadCacheMB === 'number') cacheMB.value = cfg.downloadCacheMB;
    if (typeof cfg.downloadDir === 'string') downloadDir.value = cfg.downloadDir;
    if (Array.isArray(cfg.codec)) codecPriority.value = cfg.codec as Codec[];
    else if (typeof cfg.codec === 'string' && cfg.codec) codecPriority.value = [cfg.codec as Codec];
    if (typeof cfg.quality === 'number' && cfg.quality === 0) quality.value = 'auto';
  } catch (e) {
    addLog('warn', `读取配置失败：${e}`);
  }
}

async function saveSettings() {
  const next = {
    ...configRaw.value,
    concurrency: concurrency.value,
    downloadCacheMB: cacheMB.value,
    downloadDir: downloadDir.value,
    codec: codecPriority.value,
  };
  try {
    await invoke('save_config', { value: next });
    configRaw.value = next;
    notify('设置已保存');
    addLog('success', '设置已写入 data/config.json');
  } catch (e) {
    notify('保存失败');
    addLog('error', String(e));
  }
}

async function toggleTheme() {
  dark.value = !dark.value;
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light';
  try {
    await win.setTheme(dark.value ? 'dark' : 'light');
  } catch {
    // 非 Tauri 环境下忽略
  }
}

async function windowAction(action: 'min' | 'max' | 'close') {
  try {
    if (action === 'min') await win.minimize();
    if (action === 'max') await win.toggleMaximize();
    if (action === 'close') await win.close();
  } catch {
    // 浏览器预览模式下忽略
  }
}

function clearQueue() {
  tasks.value = tasks.value.filter((t) => t.status === 'running');
  notify('已清空历史任务');
}

// ---------------------------------------------------------------------------
// 生命周期：由 App.vue 调用
// ---------------------------------------------------------------------------
async function init() {
  loadHistory();
  await loadConfig();
  const lineUnlisten = await listen<{ run_id: string; line: string }>('cli-line', (e) => {
    if (e.payload.run_id !== activeRunId.value) return;
    handleCliLine(e.payload.line);
  });
  const doneUnlisten = await listen<{ run_id: string; code: number }>('cli-done', (e) => {
    if (e.payload.run_id !== activeRunId.value) return;
    running.value = false;
    activeRunId.value = '';
  });
  unlistens = [lineUnlisten, doneUnlisten];
  try {
    maximized.value = await win.isMaximized();
  } catch {
    maximized.value = false;
  }
}

function dispose() {
  unlistens.forEach((fn) => fn && fn());
  if (toastTimer) window.clearTimeout(toastTimer);
}

// ---------------------------------------------------------------------------
// 单例导出
// ---------------------------------------------------------------------------
const state = {
  // 状态
  nav, dark, maximized, target, kind, quality, codecPriority, concurrency, cacheMB,
  force, allPages, downloadDir, running, logs, toast, activeRunId, configRaw,
  inspecting, inspectResult, selectedPages, pageQuality, pageCodec, batchQuality,
  codecOrder, dragCodec, history, tasks,
  // 计算属性
  isVideo, videoInfo, listInfo, activeCount, doneCount, overall, codecLabel, codecOrderLabel,
  // 方法
  notify, addLog, qualityLabelFor, qualityOptionsFor, fmtDuration, formatTime,
  loadHistory, saveHistory, pushHistory, useHistory, togglePage, effectiveSelected,
  toggleCodec, onCodecDragStart, onCodecDragOver, onCodecDrop,
  switchKind, resetInspect, reparseCurrent, doInspect,
  launchDownload, startBatchDownload, startPageDownload, startDownload, stopDownload,
  markTask, handleCliLine, loadConfig, saveSettings, toggleTheme, windowAction, clearQueue,
  init, dispose,
};

export function useAppState() {
  return state;
}
