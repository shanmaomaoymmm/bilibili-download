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
import { applyAccentVars, applyFluentTheme, resolveAccent } from '../fluent';
import {
  CODEC_OPTIONS,
  DEFAULT_COLLECTION_DIR_TEMPLATE,
  DEFAULT_MULTI_PAGE_DIR_TEMPLATE,
  DEFAULT_NAMING_TEMPLATE,
  MAX_HISTORY,
  QUALITY_LABEL_MAP,
  QUALITY_OPTIONS,
} from '../constants';
import type {
  AccentMode,
  CliEvent,
  Codec,
  DownloadKind,
  HistoryEntry,
  InspectItem,
  InspectResult,
  InspectVideo,
  LoginProfile,
  NavKey,
  PageInspection,
  QrLoginView,
  SourceKind,
  Task,
  ThemeMode,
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
/** 外观设置默认「跟随系统」；系统偏好与强调色在 init() 时读取并持续监听。 */
const themeMode = ref<ThemeMode>('system');
const accentMode = ref<AccentMode>('system');
const customAccent = ref('#0f6cbd');
const recentAccents = ref<string[]>([]);
const systemDark = ref(false);
const systemAccent = ref('#0f6cbd');
const maximized = ref(false);
const target = ref('');
const kind = ref<DownloadKind>('video');
const quality = ref('auto');
const concurrency = ref(2);
const cacheMB = ref(256);
/** 下载缓存可填上限（MB）：与 core 的 20% 系统内存硬上限一致；浏览器预览用 deviceMemory 兜底。 */
const maxCacheMB = ref(Math.floor(((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8) * 1024 * 0.2));
const force = ref(false);
const allPages = ref(false);
// 占位默认值与 core 的 DEFAULT_CONFIG 保持一致；真实值在 onMounted 时由 read_config 覆盖。
const downloadDir = ref('./download');
// 文件命名模板：与 core 的 Config 字段同名，同存一份 config.json。
const namingTemplate = ref(DEFAULT_NAMING_TEMPLATE);
const multiPageDirTemplate = ref(DEFAULT_MULTI_PAGE_DIR_TEMPLATE);
const collectionDirTemplate = ref(DEFAULT_COLLECTION_DIR_TEMPLATE);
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
/** 界面阶段与解析数据分开保存：重新解析只刷新数据，不把界面退回输入阶段。 */
type InspectStage = 'input' | 'result';
const inspectStage = ref<InspectStage>('input');
const inspectResult = ref<InspectResult | null>(null);
/** 当前已解析目标，与输入框 target 解耦：重新解析复用它，不改写用户输入。 */
const inspectSource = ref('');
/**
 * 当前解析来源的真实类型，优先于选项卡：
 * - 首次解析：null → 用选项卡 kind（video/user/season）
 * - 历史/重新解析：用上次结果里的 source（可能是 series），避免被「合集」选项卡压回 season
 */
const inspectKind = ref<SourceKind | null>(null);
/** 递增序号：新一轮解析/重置会让在途请求失效，避免旧结果覆盖新界面。 */
let inspectSeq = 0;
const selectedPages = ref<Set<number>>(new Set());
const pageQuality = ref<Record<number, string>>({});
const pageCodec = ref<Record<number, Codec | ''>>({});
// 列表型（UP 主/合集）：index → 选中的分 P 集合。默认全选，空集合表示“未选分 P”。
const listSelected = ref<Set<number>>(new Set());
const itemPages = ref<Record<number, Set<number>>>({});
// 列表单项的清晰度 / 编码覆盖：auto / 空字符串表示跟随默认（自动最高 / 批量编码顺序）。
const itemQuality = ref<Record<number, string>>({});
const itemCodec = ref<Record<number, Codec | ''>>({});
const batchQuality = ref('auto');
const codecOrder = ref<Codec[]>(['avc', 'hevc', 'av1']);
const history = ref<HistoryEntry[]>([]);

// ---------------------------------------------------------------------------
// 下载队列：只显示真实任务，启动时从 Tauri SQLite 恢复。
// ---------------------------------------------------------------------------
const tasks = ref<Task[]>([]);

// 队列变更持久化到 Tauri SQLite。
let queueLoaded = false;
watch(
  tasks,
  (list) => {
    if (!queueLoaded) return;
    for (const task of list) {
      // TaskRecord 的 args/files/items 是 JSON 字符串列，写入前序列化。
      void invoke('upsert_download_queue', {
        task: {
          ...task,
          args: JSON.stringify(task.args || []),
          files: JSON.stringify(task.files || []),
          items: JSON.stringify(task.items || []),
        },
      });
    }
  },
  { deep: true },
);

// ---------------------------------------------------------------------------
// 计算属性
// ---------------------------------------------------------------------------
/** 实际明暗：跟随系统时取 prefers-color-scheme，否则用用户选择。 */
const dark = computed(() =>
  themeMode.value === 'system' ? systemDark.value : themeMode.value === 'dark',
);
/** 实际强调色：自动时取系统色（Tauri 读取 Windows 注册表），手动时取色板/自定义色。 */
const effectiveAccent = computed(() =>
  accentMode.value === 'system' ? systemAccent.value : customAccent.value,
);
const accentColors = computed(() => resolveAccent(effectiveAccent.value, dark.value));

/** 是否展示解析结果视图；由阶段显式决定，而不是由数据是否为空推断。 */
const showResult = computed(() => inspectStage.value === 'result' && inspectResult.value !== null);

/** 缓存值必须是 0..maxCacheMB 的有限数字；超限时只提示「数值无效」，不静默钳制也不写盘。 */
const cacheInvalid = computed(
  () => !Number.isFinite(cacheMB.value) || cacheMB.value < 0 || cacheMB.value > maxCacheMB.value,
);

let configLoaded = false;
let suppressAutoSave = true;
let saveTimer: number | undefined;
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

/** 列表项的清晰度选项：合并该项所有分 P 的能力并去重。 */
function qualityOptionsForItem(item: InspectItem): string[] {
  const set = new Set<string>(['auto']);
  for (const p of item.pages) for (const q of p.qualities) if (q !== 'auto') set.add(q);
  return [...set];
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
    const rows = await invoke<HistoryEntry[]>('list_inspect_history', { limit: MAX_HISTORY });
    // 旧版本把列表类历史的 owner 写死为空；从缓存的解析结果兜底恢复，
    // 这样合集 / 视频列表历史项无需重新解析也能显示 UP 主昵称。
    history.value = rows.map((h) => {
      if (h.owner || !h.result) return h;
      try {
        const cached = JSON.parse(h.result) as InspectResult;
        if (cached.owner) return { ...h, owner: cached.owner };
      } catch { /* 缓存损坏则保持原样 */ }
      return h;
    });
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
  // 历史条目按类型回填到对应选项卡；series 归属「合集」页，但解析仍要用 series 接口。
  const next: DownloadKind = h.kind === 'user' || h.kind === 'video' || h.kind === 'series' ? h.kind : 'season';
  if (next !== kind.value) kind.value = next;
  inspectKind.value = h.kind;
  target.value = h.input;
  inspectSource.value = h.input;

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

/** 用系统默认程序打开已下载的视频；dir 为下载根，rel 为相对根路径。 */
async function openVideoFile(dir: string, rel: string) {
  if (!dir || !rel) return notify('文件信息缺失，无法打开');
  try {
    await invoke('open_video_file', { dir, rel });
  } catch (e) {
    notify(`打开视频失败：${e}`);
  }
}

/** 在资源管理器中定位视频所在目录并选中文件。 */
async function showInFolder(dir: string, rel: string) {
  if (!dir || !rel) return notify('文件信息缺失，无法打开目录');
  try {
    await invoke('show_in_folder', { dir, rel });
  } catch (e) {
    notify(`打开目录失败：${e}`);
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
// 解析流程
// ---------------------------------------------------------------------------
/** 切换下载方式：三类都走解析式两形态，切换时重置解析态。 */
function switchKind(next: DownloadKind) {
  if (next === kind.value) return;
  kind.value = next;
  resetInspect();
}

function resetInspect() {
  // 显式回到输入阶段，并作废在途解析，避免旧结果随后把界面又推回结果页。
  inspectSeq++;
  inspecting.value = false;
  inspectStage.value = 'input';
  target.value = '';
  inspectResult.value = null;
  inspectSource.value = '';
  inspectKind.value = null;
  selectedPages.value = new Set();
  pageQuality.value = {};
  pageCodec.value = {};
  listSelected.value = new Set();
  itemPages.value = {};
  itemQuality.value = {};
  itemCodec.value = {};
}

/** 重新解析当前内容：复用已解析目标，不改写输入框，也不切换界面阶段。 */
function reparseCurrent() {
  if (!inspectResult.value || !inspectSource.value) return;
  void doInspect({ source: inspectSource.value });
}

/** 历史标识：视频=BV 号，UP 主=uid:mid，合集=season:index。 */
function historyKey(k: DownloadKind, value: string): string {
  if (k === 'video') return value.match(/BV[0-9A-Za-z]{10}/)?.[0] || value;
  return `${k}:${value}`;
}

/** 把一份解析结果写入界面与各选择态，供首次解析和历史缓存恢复共用。 */
function applyInspectResult(result: InspectResult) {
  inspectStage.value = 'result';
  inspectResult.value = result;
  inspectKind.value = result.kind === 'video' ? 'video' : result.source;
  selectedPages.value = new Set();
  pageQuality.value = {};
  pageCodec.value = {};
  listSelected.value = new Set();
  itemPages.value = {};
  itemQuality.value = {};
  itemCodec.value = {};
  if (result.kind === 'video') {
    for (const p of result.pages) {
      pageQuality.value[p.page] = 'auto';
      pageCodec.value[p.page] = '';
    }
  } else {
    // 列表：默认全选所有项，每项默认全选所有分 P。
    listSelected.value = new Set(result.items.map((it) => it.index));
    const pages: Record<number, Set<number>> = {};
    const quality: Record<number, string> = {};
    const codec: Record<number, Codec | ''> = {};
    for (const it of result.items) {
      pages[it.index] = new Set(it.pages.map((p) => p.page));
      quality[it.index] = 'auto';
      codec[it.index] = '';
    }
    itemPages.value = pages;
    itemQuality.value = quality;
    itemCodec.value = codec;
  }
}

/** 解析输入：调用 Tauri 桥（底层是 CLI info --json），三类都走解析式流程。
 *  silent=true 用于历史缓存恢复后的后台刷新：不清空当前界面，数据到了直接覆盖。
 *  source 覆盖本次解析目标（重新解析用），不改动输入框。
 */
async function doInspect(options?: { silent?: boolean; source?: string }) {
  const value = options?.source?.trim() || target.value.trim();
  if (!value) {
    const label = kind.value === 'video' ? '视频链接或 BV 号'
      : kind.value === 'user' ? 'UP 主链接或 UID'
        : kind.value === 'series' ? '视频列表链接或 series_id'
          : '合集链接或 season_id';
    return notify(`请先输入${label}`);
  }
  if (inspecting.value && !options?.silent) return;
  const silent = !!options?.silent;
  // 类型以选项卡为准；历史/重新解析沿用上次结果的真实来源（可能是 series）。
  const forcedKind: SourceKind = inspectKind.value ?? kind.value;
  const seq = ++inspectSeq;
  inspecting.value = true;
  inspectSource.value = value;
  // 不在这里清空 inspectResult / 切回输入阶段：重新解析期间旧结果保持可见，
  // 失败也能留在当前结果页重试。选择态统一由 applyInspectResult 在成功后重置。
  try {
    const result = await invoke<InspectResult>('inspect_video', { target: value, kind: forcedKind });
    // 已有更新的解析请求发起时，丢弃旧结果，避免覆盖新界面。
    if (seq !== inspectSeq) return;
    applyInspectResult(result);
    if (result.kind === 'video') {
      pushHistory({
        input: value, title: result.title, bvid: result.bvid,
        owner: result.owner, at: Date.now(), kind: 'video', result: JSON.stringify(result),
      });
    } else {
      const k: SourceKind = result.source;
      pushHistory({
        input: value, title: result.name, bvid: historyKey(k, value),
        // 合集 / 视频列表也要带 UP 主昵称，与视频历史保持一致（旧版本这里写死为空）。
        owner: result.owner, at: Date.now(), kind: k, result: JSON.stringify(result),
      });
    }
    addLog('success', `解析完成：${result.kind === 'video' ? result.title : result.name}`);
  } catch (e) {
    if (seq !== inspectSeq) return;
    if (silent) {
      // 后台刷新失败：保留已恢复的缓存界面，仅记日志，不弹错误打断用户。
      addLog('warn', `后台刷新失败，继续使用缓存数据：${e}`);
    } else {
      const msg = String(e);
      notify(msg.includes('没找到') ? '没找到' : '解析失败');
      addLog('error', `解析失败：${msg}`);
    }
  } finally {
    if (seq === inspectSeq) inspecting.value = false;
  }
}

// ---------------------------------------------------------------------------
// 下载启动 / 进度
// ---------------------------------------------------------------------------
/** 真正启动 CLI 进程，绑定到一个已存在的任务（启动/继续/重新下载共用）。 */
function startCliForTask(task: Task, args: string[]) {
  running.value = true;
  activeRunId.value = task.id;
  task.status = 'running';
  task.detail = '正在解析…';
  logs.value = [];
  addLog('info', `开始下载：${task.title}`);
  return invoke('run_cli', { args, runId: task.id }).catch((e) => {
    running.value = false;
    addLog('error', String(e));
    task.status = 'failed';
    task.detail = String(e);
    notify('启动下载失败');
  });
}

/** 用给定参数启动一次 CLI 下载（新建任务）。 */
function launchDownload(args: string[], title: string, bvid: string, qualityLabel: string, codecLabelText: string) {
  const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const task: Task = {
    id, title, bvid, quality: qualityLabel, codec: codecLabelText,
    status: 'running', progress: 0, detail: '正在解析…',
    args: [...args], files: [], items: [],
  };
  tasks.value = [task, ...tasks.value];
  return startCliForTask(task, args);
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

  // 用已解析目标而不是输入框当前值，避免下载与界面输入耦合。
  const source = inspectSource.value;
  if (!source) return notify('请先解析');
  const args: string[] = [info.source, source];
  if (chosen) args.push('-p', chosen);
  if (batchQuality.value !== 'auto') args.push('-q', batchQuality.value);
  if (codecOrder.value.length) args.push('-dc', ...codecOrder.value);
  args.push('--concurrency', String(concurrency.value));
  if (force.value) args.push('-f');
  if (allPages.value) args.push('--all-pages');

  const qlabel = batchQuality.value === 'auto' ? '自动最高' : batchQuality.value.toUpperCase();
  launchDownload(args, info.name, historyKey(info.source as DownloadKind, source), qlabel, codecOrderLabel.value);
}

/** 下载单个列表项：按该项选中的分 P，走单 BV 命令（序号即分 P 号）。 */
function startItemDownload(index: number) {
  if (running.value) return notify('已有任务正在下载');
  const info = listInfo.value;
  const item = info?.items.find((it) => it.index === index);
  if (!info || !item) return;
  const sel = [...(itemPages.value[index] || new Set<number>())].sort((a, b) => a - b);
  if (!sel.length) return notify('该项未选择分 P');

  // 单项下载用该项自己的清晰度/编码；编码为空表示沿用批量编码顺序。
  const q = itemQuality.value[index] && itemQuality.value[index] !== 'auto' ? itemQuality.value[index] : '';
  const single = itemCodec.value[index];
  const codecs: Codec[] = single ? [single] : [...codecOrder.value];

  const args: string[] = ['video', item.bvid, '-p', sel.join(',')];
  if (q) args.push('-q', q);
  if (codecs.length) args.push('-dc', ...codecs);
  args.push('--concurrency', String(concurrency.value));
  if (force.value) args.push('-f');
  const qlabel = q ? qualityLabelFor(q) : '自动最高';
  launchDownload(args, item.title, item.bvid, qlabel, codecs.map((c) => c.toUpperCase()).join(' → '));
}

async function stopDownload() {
  try {
    await invoke('cancel_cli');
    running.value = false;
    notify('已发送停止指令');
    addLog('warn', '用户已停止下载，未完成的分片会保留供下次续传');
  } catch (e) {
    addLog('error', String(e));
  }
}

// ---------------------------------------------------------------------------
// 任务队列控制：暂停 / 继续 / 重新下载 / 删除（含批量）。
// 一次只跑一个 CLI 进程，暂停即终止当前进程；断点续传由内核保留分片实现。
// ---------------------------------------------------------------------------
/** 暂停任务：仅当前运行中的任务需要终止进程；排队任务直接改状态。 */
async function pauseTask(id: string) {
  const task = tasks.value.find((t) => t.id === id);
  if (!task || (task.status !== 'running' && task.status !== 'queued')) return;
  if (task.status === 'running' && activeRunId.value === id) {
    // 先清 activeRunId，让随后到达的 cli-done 事件被忽略，避免覆盖 paused 状态。
    activeRunId.value = '';
    try {
      await invoke('cancel_cli');
    } catch (e) {
      addLog('warn', `暂停时取消进程失败：${e}`);
    }
    running.value = false;
  }
  task.status = 'paused';
  task.detail = '已暂停（可续传）';
  for (const row of task.items) if (row.status === 'running' || row.status === 'queued') row.status = 'paused';
  notify('已暂停');
}

/** 继续任务：用原始参数重启 CLI，内核从分片断点接着下。 */
async function resumeTask(id: string) {
  const task = tasks.value.find((t) => t.id === id);
  if (!task || task.status !== 'paused') return;
  if (running.value) return notify('已有任务正在下载，请先暂停');
  for (const row of task.items) if (row.status === 'paused') row.status = 'queued';
  await startCliForTask(task, task.args);
}

/** 重新下载：加 -f 强制覆盖，从头下载。 */
async function redownloadTask(id: string) {
  const task = tasks.value.find((t) => t.id === id);
  if (!task) return;
  if (running.value && activeRunId.value === id) {
    activeRunId.value = '';
    await invoke('cancel_cli').catch(() => {});
    running.value = false;
  } else if (running.value) {
    return notify('已有任务正在下载，请先暂停');
  }
  const args = task.args.includes('-f') ? [...task.args] : [...task.args, '-f'];
  task.args = args;
  task.progress = 0;
  task.files = [];
  task.items = []; // 重新下载时由新的 plan 事件重建清单
  await startCliForTask(task, args);
}

/**
 * 删除任务（单项/批量共用）。
 * @param ids 任务 id 列表
 * @param alsoFiles 是否同时删除已下载的成品文件（默认 false，保留文件）
 * 半截子分片一律清理：内核的断点状态只在「任务被暂停」时有用，任务删除后不再续传。
 */
async function deleteTasks(ids: string[], alsoFiles = false) {
  if (!ids.length) return;
  const removing = tasks.value.filter((t) => ids.includes(t.id));
  // 若删除的是当前运行任务，先终止进程并解绑事件。
  if (removing.some((t) => t.id === activeRunId.value)) {
    activeRunId.value = '';
    await invoke('cancel_cli').catch(() => {});
    running.value = false;
  }
  // 可选：删除已下载的成品文件（用 dir + 相对路径拼绝对路径）。
  if (alsoFiles) {
    const paths: string[] = [];
    for (const t of removing) {
      if (!t.dir) continue;
      for (const rel of t.files) {
        // 用正斜杠拼接，Windows 下 Path::is_file 同样识别。
        paths.push(`${t.dir.replace(/[\\/]+$/, '')}/${rel.replace(/^[\\/]+/, '')}`);
      }
    }
    if (paths.length) {
      try {
        const n = await invoke<number>('remove_task_files', { paths });
        if (n > 0) notify(`已删除 ${n} 个文件`);
      } catch (e) {
        addLog('warn', `删除文件失败：${e}`);
      }
    }
  }
  // 半截子分片一律清理（只在没有其它运行中任务时安全）。
  if (!running.value) {
    try { await invoke('clean_partial_files'); } catch { /* ignore */ }
  }
  // 从内存移除（deep watch 不再触发 upsert），再删数据库记录。
  tasks.value = tasks.value.filter((t) => !ids.includes(t.id));
  try {
    await invoke('delete_download_tasks', { ids });
    notify(`已删除 ${removing.length} 个任务`);
  } catch (e) {
    addLog('error', `删除任务失败：${e}`);
    notify('删除任务失败');
  }
}

function markTask(message: string) {
  const active = tasks.value.find((t) => t.id === activeRunId.value);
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
  if (ev.type === 'plan') {
    // 下载计划：展开成每个视频文件一行（封面由队列页按 URL 异步缓存）。
    const task = tasks.value.find((t) => t.id === activeRunId.value);
    if (task && Array.isArray(ev.items)) {
      task.items = ev.items.map((it) => ({
        bvid: it.bvid, page: it.page, title: it.title, pic: it.pic,
        file: it.file, relPath: it.relPath || it.file,
        owner: it.owner || '', source: it.source || 'video',
        collectionName: it.collectionName || '', collectionKind: it.collectionKind || '',
        index: it.index || 0, taskId: task.id, status: 'queued', progress: 0,
      }));
    }
  } else if (ev.type === 'item') {
    // 单个文件完成：对应行标记状态，并让被暂停/失败的整任务状态随之更新。
    const task = tasks.value.find((t) => t.id === activeRunId.value);
    if (task) {
      const row = task.items.find((it) => it.bvid === ev.bvid && it.page === ev.page && it.file === ev.file)
        || task.items.find((it) => it.file === ev.file);
      if (row && ev.status) {
        row.status = ev.status === 'skipped' ? 'done' : ev.status;
        if (row.status === 'done') row.progress = 100;
      }
    }
  } else if (ev.type === 'progress-item') {
    // 单个文件的字节进度：更新对应行的进度条，并把该行标记为下载中。
    const task = tasks.value.find((t) => t.id === activeRunId.value);
    if (task && typeof ev.percent === 'number') {
      const row = task.items.find((it) => it.bvid === ev.bvid && it.page === ev.page && it.file === ev.file)
        || task.items.find((it) => it.file === ev.file);
      if (row) {
        row.progress = Math.max(0, Math.min(100, Math.round(ev.percent)));
        if (ev.stage) row.stage = ev.stage;
        if (row.status === 'queued') row.status = 'running';
      }
    }
  } else if (ev.type === 'log') {
    const text = ev.message || '';
    addLog(ev.level || 'info', text);
    markTask(text);
  } else if (ev.type === 'progress') {
    const task = tasks.value.find((t) => t.id === activeRunId.value);
    if (task && ev.total) {
      task.progress = Math.round(((ev.current || 0) / ev.total) * 100);
      task.detail = ev.label ? `正在处理 ${ev.current}/${ev.total}` : `${task.progress}%`;
    }
  } else if (ev.type === 'error') {
    addLog('error', ev.message || '未知错误');
    running.value = false;
    const task = tasks.value.find((t) => t.id === activeRunId.value);
    if (task) {
      task.status = 'failed';
      task.detail = ev.message || '下载失败';
      for (const row of task.items) if (row.status === 'queued' || row.status === 'running') row.status = 'failed';
    }
    activeRunId.value = '';
  } else if (ev.type === 'done') {
    running.value = false;
    // 只结束当前 runId 对应的任务（一次只跑一个 CLI 进程），避免把排队/历史任务误标完成。
    const active = tasks.value.find((t) => t.id === activeRunId.value);
    if (active) {
      active.status = 'done';
      active.progress = 100;
      active.detail = '已完成';
      for (const row of active.items) if (row.status !== 'failed') { row.status = 'done'; row.progress = 100; }
      if (Array.isArray(ev.files)) active.files = ev.files;
      if (typeof ev.dir === 'string' && ev.dir) active.dir = ev.dir;
    }
    activeRunId.value = '';
    addLog('success', '任务已完成');
  }
}

// ---------------------------------------------------------------------------
// 配置 / 外观 / 窗口
// ---------------------------------------------------------------------------
/** 配置里的 codec 可以是字符串或数组；统一补全为三种编码的完整优先级顺序。 */
function normalizeCodecOrder(value: unknown): Codec[] {
  const all: Codec[] = ['avc', 'hevc', 'av1'];
  const picked = Array.isArray(value) ? value : typeof value === 'string' && value ? [value] : [];
  const order = picked.filter((c): c is Codec => all.includes(c as Codec));
  const unique = [...new Set(order)];
  for (const c of all) if (!unique.includes(c)) unique.push(c);
  return unique;
}

async function loadConfig() {
  // 载入阶段不要触发「修改即保存」watch，否则会用默认值覆盖磁盘上的旧配置。
  suppressAutoSave = true;
  try {
    const cfg = await invoke<Record<string, any>>('read_config');
    configRaw.value = cfg;
    if (typeof cfg.concurrency === 'number') concurrency.value = cfg.concurrency;
    if (typeof cfg.downloadCacheMB === 'number') cacheMB.value = cfg.downloadCacheMB;
    if (typeof cfg.downloadDir === 'string') downloadDir.value = cfg.downloadDir;
    if (typeof cfg.namingTemplate === 'string' && cfg.namingTemplate.trim()) namingTemplate.value = cfg.namingTemplate;
    if (typeof cfg.multiPageDirTemplate === 'string' && cfg.multiPageDirTemplate.trim()) multiPageDirTemplate.value = cfg.multiPageDirTemplate;
    if (typeof cfg.collectionDirTemplate === 'string' && cfg.collectionDirTemplate.trim()) collectionDirTemplate.value = cfg.collectionDirTemplate;
    codecOrder.value = normalizeCodecOrder(cfg.codec);
    if (typeof cfg.quality === 'string' && cfg.quality) quality.value = cfg.quality;
    else if (typeof cfg.quality === 'number') quality.value = cfg.quality === 0 ? 'auto' : String(cfg.quality);
    // 外观偏好与 CLI 共用同一份 config.json；未知字段会被 core 原样保留。
    if (cfg.themeMode === 'system' || cfg.themeMode === 'dark' || cfg.themeMode === 'light') {
      themeMode.value = cfg.themeMode;
    }
    if (cfg.accentMode === 'system' || cfg.accentMode === 'custom') accentMode.value = cfg.accentMode;
    if (isHexColor(cfg.accentColor)) customAccent.value = cfg.accentColor.toLowerCase();
    if (Array.isArray(cfg.recentAccents)) {
      recentAccents.value = cfg.recentAccents.filter(isHexColor).slice(0, 4).map((c: string) => c.toLowerCase());
    }
  } catch (e) {
    addLog('warn', `读取配置失败：${e}`);
  } finally {
    configLoaded = true;
    suppressAutoSave = false;
  }
}

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

/** 模板为空/纯空白时回退到默认值，避免落盘空模板导致所有文件同名。 */
function normalizeTemplate(value: string, fallback: string): string {
  return value.trim() ? value.trim() : fallback;
}

/** silent=true 供外观即时生效时使用：写盘但不弹「设置已保存」打断用户。 */
async function saveSettings(options?: { silent?: boolean }) {
  const silent = !!options?.silent;
  const next = {
    ...configRaw.value,
    concurrency: concurrency.value,
    quality: quality.value,
    downloadCacheMB: cacheMB.value,
    downloadDir: downloadDir.value,
    namingTemplate: normalizeTemplate(namingTemplate.value, DEFAULT_NAMING_TEMPLATE),
    multiPageDirTemplate: normalizeTemplate(multiPageDirTemplate.value, DEFAULT_MULTI_PAGE_DIR_TEMPLATE),
    collectionDirTemplate: normalizeTemplate(collectionDirTemplate.value, DEFAULT_COLLECTION_DIR_TEMPLATE),
    codec: codecOrder.value,
    themeMode: themeMode.value,
    accentMode: accentMode.value,
    accentColor: customAccent.value,
    recentAccents: [...recentAccents.value],
  };
  try {
    await invoke('save_config', { value: next });
    configRaw.value = next;
    if (!silent) {
      notify('设置已保存');
      addLog('success', '设置已写入 data/config.json');
    }
  } catch (e) {
    if (!silent) notify('保存失败');
    addLog('error', String(e));
  }
}

/** 设置项改动即写盘：合并 180ms 内的连续输入，缓存超限时暂不保存。 */
function scheduleSave() {
  if (!configLoaded || suppressAutoSave || cacheInvalid.value) return;
  if (saveTimer) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = undefined;
    void saveSettings({ silent: true });
  }, 180);
}

watch(
  [downloadDir, namingTemplate, multiPageDirTemplate, collectionDirTemplate, quality, codecOrder, concurrency, cacheMB],
  scheduleSave,
  { deep: true },
);

/**
 * 点击下载目录：弹出系统文件夹选择框；改动由上面的 watch 自动写盘。
 * 取消选择不改动任何状态；浏览器预览（无 Tauri 命令）时给出明确提示。
 */
async function changeDownloadDir() {
  try {
    const picked = await invoke<string | null>('choose_download_dir');
    if (!picked) return; // 用户取消
    downloadDir.value = picked;
    notify('下载目录已更新');
  } catch (e) {
    notify('当前环境无法选择文件夹');
    addLog('warn', `选择下载目录失败：${e}`);
  }
}

/** 把当前明暗/强调色一次性同步到 CSS 变量、Fluent token 与窗口标题栏。 */
function applyAppearance() {
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light';
  applyAccentVars(accentColors.value);
  applyFluentTheme(dark.value, accentColors.value);
  // system 交给窗口自己跟随系统；显式浅/深时覆盖标题栏。
  void win.setTheme(themeMode.value === 'system' ? null : themeMode.value).catch(() => {
    // 浏览器预览模式下忽略
  });
}

watch([dark, accentColors], applyAppearance);

/** 外观改动即时生效并静默写盘，不必等用户点「保存设置」。 */
function setThemeMode(mode: ThemeMode) {
  themeMode.value = mode;
  void saveSettings({ silent: true });
}

function setAccentMode(mode: AccentMode) {
  accentMode.value = mode;
  void saveSettings({ silent: true });
}

/** 选色板色或自定义色：自动切到手动模式，并更新「最近使用的颜色」。 */
function chooseAccent(hex: string) {
  if (!isHexColor(hex)) return;
  const value = hex.toLowerCase();
  accentMode.value = 'custom';
  customAccent.value = value;
  recentAccents.value = [value, ...recentAccents.value.filter((c) => c !== value)].slice(0, 4);
  void saveSettings({ silent: true });
}

/** 读取系统内存 20% 对应的缓存上限（MB）；失败时保留浏览器兜底值。 */
async function refreshMaxCache() {
  try {
    const mb = await invoke<number>('max_download_cache_mb');
    if (Number.isFinite(mb) && mb > 0) maxCacheMB.value = mb;
  } catch {
    // 浏览器预览没有 Tauri 命令，保留 deviceMemory 兜底。
  }
}

/** 读取 Windows 当前强调色（Explorer\Accent 的 AccentColorMenu，DWM 兜底）。 */
async function refreshSystemAccent() {
  try {
    const hex = await invoke<string | null>('system_accent_color');
    if (isHexColor(hex)) systemAccent.value = hex.toLowerCase();
  } catch {
    // 浏览器预览没有 Tauri 命令，保留默认蓝。
  }
}

let systemThemeQuery: MediaQueryList | null = null;
function onSystemThemeChange(e: MediaQueryListEvent | MediaQueryList) {
  systemDark.value = e.matches;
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
    // Rust 侧把 args/files/items 存成 JSON 字符串，这里还原成数组。
    type Row = Task & { args: string | string[]; files: string | string[]; items: unknown };
    const rows = await invoke<Row[]>('list_download_queue');
    tasks.value = rows.map((r) => ({
      ...r,
      args: Array.isArray(r.args) ? r.args : parseJsonArray(r.args),
      files: Array.isArray(r.files) ? r.files : parseJsonArray(r.files),
      items: (Array.isArray(r.items) ? r.items as Task['items'] : parseJsonItems(r.items))
        .map((it) => ({ ...it, taskId: r.id })), // 旧库无 taskId，按所属任务补齐
    }));
  } catch (e) {
    addLog('warn', `读取下载队列失败：${e}`);
  }
  queueLoaded = true;
}

function parseJsonArray(value: unknown): string[] {
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** 从数据库 JSON 字符串还原逐行清单，补齐缺省状态。 */
function parseJsonItems(value: unknown): Task['items'] {
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
      .map((x) => ({
        bvid: String(x.bvid || ''),
        page: Number(x.page) || 1,
        title: String(x.title || ''),
        pic: String(x.pic || ''),
        file: String(x.file || ''),
        relPath: String(x.relPath || x.file || ''),
        owner: String(x.owner || ''),
        source: (['video', 'user', 'season', 'series'].includes(String(x.source))
          ? x.source : 'video') as Task['items'][number]['source'],
        collectionName: String(x.collectionName || ''),
        collectionKind: (['user', 'season', 'series'].includes(String(x.collectionKind))
          ? x.collectionKind : '') as Task['items'][number]['collectionKind'],
        index: Number(x.index) || 0,
        taskId: String(x.taskId || ''),
        status: (['running', 'queued', 'done', 'failed', 'paused'].includes(String(x.status))
          ? x.status : 'queued') as Task['items'][number]['status'],
        progress: typeof x.progress === 'number' ? Math.max(0, Math.min(100, x.progress)) : 0,
        stage: (['video', 'audio', 'merge'].includes(String(x.stage))
          ? x.stage : undefined) as Task['items'][number]['stage'],
      }));
  } catch {
    return [];
  }
}

async function clearQueue() {
  const keep = tasks.value.filter((t) => t.status === 'running');
  const keepIds = keep.map((t) => t.id);
  try {
    // Tauri v2 命令参数在 JS 侧必须用 camelCase（Rust 的 keep_ids → keepIds）。
    await invoke('clear_download_queue', { keepIds });
    // 命令成功后才更新内存，避免失败时前端已清空、数据库却没删。
    tasks.value = keep;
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
  systemThemeQuery = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null;
  if (systemThemeQuery) {
    onSystemThemeChange(systemThemeQuery);
    systemThemeQuery.addEventListener?.('change', onSystemThemeChange);
  }
  // 回到窗口时复查系统强调色：用户在 Windows 设置里改色不必重启本应用。
  window.addEventListener('focus', refreshSystemAccent);
  await Promise.all([loadHistory(), loadQueue(), refreshLoginState(), refreshSystemAccent(), refreshMaxCache()]);
  await loadConfig();
  applyAppearance();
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
  systemThemeQuery?.removeEventListener?.('change', onSystemThemeChange);
  window.removeEventListener('focus', refreshSystemAccent);
  if (toastTimer) window.clearTimeout(toastTimer);
}

// ---------------------------------------------------------------------------
// 单例导出
// ---------------------------------------------------------------------------
const state = {
  // 状态
  nav, dark, themeMode, accentMode, customAccent, recentAccents, effectiveAccent,
  systemAccent, maximized, target, kind, quality, concurrency, cacheMB, maxCacheMB,
  force, allPages, downloadDir, namingTemplate, multiPageDirTemplate, collectionDirTemplate,
  running, logs, toast, activeRunId, configRaw,
  user, loginDialogOpen, qr,
  inspecting, inspectStage, inspectResult, inspectSource, inspectKind,
  selectedPages, pageQuality, pageCodec, batchQuality,
  listSelected, itemPages, itemQuality, itemCodec, codecOrder, history, tasks,
  // 计算属性
  showResult, cacheInvalid, isVideo, videoInfo, listInfo, activeCount, doneCount, overall, codecOrderLabel,
  accentColors,
  // 方法
  notify, addLog, qualityLabelFor, qualityOptionsFor, qualityOptionsForItem, fmtDuration, formatTime,
  loadHistory, pushHistory, useHistory,
  refreshLoginState, openUserSpace, openVideoFile, showInFolder, openLoginDialog, closeLoginDialog, refreshQr,
  togglePage, effectiveSelected,
  toggleListItem, isItemAllPages, toggleItemAllPages, toggleItemPage, listSelectionSpec,
  switchKind, resetInspect, reparseCurrent, doInspect, historyKey,
  launchDownload, startBatchDownload, startPageDownload, startListBatchDownload, startItemDownload, stopDownload,
  pauseTask, resumeTask, redownloadTask, deleteTasks,
  markTask, handleCliLine, loadConfig, changeDownloadDir,
  setThemeMode, setAccentMode, chooseAccent, refreshSystemAccent, refreshMaxCache, windowAction,
  loadQueue, clearQueue,
  init, dispose,
};

export function useAppState() {
  return state;
}
