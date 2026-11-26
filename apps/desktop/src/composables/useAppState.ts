/**
 * 应用共享状态（模块级单例）。
 *
 * 所有页面/组件通过 useAppState() 获取同一份状态与方法，避免层层透传 props。
 * 生命周期相关的事件监听由 App.vue 调用 init() / dispose() 驱动。
 */
import { computed, ref, watch } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { applyFluentTheme } from '../fluent';
import {
  CODEC_OPTIONS,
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
  LoginProfile,
  NavKey,
  PageInspection,
  QrLoginView,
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

// 登录与二维码弹窗
const user = ref<LoginProfile>({ isLogin: false });
const loginDialogOpen = ref(false);
const qr = ref<QrLoginView>({ image: '', url: '', message: '', status: 'idle' });

// 解析式下载两形态
const inspecting = ref(false);
const inspectResult = ref<InspectResult | null>(null);
const selectedPages = ref<Set<number>>(new Set());
const pageQuality = ref<Record<number, string>>({});
const pageCodec = ref<Record<number, Codec | ''>>({});
// 列表型（UP 主/合集）：index → 选中的分 P 集合。默认全选，空集合表示“未选分 P”。
const listSelected = ref<Set<number>>(new Set());
const itemPages = ref<Record<number, Set<number>>>({});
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

// 队列变更持久化到 Tauri SQLite；演示任务不入库。
let queueLoaded = false;
watch(
  tasks,
  (list) => {
    if (!queueLoaded) return;
    for (const task of list) {
      if (!task.demo) void invoke('upsert_download_queue', { task });
    }
  },
  { deep: true },
);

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
/** 解析历史由 Tauri 用 SQLite 保存，与下载队列分表。 */
async function loadHistory() {
  try {
    history.value = await invoke<HistoryEntry[]>('list_inspect_history', { limit: MAX_HISTORY });
  } catch (e) {
    addLog('warn', `读取历史记录失败：${e}`);
  }
}

async function pushHistory(e: HistoryEntry) {
  history.value = [e, ...history.value.filter((h) => h.bvid !== e.bvid)].slice(0, MAX_HISTORY);
  try {
    await invoke('push_inspect_history', { entry: e });
  } catch (err) {
    addLog('warn', `保存历史记录失败：${err}`);
  }
}

function useHistory(h: HistoryEntry) {
  // 历史条目按类型回填到对应选项卡；三类历史始终一起显示。
  const next: DownloadKind = h.kind === 'user' ? 'user' : h.kind === 'season' ? 'season' : 'video';
  if (next !== kind.value) kind.value = next;
  target.value = h.input;

  // 先用缓存同步恢复界面，避免等待网络时出现空白的割裂感。
  let restored = false;
  if (h.result) {
    try {
      applyInspectResult(JSON.parse(h.result) as InspectResult);
      restored = true;
      addLog('info', '已从本地缓存恢复，正在后台更新…');
    } catch {
      /* 缓存损坏则忽略，回退到正常解析 */
    }
  }

  // 无论是否命中缓存都走一次网络解析刷新数据；命中缓存时静默进行，数据到了再覆盖界面。
  void doInspect({ silent: restored });
}

// ---------------------------------------------------------------------------
// 登录：Tauri 复用 CLI 的 core 扫码流程
// ---------------------------------------------------------------------------
let qrPoller: number | undefined;
let qrKey = '';
let qrDeadline = 0;
let polling = false;

async function refreshLoginState() {
  try {
    user.value = await invoke<LoginProfile>('auth_status');
  } catch (e) {
    user.value = { isLogin: false };
    addLog('warn', `读取登录态失败：${e}`);
  }
}

async function openUserSpace() {
  if (!user.value.isLogin || !user.value.mid) return openLoginDialog();
  try {
    await invoke('open_user_space', { mid: user.value.mid });
  } catch (e) {
    notify(`打开主页失败：${e}`);
  }
}

function stopQrPolling() {
  if (qrPoller) window.clearInterval(qrPoller);
  qrPoller = undefined;
  polling = false;
}

async function startQrLogin() {
  stopQrPolling();
  loginDialogOpen.value = true;
  qr.value = { image: '', url: '', message: '正在生成二维码…', status: 'loading' };
  try {
    const ticket = await invoke<{ key: string; url: string; qrDataUrl: string }>('auth_qr_start');
    qrKey = ticket.key;
    qr.value = {
      image: ticket.qrDataUrl,
      url: ticket.url,
      message: '请用 B 站 App 扫码，并在手机上确认',
      status: 'pending',
    };
    qrDeadline = Date.now() + 180_000;
    qrPoller = window.setInterval(() => void pollQrOnce(), 2000);
  } catch (e) {
    qr.value = { ...qr.value, message: `二维码获取失败：${e}`, status: 'failed' };
  }
}

function openLoginDialog() {
  void startQrLogin();
}

function closeLoginDialog() {
  loginDialogOpen.value = false;
  stopQrPolling();
}

function refreshQr() {
  void startQrLogin();
}

async function pollQrOnce() {
  if (polling || !qrKey) return;
  if (Date.now() > qrDeadline) {
    stopQrPolling();
    qr.value = { ...qr.value, message: '二维码已过期，请刷新', status: 'expired' };
    return;
  }
  polling = true;
  try {
    const result = await invoke<{ status: string }>('auth_qr_poll', { key: qrKey });
    if (result.status === 'success') {
      stopQrPolling();
      await refreshLoginState();
      loginDialogOpen.value = false;
      notify('登录成功');
      addLog('success', 'B 站扫码登录成功');
    } else if (result.status === 'scanned') {
      qr.value = { ...qr.value, message: '已扫描，请在手机上确认…', status: 'scanned' };
    } else if (result.status === 'expired') {
      stopQrPolling();
      qr.value = { ...qr.value, message: '二维码已失效，请刷新', status: 'expired' };
    } else if (result.status === 'failed') {
      stopQrPolling();
      qr.value = { ...qr.value, message: '扫码成功但未获取到 Cookie，请刷新重试', status: 'failed' };
    }
  } catch {
    // 单次轮询失败（网络抖动）不影响后续轮询
  } finally {
    polling = false;
  }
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
// 列表项（UP 主/合集）选择与分 P 联动
// ---------------------------------------------------------------------------
/** 切换列表项勾选。 */
function toggleListItem(index: number) {
  const s = new Set(listSelected.value);
  if (s.has(index)) s.delete(index);
  else s.add(index);
  listSelected.value = s;
}

/** 某列表项的「选择全部」是否处于勾选态（所有分 P 都选中）。 */
function isItemAllPages(index: number): boolean {
  const item = listInfo.value?.items.find((it) => it.index === index);
  const sel = itemPages.value[index];
  if (!item || !item.pages.length || !sel) return false;
  return item.pages.every((p) => sel.has(p.page));
}

/**
 * 切换某列表项的「选择全部」：
 * - 勾选 → 选中全部分 P，且自动勾选该项左侧多选框；
 * - 取消 → 清空该项分 P，且联动取消该项左侧多选框。
 */
function toggleItemAllPages(index: number) {
  const item = listInfo.value?.items.find((it) => it.index === index);
  if (!item) return;
  const all = isItemAllPages(index);
  const next = new Set(all ? [] : item.pages.map((p) => p.page));
  const pages = { ...itemPages.value, [index]: next };
  itemPages.value = pages;
  const sel = new Set(listSelected.value);
  if (all) sel.delete(index);
  else sel.add(index);
  listSelected.value = sel;
}

/** 切换某列表项内的单个分 P；分 P 全清空时联动取消该项勾选。 */
function toggleItemPage(index: number, page: number) {
  const cur = itemPages.value[index] || new Set<number>();
  const next = new Set(cur);
  if (next.has(page)) next.delete(page);
  else next.add(page);
  itemPages.value = { ...itemPages.value, [index]: next };
  const sel = new Set(listSelected.value);
  if (next.size === 0) sel.delete(index);
  else sel.add(index);
  listSelected.value = sel;
}

/**
 * 构造 CLI 的 -p 选择串：对勾选项，全选分 P 用 `index`，部分选分 P 用 `index(1,3)`。
 * 未勾选的项不出现在串里。返回空串表示不传 -p（=全部）。
 */
function listSelectionSpec(): string {
  const info = listInfo.value;
  if (!info) return '';
  const selected = info.items.filter((it) => listSelected.value.has(it.index));
  // 全部勾选且每项全选 → 不传 -p
  const all = selected.length === info.items.length && selected.every((it) => isItemAllPages(it.index));
  if (all) return '';
  return selected
    .map((it) => {
      const sel = itemPages.value[it.index] || new Set<number>();
      if (sel.size === 0) return null;
      if (isItemAllPages(it.index)) return String(it.index);
      return `${it.index}(${[...sel].sort((a, b) => a - b).join(',')})`;
    })
    .filter(Boolean)
    .join(',');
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
function onCodecDragStart(c: Codec, e?: DragEvent) {
  dragCodec.value = c;
  // WebView2 要求 dragstart 里设置 dataTransfer，否则拖拽不会启动
  if (e?.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', c);
  }
}
function onCodecDragOver(e: DragEvent) {
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
}
function onCodecDrop(targetCodec: Codec, e?: DragEvent) {
  e?.preventDefault();
  const from = dragCodec.value || (e?.dataTransfer?.getData('text/plain') as Codec | undefined) || null;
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
function endCodecDrag() {
  dragCodec.value = null;
}

// ---------------------------------------------------------------------------
// 解析流程
// ---------------------------------------------------------------------------
/** 切换下载方式：三类都走解析式两形态，切换时重置解析态。 */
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
  listSelected.value = new Set();
  itemPages.value = {};
}

/** 重新解析当前内容：视频用 BV 号，列表用当前输入。 */
function reparseCurrent() {
  if (!inspectResult.value) return;
  if (videoInfo.value) target.value = videoInfo.value.bvid;
  void doInspect();
}

/** 历史标识：视频=BV 号，UP 主=uid:mid，合集=season:index。 */
function historyKey(k: DownloadKind, value: string): string {
  if (k === 'video') return value.match(/BV[0-9A-Za-z]{10}/)?.[0] || value;
  return `${k}:${value}`;
}

/** 把一份解析结果写入界面与各选择态，供首次解析和历史缓存恢复共用。 */
function applyInspectResult(result: InspectResult) {
  inspectResult.value = result;
  selectedPages.value = new Set();
  pageQuality.value = {};
  pageCodec.value = {};
  listSelected.value = new Set();
  itemPages.value = {};
  if (result.kind === 'video') {
    for (const p of result.pages) {
      pageQuality.value[p.page] = 'auto';
      pageCodec.value[p.page] = '';
    }
  } else {
    // 列表：默认全选所有项，每项默认全选所有分 P。
    listSelected.value = new Set(result.items.map((it) => it.index));
    const pages: Record<number, Set<number>> = {};
    for (const it of result.items) {
      pages[it.index] = new Set(it.pages.map((p) => p.page));
    }
    itemPages.value = pages;
  }
}

/** 解析输入：调用 Tauri 桥（底层是 CLI info --json），三类都走解析式流程。
 *  silent=true 用于历史缓存恢复后的后台刷新：不清空当前界面，数据到了直接覆盖。
 */
let inspectSeq = 0;
async function doInspect(options?: { silent?: boolean }) {
  const value = target.value.trim();
  if (!value) return notify(`请先输入${kind.value === 'video' ? '视频链接或 BV 号' : kind.value === 'user' ? 'UP 主链接或 UID' : '合集链接'}`);
  if (inspecting.value && !options?.silent) return;
  const silent = !!options?.silent;
  const seq = ++inspectSeq;
  inspecting.value = true;
  if (!silent) {
    inspectResult.value = null;
    selectedPages.value = new Set();
    pageQuality.value = {};
    pageCodec.value = {};
    listSelected.value = new Set();
    itemPages.value = {};
  }
  try {
    const result = await invoke<InspectResult>('inspect_video', { target: value });
    // 已有更新的解析请求发起时，丢弃旧结果，避免覆盖新界面。
    if (seq !== inspectSeq) return;
    applyInspectResult(result);
    if (result.kind === 'video') {
      pushHistory({
        input: value, title: result.title, bvid: result.bvid,
        owner: result.owner, at: Date.now(), kind: 'video', result: JSON.stringify(result),
      });
    } else {
      const k = result.source === 'user' ? 'user' : 'season';
      pushHistory({
        input: value, title: result.name, bvid: historyKey(k, value),
        owner: '', at: Date.now(), kind: k, result: JSON.stringify(result),
      });
    }
    addLog('success', `解析完成：${result.kind === 'video' ? result.title : result.name}`);
  } catch (e) {
    if (seq !== inspectSeq) return;
    if (silent) {
      // 后台刷新失败：保留已恢复的缓存界面，仅记日志，不弹错误打断用户。
      addLog('warn', `后台刷新失败，继续使用缓存数据：${e}`);
    } else {
      notify('解析失败');
      addLog('error', `解析失败：${e}`);
    }
  } finally {
    if (seq === inspectSeq) inspecting.value = false;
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

/** 列表项（UP 主/合集）批量下载：勾选的项 + 每项的选中分 P → CLI -p 语法。 */
function startListBatchDownload() {
  if (running.value) return notify('已有任务正在下载');
  const info = listInfo.value;
  if (!info) return notify('请先解析');
  const chosen = listSelectionSpec();
  if (!chosen && listSelected.value.size === 0) return notify('请先勾选要下载的项');
  if (chosen.startsWith(',')) return notify('请至少选择一个分 P');

  const args: string[] = [info.source, target.value.trim()];
  if (chosen) args.push('-p', chosen);
  if (batchQuality.value !== 'auto') args.push('-q', batchQuality.value);
  if (codecOrder.value.length) args.push('-dc', ...codecOrder.value);
  args.push('--concurrency', String(concurrency.value));
  if (force.value) args.push('-f');
  if (allPages.value) args.push('--all-pages');

  const qlabel = batchQuality.value === 'auto' ? '自动最高' : batchQuality.value.toUpperCase();
  launchDownload(args, info.name, historyKey(info.source as DownloadKind, target.value.trim()), qlabel, codecOrderLabel.value);
}

/** 下载单个列表项：按该项选中的分 P，走单 BV 命令（序号即分 P 号）。 */
function startItemDownload(index: number) {
  if (running.value) return notify('已有任务正在下载');
  const info = listInfo.value;
  const item = info?.items.find((it) => it.index === index);
  if (!info || !item) return;
  const sel = [...(itemPages.value[index] || new Set<number>())].sort((a, b) => a - b);
  if (!sel.length) return notify('该项未选择分 P');

  const args: string[] = ['video', item.bvid, '-p', sel.join(',')];
  if (batchQuality.value !== 'auto') args.push('-q', batchQuality.value);
  if (codecOrder.value.length) args.push('-dc', ...codecOrder.value);
  args.push('--concurrency', String(concurrency.value));
  if (force.value) args.push('-f');
  const qlabel = batchQuality.value === 'auto' ? '自动最高' : batchQuality.value.toUpperCase();
  launchDownload(args, item.title, item.bvid, qlabel, codecOrderLabel.value);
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
  applyFluentTheme(dark.value);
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

/** 下载队列（SQLite）与解析历史分开存放。 */
async function loadQueue() {
  try {
    const saved = await invoke<Task[]>('list_download_queue');
    tasks.value = [...saved, ...seedTasks()];
  } catch (e) {
    addLog('warn', `读取下载队列失败：${e}`);
  }
  queueLoaded = true;
}

async function clearQueue() {
  tasks.value = tasks.value.filter((t) => t.status === 'running');
  const keepIds = tasks.value.filter((t) => !t.demo).map((t) => t.id);
  try {
    await invoke('clear_download_queue', { keep_ids: keepIds });
    notify('已清空队列');
  } catch (e) {
    addLog('warn', `清空队列失败：${e}`);
    notify('清空队列失败');
  }
}

// ---------------------------------------------------------------------------
// 生命周期：由 App.vue 调用
// ---------------------------------------------------------------------------
async function init() {
  applyFluentTheme(dark.value);
  await Promise.all([loadHistory(), loadQueue(), refreshLoginState()]);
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
  stopQrPolling();
  if (toastTimer) window.clearTimeout(toastTimer);
}

// ---------------------------------------------------------------------------
// 单例导出
// ---------------------------------------------------------------------------
const state = {
  // 状态
  nav, dark, maximized, target, kind, quality, codecPriority, concurrency, cacheMB,
  force, allPages, downloadDir, running, logs, toast, activeRunId, configRaw,
  user, loginDialogOpen, qr,
  inspecting, inspectResult, selectedPages, pageQuality, pageCodec, batchQuality,
  listSelected, itemPages, codecOrder, dragCodec, history, tasks,
  // 计算属性
  isVideo, videoInfo, listInfo, activeCount, doneCount, overall, codecLabel, codecOrderLabel,
  // 方法
  notify, addLog, qualityLabelFor, qualityOptionsFor, fmtDuration, formatTime,
  loadHistory, pushHistory, useHistory,
  refreshLoginState, openUserSpace, openLoginDialog, closeLoginDialog, refreshQr,
  togglePage, effectiveSelected,
  toggleListItem, isItemAllPages, toggleItemAllPages, toggleItemPage, listSelectionSpec,
  toggleCodec, onCodecDragStart, onCodecDragOver, onCodecDrop, endCodecDrag,
  switchKind, resetInspect, reparseCurrent, doInspect, historyKey,
  launchDownload, startBatchDownload, startPageDownload, startListBatchDownload, startItemDownload, stopDownload,
  markTask, handleCliLine, loadConfig, saveSettings, toggleTheme, windowAction,
  loadQueue, clearQueue,
  init, dispose,
};

export function useAppState() {
  return state;
}
