/**
 * 应用共享状态（模块级单例）。
 *
 * 所有页面/组件通过 useAppState() 获取同一份状态与方法，避免层层透传 props。
 * 生命周期相关的事件监听由 App.vue 调用 init() / dispose() 驱动。
 */
import { computed, ref, watch } from 'vue';
import { appWindow, invoke, IS_HARMONY, IS_WEB, OS_PLATFORM, listen, type UnlistenFn } from '../bridge';
import { applyAccentVars, applyFluentTheme, resolveAccent } from '../fluent';
import {
  localePreference,
  setLocalePref,
  t,
  type GuiLocalePref,
} from '../i18n';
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
  CollectionAssetKind,
  DownloadKind,
  HistoryEntry,
  InspectCollection,
  InspectItem,
  InspectItemDetail,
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

const win = appWindow;

/** 解析活动超时：大于 CLI 单次请求超时（25s），只防进程卡死，不按总耗时误判大合集。 */
const INSPECT_INACTIVITY_MS = 45_000;

type InspectLineEvent = { request_id: string; line: string };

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
/**
 * 当前桌面是否支持「自动」主题色（系统强调色）。
 * Windows / macOS 恒可用；Linux 由 Rust 按 XDG_CURRENT_DESKTOP 判定（仅 GNOME 系）；
 * 鸿蒙无系统强调色 API，与其余 Linux 一样固定手动。init() 时以命令结果覆盖默认值。
 */
const supportsAccent = ref(OS_PLATFORM === 'windows' || OS_PLATFORM === 'macos');

/** Web 端外观偏好只存当前浏览器的 localStorage，与远程主机的 config.json 隔离。 */
const APPEARANCE_STORAGE_KEY = 'bili-dl.appearance.v1';
/** 最近使用的主题色最多保留 9 个（桌面端与 Web 端一致）。 */
const MAX_RECENT_ACCENTS = 9;

interface LocalAppearance {
  themeMode?: ThemeMode;
  customAccent?: string;
  recentAccents?: string[];
  language?: GuiLocalePref;
}

function readLocalAppearance(): LocalAppearance {
  if (!IS_WEB) return {};
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed as LocalAppearance : {};
  } catch {
    return {};
  }
}

function writeLocalAppearance(value: LocalAppearance) {
  if (!IS_WEB) return;
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // 隐私模式或存储配额不足时忽略：外观仍即时生效，只是不跨刷新保留。
  }
}

function applyLocalAppearance(value: LocalAppearance) {
  if (value.themeMode === 'system' || value.themeMode === 'dark' || value.themeMode === 'light') {
    themeMode.value = value.themeMode;
  }
  // Web 端不提供「自动 / 手动」来源切换：主题色只能手动选择，旧数据里的 system 直接忽略。
  accentMode.value = 'custom';
  setLocalePref(value.language);
  if (isHexColor(value.customAccent)) customAccent.value = value.customAccent.toLowerCase();
  if (Array.isArray(value.recentAccents)) {
    recentAccents.value = value.recentAccents.filter(isHexColor).slice(0, MAX_RECENT_ACCENTS).map((c) => c.toLowerCase());
  }
}

// 尽早应用，避免 Web 首屏先闪一下默认浅色/蓝色。
if (IS_WEB) applyLocalAppearance(readLocalAppearance());

const maximized = ref(false);
/** 是否由窗口管理器绘制原生装饰：Linux/鸿蒙/Win7 兼容版隐藏应用自绘标题栏。 */
const nativeDecorations = ref(OS_PLATFORM === 'linux' || IS_HARMONY);
const target = ref('');
const kind = ref<DownloadKind>('auto');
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
/** GUI 专属偏好独立存于 data/config.gui.json，不与 CLI 的 config.json 混写。 */
const guiConfigRaw = ref<Record<string, any>>({});

// Web 远程设置：桌面端可开关服务，Web 端只改账户密码。
const webRemote = ref(false);
const webRemotePort = ref(2636);
const webRemoteUsername = ref('');
const webRemotePassword = ref('');
const webRemotePasswordConfirm = ref('');
const webRemoteHasPassword = ref(false);

// 登录与二维码弹窗
const user = ref<LoginProfile>({ isLogin: false });
const loginDialogOpen = ref(false);
const qr = ref<QrLoginView>({ image: '', url: '', message: '', status: 'idle' });

// 模态框背景模糊：WebView 的 backdrop-filter 对不同合成图层模糊不一致（页头清晰、卡片模糊），
// 改为打开弹窗时直接给应用主体加 filter: blur，保证整块背景统一。用计数支持多个弹窗叠加。
const modalCount = ref(0);
const modalOpen = computed(() => modalCount.value > 0);
function openModal() { modalCount.value += 1; }
function closeModal() { modalCount.value = Math.max(0, modalCount.value - 1); }

// 原生文件夹选择器弹出期间冻结界面交互（视觉不变）：系统对话框期间禁止点击应用主体，
// 用独立计数支持嵌套调用，避免与 modalOpen 的背景模糊混淆。
const uiFrozenCount = ref(0);
const uiFrozen = computed(() => uiFrozenCount.value > 0);

// 删除确认弹窗：状态放在全局，由 App.vue 根层的 ConfirmDialog 渲染。
// 不嵌在 QueuePage 内部，避免被 .body 的模糊连弹窗一起糊掉，遮罩也能相对整个窗口铺满。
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
  const files = alsoDeleteFiles.value;
  confirmOpen.value = false;
  await deleteTasks(ids, files);
}

// 关闭窗口确认：Rust 拦截 CloseRequested 后发 close-requested 事件到这里。
// 有任务在下载时才弹窗；否则直接走 Rust 的清理 + 退出。
const closeConfirmOpen = ref(false);
function requestClose() {
  if (running.value) {
    closeConfirmOpen.value = true;
    return;
  }
  void doShutdown();
}
async function doShutdown() {
  closeConfirmOpen.value = false;
  try {
    await invoke('shutdown_app');
  } catch {
    // 浏览器预览模式没有 Tauri 命令：只关掉弹窗即可。
  }
}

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
/** 链接格式与当前页签不符时的待确认请求：由用户决定是否切换，不自动解析。 */
const kindMismatch = ref<{ from: SourceKind; to: SourceKind; source: string } | null>(null);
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
// 列表项详情懒加载：bvid → 加载状态；已加载项回填到 listInfo.items[i].pages。
const itemDetailLoading = ref<Set<string>>(new Set());
const itemDetailLoaded = ref<Set<string>>(new Set());
/** 懒加载请求合并：短时间内的多个 bvid 攒成一批，减少 CLI 进程启动次数。 */
let itemDetailQueue: string[] = [];
let itemDetailTimer: ReturnType<typeof setTimeout> | null = null;
const batchQuality = ref('auto');
const codecOrder = ref<Codec[]>(['avc', 'hevc', 'av1']);
/** 装扮收藏集要下载的资源类型：默认卡面图 + 无水印动画，水印动画按需勾选。 */
const collectionAssets = ref<Set<CollectionAssetKind>>(new Set<CollectionAssetKind>(['image', 'video']));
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
/** 实际强调色：支持的平台「自动」取系统色；其余（Web/鸿蒙/非 GNOME Linux）始终用手动颜色。 */
const effectiveAccent = computed(() =>
  !IS_WEB && supportsAccent.value && accentMode.value === 'system'
    ? systemAccent.value
    : customAccent.value,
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
const collectionInfo = computed(() =>
  inspectResult.value?.kind === 'collection' ? (inspectResult.value as InspectCollection) : null,
);
/** index → item 的 O(1) 索引：isItemAllPages 等按 index 查找时，避免每行渲染都做一次 items.find()（O(n²)）。 */
const itemByIndex = computed(() => {
  const map = new Map<number, InspectItem>();
  for (const it of listInfo.value?.items || []) map.set(it.index, it);
  return map;
});
const activeCount = computed(
  () => tasks.value.filter((t) => t.status === 'running' || t.status === 'connecting' || t.status === 'queued').length,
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
let systemAppearanceTimer: number | undefined;

function notify(text: string) {
  toast.value = t(text);
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toast.value = ''), 2800);
}

/** 下载完成后推送系统通知（Win7 兼容版由 Rust 侧改用气球提示）。失败静默，不影响下载。 */
function notifyDownloadComplete(title: string) {
  if (IS_WEB) return;
  void invoke('notify_download_complete', {
    title: t('下载完成'),
    body: title,
  }).catch(() => {});
}

function addLog(level: string, text: string) {
  logs.value.push({ level, text: t(text) });
  if (logs.value.length > 80) logs.value.splice(0, logs.value.length - 80);
}

function qualityLabelFor(token: string): string {
  const label = QUALITY_LABEL_MAP[token];
  return label ? t(label) : token.toUpperCase();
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

/** 单个分 P 的编码选项：默认（跟随批量）+ 探测出的可下载编码。 */
function codecOptionsFor(p: PageInspection): Codec[] {
  return [...new Set(p.codecs)];
}

/** 列表项的编码选项：合并该项所有分 P 探测出的编码并去重。 */
function codecOptionsForItem(item: InspectItem): Codec[] {
  const set = new Set<Codec>();
  for (const p of item.pages) for (const c of p.codecs) set.add(c);
  return [...set];
}

function codecLabelFor(c: Codec): string {
  return (CODEC_OPTIONS.find((o) => o.value === c)?.label) || c.toUpperCase();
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
    addLog('warn', t('读取历史记录失败：{error}', { error: String(e) }));
  }
}

async function pushHistory(e: HistoryEntry) {
  history.value = [e, ...history.value.filter((h) => h.bvid !== e.bvid)].slice(0, MAX_HISTORY);
  try {
    await invoke('push_inspect_history', { entry: e });
  } catch (err) {
    addLog('warn', t('保存历史记录失败：{error}', { error: String(err) }));
  }
}

/** 删除单条解析历史；bvid 是各端持久化的唯一键。 */
async function deleteHistory(bvid: string) {
  try {
    await invoke('delete_inspect_history', { bvid });
    history.value = history.value.filter((h) => h.bvid !== bvid);
    notify('已删除该条历史记录');
  } catch (err) {
    addLog('warn', t('删除历史记录失败：{error}', { error: String(err) }));
  }
}

/** 清空全部解析历史，下载队列不受影响。 */
async function clearHistory() {
  try {
    await invoke('clear_inspect_history');
    history.value = [];
    notify('已清空历史记录');
  } catch (err) {
    addLog('warn', t('清空历史记录失败：{error}', { error: String(err) }));
  }
}

function useHistory(h: HistoryEntry) {
  // 历史项只是临时查看结果：解析类型取记录本身，不改动用户当前选中的选项卡。
  inspectKind.value = h.kind;
  target.value = h.input;
  inspectSource.value = h.input;

  // 先用缓存同步恢复界面，避免等待网络时出现空白的割裂感。
  let restored = false;
  if (h.result) {
    try {
      applyInspectResult(JSON.parse(h.result) as InspectResult, true);
      restored = true;
      addLog('info', '已从本地缓存恢复，正在后台更新…');
    } catch {
      /* 缓存损坏则忽略，回退到正常解析 */
    }
  }

  // 无论是否命中缓存都走一次网络解析刷新数据；命中缓存时静默进行，数据到了再覆盖界面。
  void doInspect({ silent: restored, kind: h.kind, preserveKind: true });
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
    addLog('warn', t('读取登录态失败：{error}', { error: String(e) }));
  }
}

/** 启动时检查：本地存有 Cookie 但 nav 实测未登录 = 凭据已失效，提醒重新扫码。
 * 主动退出登录（Cookie 已删、hasCredentials=false）不打扰。 */
async function checkExpiredCredentials() {
  if (user.value.isLogin || !user.value.hasCredentials) return;
  addLog('warn', '登录凭据已失效，请重新扫码登录');
  notify('登录已失效，请重新扫码登录');
  openLoginDialog();
}

async function openUserSpace() {
  if (!user.value.isLogin || !user.value.mid) return openLoginDialog();
  if (IS_WEB) {
    window.open(`https://space.bilibili.com/${user.value.mid}`, '_blank', 'noopener');
    return;
  }
  try {
    await invoke('open_user_space', { mid: user.value.mid });
  } catch (e) {
    notify(t('打开主页失败：{error}', { error: String(e) }));
  }
}

/** 退出登录：清除本地 Cookie 并刷新登录态（不影响已下载的成品与队列）。 */
async function logout() {
  try {
    await invoke('auth_logout');
    user.value = { isLogin: false };
    notify('已退出登录');
    addLog('success', '已退出登录，本地 Cookie 已清除');
  } catch (e) {
    notify(t('退出登录失败：{error}', { error: String(e) }));
    addLog('error', t('退出登录失败：{error}', { error: String(e) }));
  }
}

/** 用系统默认程序打开已下载的视频；dir 为下载根，rel 为相对根路径。 */
async function openVideoFile(dir: string, rel: string) {
  if (!dir || !rel) return notify('文件信息缺失，无法打开');
  if (IS_WEB) {
    // Web 远程没有本地播放器：走 Rust 的 /files/* 在浏览器标签页中播放。
    const url = `/files/${rel.split(/[\\/]/).map(encodeURIComponent).join('/')}`;
    window.open(url, '_blank', 'noopener');
    return;
  }
  try {
    await invoke('open_video_file', { dir, rel });
  } catch (e) {
    notify(t('打开视频失败：{error}', { error: String(e) }));
  }
}

/** 在资源管理器中定位视频所在目录并选中文件。 */
async function showInFolder(dir: string, rel: string) {
  if (!dir || !rel) return notify('文件信息缺失，无法打开目录');
  try {
    await invoke('show_in_folder', { dir, rel });
  } catch (e) {
    notify(t('打开目录失败：{error}', { error: String(e) }));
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
  qr.value = { image: '', url: '', message: t('正在生成二维码…'), status: 'loading' };
  try {
    const ticket = await invoke<{ key: string; url: string; qrDataUrl: string }>('auth_qr_start');
    qrKey = ticket.key;
    qr.value = {
      image: ticket.qrDataUrl,
      url: ticket.url,
      message: t('请用Bilibili App 扫码，并在手机上确认'),
      status: 'pending',
    };
    qrDeadline = Date.now() + 180_000;
    qrPoller = window.setInterval(() => void pollQrOnce(), 2000);
  } catch (e) {
    qr.value = { ...qr.value, message: t('二维码获取失败：{error}', { error: String(e) }), status: 'failed' };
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
    qr.value = { ...qr.value, message: t('二维码已过期，请刷新'), status: 'expired' };
    return;
  }
  polling = true;
  try {
    const result = await invoke<{ status: string }>('auth_qr_poll', { key: qrKey });
    if (result.status === 'success') {
      // 手机端确认后立即关窗，登录态刷新放到关窗之后，不让界面停在已登录的二维码上。
      closeLoginDialog();
      await refreshLoginState();
      notify('登录成功');
      addLog('success', 'B站扫码登录成功');
    } else if (result.status === 'scanned') {
      qr.value = { ...qr.value, message: t('已扫描，请在手机上确认…'), status: 'scanned' };
    } else if (result.status === 'expired') {
      stopQrPolling();
      qr.value = { ...qr.value, message: t('二维码已失效，请刷新'), status: 'expired' };
    } else if (result.status === 'failed') {
      stopQrPolling();
      qr.value = { ...qr.value, message: t('扫码成功但未获取到 Cookie，请刷新重试'), status: 'failed' };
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
/** 多选框：显式勾选/取消某个分 P。 */
function togglePage(page: number) {
  const s = new Set(selectedPages.value);
  if (s.has(page)) s.delete(page);
  else s.add(page);
  selectedPages.value = s;
}

/** 分 P 是否已全选（空列表不算全选）。 */
function isAllPagesSelected(): boolean {
  const pages = videoInfo.value?.pages || [];
  return pages.length > 0 && pages.every((p) => selectedPages.value.has(p.page));
}

/** 顶部「全选」：勾选选中所有分 P，取消清空。 */
function toggleAllPages() {
  const pages = videoInfo.value?.pages || [];
  if (!pages.length) return;
  selectedPages.value = isAllPagesSelected() ? new Set() : new Set(pages.map((p) => p.page));
}

function effectiveSelected(): number[] {
  const pages = videoInfo.value?.pages || [];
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

/** 列表是否全选（空列表不算全选）。 */
function isAllListItemsSelected(): boolean {
  const items = listInfo.value?.items || [];
  return items.length > 0 && items.every((it) => listSelected.value.has(it.index));
}

/**
 * 列表顶部「全选」：
 * - 勾选 → 选中所有项，并补齐每项的分 P（清空过的恢复为全部分 P）；
 * - 取消 → 只清空项勾选，保留各项分 P 选择，便于再次单项勾选。
 */
function toggleAllListItems() {
  const info = listInfo.value;
  if (!info || !info.items.length) return;
  if (isAllListItemsSelected()) {
    listSelected.value = new Set();
    return;
  }
  listSelected.value = new Set(info.items.map((it) => it.index));
  const pages = { ...itemPages.value };
  for (const it of info.items) {
    if (!pages[it.index] || pages[it.index].size === 0) {
      pages[it.index] = new Set(it.pages.map((p) => p.page));
    }
  }
  itemPages.value = pages;
}

/**
 * 某列表项的「选择全部」是否处于勾选态。
 * 分 P 未加载（pages 为空）时按 CLI 语义视为「全部分 P」，保证批量下载不漏项。
 */
function isItemAllPages(index: number): boolean {
  const item = itemByIndex.value.get(index);
  if (!item) return false;
  if (!item.pages.length) return true; // 未加载详情 = 全部分 P
  const sel = itemPages.value[index];
  if (!sel) return false;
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
      // 分 P 未加载（pages 为空）：CLI 会按 bvid 重新解析全部分 P，这里只给序号。
      if (!it.pages.length) return String(it.index);
      const sel = itemPages.value[it.index] || new Set<number>();
      if (sel.size === 0) return null;
      if (isItemAllPages(it.index)) return String(it.index);
      return `${it.index}(${[...sel].sort((a, b) => a - b).join(',')})`;
    })
    .filter(Boolean)
    .join(',');
}

// ---------------------------------------------------------------------------
// 列表项详情懒加载（滚动到视口时按 bvid 获取分 P/时长/封面）
// ---------------------------------------------------------------------------
/** 真正发一批详情请求：合并短时间内的 bvid，回填到 listInfo.items。 */
async function flushItemDetails() {
  const info = listInfo.value;
  if (!info) return;
  const pending = [...new Set(itemDetailQueue)].filter(
    (bvid) => !itemDetailLoaded.value.has(bvid) && !itemDetailLoading.value.has(bvid)
  );
  itemDetailQueue = [];
  if (!pending.length) return;

  // 原地增删：reactive Set 会精确追踪 has(bvid)，只触发相关行，而非整体替换触发全表。
  for (const bvid of pending) itemDetailLoading.value.add(bvid);

  try {
    const details = await invoke<InspectItemDetail[]>('inspect_items', { bvids: pending });
    const byBvid = new Map(details.map((d) => [d.bvid, d]));
    // 关键：listInfo 是 computed（只读），此前 `listInfo.value = ...` 不会真正写入，
    // 导致时长/大小/分 P/封面从未回填。这里直接写回底层 inspectResult。
    // 同时只替换命中详情的 item，未命中的保持原对象引用，避免整表 props 失效。
    const live = inspectResult.value;
    if (live?.kind !== 'list') return;
    let changed = false;
    const items = live.items.map((it) => {
      const d = byBvid.get(it.bvid);
      if (!d) return it; // 未命中：保持原引用，Vue 跳过该行 patch
      changed = true;
      return {
        ...it,
        pic: d.pic || it.pic,
        duration: d.duration || it.duration,
        sizeMB: d.sizeMB || it.sizeMB || 0,
        pages: d.pages,
      };
    });
    if (changed) inspectResult.value = { ...live, items };
    // 详情到了后，若该分 P 未做过手动选择，默认全选（与列表默认全选一致）。
    // 用原地改 Set 的方式，只触发被修改 bvid 的行的响应式，而不是整体替换。
    for (const it of items) {
      if (!byBvid.has(it.bvid) || !it.pages.length) continue;
      // applyInspectResult 为未加载项预置了空 Set 占位；此时用户还没有分 P 下拉可操作，
      // 空 Set 一定是占位而非“手动全不选”，可安全覆盖为默认全选。详情加载后不会再回填，
      // 用户此后的手动选择不会被覆盖。
      const sel = itemPages.value[it.index];
      if (!sel || sel.size === 0) {
        itemPages.value[it.index] = new Set(it.pages.map((p) => p.page));
      }
    }
    for (const d of details) itemDetailLoaded.value.add(d.bvid);
  } catch (e) {
    addLog('warn', t('加载列表项详情失败：{error}', { error: String(e) }));
  } finally {
    for (const bvid of pending) itemDetailLoading.value.delete(bvid);
  }
}

// 共享单个 IntersectionObserver：此前每个列表项各建一个实例，几千行时挂载期会
// 集中创建/销毁大量 observer。这里全应用共用一个，用 target→bvid 映射区分来源。
let itemObserver: IntersectionObserver | null = null;
const itemObserverTargets = new Map<Element, string>();
function observerForItems(): IntersectionObserver | null {
  if (itemObserver || typeof IntersectionObserver === 'undefined') return itemObserver;
  itemObserver = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const bvid = itemObserverTargets.get(e.target);
      if (bvid) loadItemDetail(bvid);
      itemObserver?.unobserve(e.target);
      itemObserverTargets.delete(e.target);
    }
  }, { rootMargin: '200px' });
  return itemObserver;
}
/** 组件挂载时登记观察目标；已加载项直接跳过。 */
function observeItemDetail(el: Element, bvid: string) {
  if (!bvid || itemDetailLoaded.value.has(bvid)) return;
  const obs = observerForItems();
  if (!obs) return;
  itemObserverTargets.set(el, bvid);
  obs.observe(el);
}
/** 组件卸载时撤销观察目标。 */
function unobserveItemDetail(el: Element) {
  itemObserver?.unobserve(el);
  itemObserverTargets.delete(el);
}

/** 请求加载某项的详情；同批合并、已加载/加载中跳过。 */
function loadItemDetail(bvid: string) {
  if (!bvid || itemDetailLoaded.value.has(bvid) || itemDetailLoading.value.has(bvid)) return;
  itemDetailQueue.push(bvid);
  if (itemDetailTimer) clearTimeout(itemDetailTimer);
  itemDetailTimer = setTimeout(() => {
    itemDetailTimer = null;
    void flushItemDetails();
  }, 120);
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
  kindMismatch.value = null;
  selectedPages.value = new Set();
  pageQuality.value = {};
  pageCodec.value = {};
  listSelected.value = new Set();
  itemPages.value = {};
  itemQuality.value = {};
  itemCodec.value = {};
  collectionAssets.value = new Set<CollectionAssetKind>(['image', 'video']);
  itemDetailLoaded.value = new Set();
  itemDetailLoading.value = new Set();
  itemDetailQueue = [];
  if (itemDetailTimer) { clearTimeout(itemDetailTimer); itemDetailTimer = null; }
}

/** 重新解析当前内容：复用已解析目标，不改写输入框，也不切换界面阶段。 */
function reparseCurrent() {
  if (!inspectResult.value || !inspectSource.value) return;
  // 重新解析沿用已有结果的真实类型，不重新猜链接、也不改当前页签。
  void doInspect({
    source: inspectSource.value,
    kind: inspectKind.value ?? undefined,
    preserveKind: true,
  });
}

/** 历史标识：视频=BV 号，UP 主=uid:mid，合集=season:index。 */
function historyKey(k: DownloadKind, value: string): string {
  if (k === 'video') return value.match(/BV[0-9A-Za-z]{10}/)?.[0] || value;
  return `${k}:${value}`;
}

/** 把一份解析结果写入界面与各选择态，供首次解析和历史缓存恢复共用。 */
function applyInspectResult(result: InspectResult, preserveKind = false) {
  inspectStage.value = 'result';
  inspectResult.value = result;
  // 自动页签正常解析成功后落到对应的具体页签；历史查看和重新解析保持原页签。
  const sourceKind = (result.kind === 'video' ? 'video' : result.source) as SourceKind;
  if (!preserveKind && kind.value === 'auto') kind.value = sourceKind as DownloadKind;
  inspectKind.value = sourceKind;
  selectedPages.value = new Set();
  pageQuality.value = {};
  pageCodec.value = {};
  listSelected.value = new Set();
  itemPages.value = {};
  itemQuality.value = {};
  itemCodec.value = {};
  // 新一轮结果：作废旧列表项的懒加载状态（历史缓存恢复也走这里）。
  itemDetailLoaded.value = new Set();
  itemDetailLoading.value = new Set();
  itemDetailQueue = [];
  if (itemDetailTimer) { clearTimeout(itemDetailTimer); itemDetailTimer = null; }
  if (result.kind === 'video') {
    // 视频：默认全选所有分 P（与列表模式一致）。
    selectedPages.value = new Set(result.pages.map((p) => p.page));
    for (const p of result.pages) {
      pageQuality.value[p.page] = 'auto';
      pageCodec.value[p.page] = '';
    }
  } else if (result.kind === 'collection') {
    // 装扮收藏集只按资源类型筛选，不走分 P / 清晰度选择。
    collectionAssets.value = new Set<CollectionAssetKind>(['image', 'video']);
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

/**
 * 从链接格式推断类型：只在格式无歧义时返回结果。
 * 纯数字 ID 不猜（UID / season_id / series_id 数值空间重合）；
 * b23.tv 短链在 CLI 侧按兼容逻辑落到视频，这里同样按视频处理。
 */
function detectExpectedKind(input: string): SourceKind | null {
  const s = input.trim();
  if (/^BV[0-9A-Za-z]{10}$/i.test(s) || /^av\d+$/i.test(s)) return 'video';
  if (/^https?:\/\/(?:www\.|m\.)?b23\.tv\//i.test(s)) return 'video';
  try {
    const url = new URL(s);
    const q = url.searchParams;
    const host = url.hostname.toLowerCase();
    const path = url.pathname;
    if (q.has('act_id') || q.has('dlc_act_id')) return 'collection';
    if (/^\/video\/(BV[0-9A-Za-z]{10}|av\d+)(?:[/?#]|$)/i.test(path)) return 'video';
    if (/\/lists\/\d+/.test(path)) return q.get('type')?.toLowerCase() === 'series' ? 'series' : 'season';
    if (host === 'space.bilibili.com' && /^\/\d+/.test(path)) return 'user';
    if (/\/space\/\d+/.test(path)) return 'user';
  } catch {
    /* 不是 URL：纯 BV/av 已在上面处理，其余交由当前页签解析 */
  }
  return null;
}

/**
 * 只在链接格式本身无歧义时给出「可能选错页签」的提示，不替用户决定。
 * 纯数字 ID 一律不猜，继续按当前页签解析，解析不到就是「没找到」。
 */
function detectKindMismatch(input: string, current: SourceKind): { from: SourceKind; to: SourceKind } | null {
  // b23.tv 短链既可能是视频也可能是收藏集，绝不因为它在收藏集页签就提示切换。
  if (/^https?:\/\/(?:www\.|m\.)?b23\.tv\//i.test(input.trim())) return null;
  const expected = detectExpectedKind(input);
  return expected && expected !== current ? { from: current, to: expected } : null;
}

/** 用户确认切换页签后才按正确类型解析；取消则保留原页签与输入，不做任何解析。 */
function confirmKindSwitch() {
  const pending = kindMismatch.value;
  if (!pending) return;
  kindMismatch.value = null;
  kind.value = pending.to;
  inspectKind.value = pending.to;
  void doInspect({ source: pending.source });
}

function cancelKindSwitch() {
  kindMismatch.value = null;
}

function newInspectRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `inspect-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * 非阻塞调用解析命令。
 * Tauri 侧逐行转发 CLI 的 progress/log 事件，这里用它刷新「最后活动时间」：
 * 大合集即使解析几分钟，只要 CLI 持续有活动就不会被判超时；进程真卡住才取消并报错。
 */
async function invokeInspect(target: string, kind: SourceKind, requestId: string): Promise<InspectResult> {
  if (IS_WEB) return invoke<InspectResult>('inspect_video', { target, kind });

  let lastActivity = Date.now();
  let unlisten: UnlistenFn = () => {};
  try {
    unlisten = await listen<InspectLineEvent>('inspect-line', (e) => {
      const p = e.payload;
      if (!p || p.request_id !== requestId || typeof p.line !== 'string') return;
      let event: { type?: string } | null = null;
      try { event = JSON.parse(p.line) as { type?: string }; } catch { return; }
      if (event?.type === 'progress' || event?.type === 'log') lastActivity = Date.now();
    });
  } catch {
    // 事件桥不可用时仍依赖 CLI 自身的网络超时，不阻断解析。
  }

  try {
    return await new Promise<InspectResult>((resolve, reject) => {
      let settled = false;
      let timer: ReturnType<typeof setInterval> | null = null;
      const finish = (fn: (value: any) => void, value: unknown) => {
        if (settled) return;
        settled = true;
        if (timer) clearInterval(timer);
        fn(value);
      };
      timer = setInterval(() => {
        if (Date.now() - lastActivity <= INSPECT_INACTIVITY_MS) return;
        void invoke('cancel_inspect', { request_id: requestId }).catch(() => undefined);
        finish(reject, new Error(t('网络超时')));
      }, 1000);
      invoke<InspectResult>('inspect_video', { target, kind, request_id: requestId })
        .then((result) => finish(resolve, result))
        .catch((error) => finish(reject, error));
    });
  } finally {
    unlisten();
  }
}

/** 解析输入：调用 Tauri 桥（底层是 CLI info --json），三类都走解析式流程。
 *  silent=true 用于历史缓存恢复后的后台刷新：不清空当前界面，数据到了直接覆盖。
 *  source 覆盖本次解析目标（重新解析用），不改动输入框。
 *  kind 显式指定解析类型（历史/重新解析用），不走链接猜测，也不改当前页签。
 *  preserveKind=true 时结果只更新数据，不让「自动」页签跳到具体类型。
 */
async function doInspect(options?: {
  silent?: boolean;
  source?: string;
  kind?: SourceKind;
  preserveKind?: boolean;
}) {
  const value = options?.source?.trim() || target.value.trim();
  if (!value) {
    const label = kind.value === 'auto' ? t('自动识别链接类型')
      : kind.value === 'video' ? t('视频链接或 BV 号')
      : kind.value === 'user' ? t('UP 主链接或 UID')
        : kind.value === 'series' ? t('视频列表链接或 series_id')
          : kind.value === 'collection' ? t('收藏集链接、二维码图片或 act_id:lottery_id')
            : t('合集链接或 season_id');
    return notify(t('请先输入{label}', { label }));
  }
  if (inspecting.value && !options?.silent) return;
  const silent = !!options?.silent;
  // 显式 kind（历史/重新解析）优先；否则「自动」页签按链接格式识别，其他页签以选项卡为准。
  let forcedKind: SourceKind;
  if (options?.kind) {
    forcedKind = options.kind;
  } else if (kind.value === 'auto') {
    const detected = detectExpectedKind(value);
    if (!detected) {
      if (!silent) notify(t('无法自动识别类型，请手动选择选项卡'));
      return;
    }
    forcedKind = detected;
  } else {
    forcedKind = inspectKind.value ?? kind.value;
  }
  // 链接格式与当前类型明显不符时先问用户，不擅自切换；用户取消就保持原状。
  // 历史/重新解析沿用已确定的类型，不再重复询问；真正解析不到仍然报「没找到」。
  const mismatch = silent || options?.kind ? null : detectKindMismatch(value, forcedKind);
  if (mismatch) {
    kindMismatch.value = { ...mismatch, source: value };
    return;
  }
  const seq = ++inspectSeq;
  inspecting.value = true;
  inspectSource.value = value;
  // 不在这里清空 inspectResult / 切回输入阶段：重新解析期间旧结果保持可见，
  // 失败也能留在当前结果页重试。选择态统一由 applyInspectResult 在成功后重置。
  try {
    const result = await invokeInspect(value, forcedKind, newInspectRequestId());
    // 已有更新的解析请求发起时，丢弃旧结果，避免覆盖新界面。
    if (seq !== inspectSeq) return;
    applyInspectResult(result, !!options?.preserveKind);
    if (result.kind === 'video') {
      pushHistory({
        input: value, title: result.title, bvid: result.bvid,
        owner: result.owner, at: Date.now(), kind: 'video', result: JSON.stringify(result),
      });
    } else {
      const k: SourceKind = result.source;
      pushHistory({
        input: value, title: result.name, bvid: historyKey(k, value),
        // 合集 / 视频列表也要带 UP 主昵称；装扮收藏集没有 UP 主，用固定标识。
        owner: result.kind === 'collection' ? t('装扮收藏集') : result.owner,
        at: Date.now(), kind: k, result: JSON.stringify(result),
      });
    }
    addLog('success', t('解析完成：{name}', { name: result.kind === 'video' ? result.title : result.name }));
  } catch (e) {
    if (seq !== inspectSeq) return;
    if (silent) {
      // 后台刷新失败：保留已恢复的缓存界面，仅记日志，不弹错误打断用户。
      addLog('warn', t('后台刷新失败，继续使用缓存数据：{error}', { error: String(e) }));
    } else {
      const raw = String(e);
      const isTimeout = raw.includes('网络超时') || /network timeout|timed out|\btimeout\b/i.test(raw);
      const msg = raw.includes('没找到') ? '没找到' : isTimeout ? t('网络超时') : '解析失败';
      notify(msg);
      addLog('error', t('解析失败：{message}', { message: isTimeout ? `${t('网络超时')}: ${raw}` : raw }));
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
  task.detail = t('正在解析…');
  logs.value = [];
  addLog('info', t('开始下载：{title}', { title: task.title }));
  // GUI 自己负责扫码登录；未登录时 CLI 的 jsonMode ask 会默认选「扫码登录」并挂起轮询，
  // 导致任务一直停在「下载中 0%」。这里显式让 CLI 走游客模式，避免无声等待。
  const cliArgs = user.value.isLogin ? [...args] : [...args, '--guest'];
  return invoke('run_cli', { args: cliArgs, runId: task.id }).catch((e) => {
    running.value = false;
    addLog('error', String(e));
    task.status = 'failed';
    task.detail = String(e);
    notify('启动下载失败');
  });
}

/**
 * 用给定参数发起一次下载（新建任务）。
 * 下载页只负责发起：有任务在跑时新任务进入队列排队，由队列调度器在当前任务结束后接上，
 * 而不是在下载页拦截用户操作。新任务 unshift 到顶部显示，调度时取队列里最早的 queued。
 */
function launchDownload(args: string[], title: string, bvid: string, qualityLabel: string, codecLabelText: string) {
  const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const busy = running.value;
  const task: Task = {
    id, title, bvid, quality: qualityLabel, codec: codecLabelText,
    status: busy ? 'queued' : 'running',
    progress: 0, detail: busy ? t('排队中…') : t('正在解析…'),
    args: [...args], files: [], items: [],
  };
  tasks.value = [task, ...tasks.value];
  if (busy) {
    addLog('info', t('已加入队列：{title}', { title }));
    notify('已加入下载队列');
    return Promise.resolve();
  }
  return startCliForTask(task, args);
}

/**
 * 队列调度器：没有任务在跑时，启动队列里最早的 queued 任务。
 * 由任务结束（done / error / 进程异常退出）处调用；running 标志保证一次只启动一个。
 */
function pumpQueue() {
  if (running.value) return;
  // 新任务 unshift 到数组顶部，最早入队的 queued 在数组末尾 → 倒序取第一个。
  for (let i = tasks.value.length - 1; i >= 0; i--) {
    const t = tasks.value[i];
    if (t.status === 'queued') {
      void startCliForTask(t, t.args);
      return;
    }
  }
}

/** 批量下载：批量栏清晰度/编码 + 勾选的分 P。 */
function startBatchDownload() {
  const info = videoInfo.value;
  if (!info) return notify('请先解析视频');
  const pages = effectiveSelected();
  if (!pages.length) return notify('请选择视频');

  const args: string[] = ['video', info.bvid, '-p', pages.join(',')];
  if (batchQuality.value !== 'auto') args.push('-q', batchQuality.value);
  if (codecOrder.value.length) args.push('-dc', ...codecOrder.value);
  args.push('--concurrency', String(concurrency.value));
  if (force.value) args.push('-f');
  const qlabel = batchQuality.value === 'auto' ? t('自动最高') : batchQuality.value.toUpperCase();
  launchDownload(args, info.title, info.bvid, qlabel, codecOrderLabel.value);
}

/** 单个分 P 下载：用该 P 下拉里选的清晰度/编码覆盖全局值。 */
function startPageDownload(p: PageInspection) {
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
  const qlabel = q ? qualityLabelFor(q) : t('自动最高');
  launchDownload(args, `${info.title} · P${p.page}`, info.bvid, qlabel, codecs.map((c) => c.toUpperCase()).join(' → '));
}

/** 列表项（UP 主/合集）批量下载：勾选的项 + 每项的选中分 P → CLI -p 语法。 */
function startListBatchDownload() {
  const info = listInfo.value;
  if (!info) return notify('请先解析');
  const chosen = listSelectionSpec();
  if (!chosen && listSelected.value.size === 0) return notify('请选择视频');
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

  const qlabel = batchQuality.value === 'auto' ? t('自动最高') : batchQuality.value.toUpperCase();
  launchDownload(args, info.name, historyKey(info.source as DownloadKind, source), qlabel, codecOrderLabel.value);
}

/** 装扮收藏集：图片 / 无水印动画 / 水印动画是 CDN 直链，不需要清晰度与编码选择。 */
function startCollectionDownload() {
  const info = collectionInfo.value;
  if (!info) return notify('请先解析装扮收藏集');
  const source = inspectSource.value;
  if (!source) return notify('请先解析装扮收藏集');
  const assets = [...collectionAssets.value];
  if (!assets.length) return notify('请至少选择一种资源类型');

  const args: string[] = ['collection', source, '--assets', assets.join(',')];
  args.push('--concurrency', String(concurrency.value));
  if (force.value) args.push('-f');
  const label = assets.map((a) => t(a === 'image' ? '图片' : a === 'video' ? '动画' : '水印动画')).join(' + ');
  launchDownload(
    args,
    info.name,
    `collection:${info.actId}:${info.lotteryId}`,
    t('原画质'),
    label,
  );
}

function toggleCollectionAsset(kind: CollectionAssetKind) {
  const next = new Set(collectionAssets.value);
  next.has(kind) ? next.delete(kind) : next.add(kind);
  collectionAssets.value = next;
}

/** 选择本地二维码图片：先解出里面的分享链接，填回输入框并直接发起解析。 */
async function chooseCollectionQr() {
  try {
    const file = await invoke<string | null>('choose_image_file');
    if (!file) return;
    const link = await invoke<string>('decode_collection_qr', { path: file });
    target.value = link;
    addLog('info', t('二维码已解码：{link}', { link }));
    await doInspect({ source: link });
  } catch (e) {
    const msg = String(e);
    notify('二维码解析失败');
    addLog('error', t('二维码解析失败：{message}', { message: msg }));
  }
}

/** 下载单个列表项：按该项选中的分 P，走单 BV 命令（序号即分 P 号）。 */
function startItemDownload(index: number) {
  const info = listInfo.value;
  const item = info?.items.find((it) => it.index === index);
  if (!info || !item) return;
  const sel = [...(itemPages.value[index] || new Set<number>())].sort((a, b) => a - b);
  // 分 P 未加载（pages 为空）：不传 -p，由 CLI 按 bvid 解析并下载全部分 P。
  const allPagesUnloaded = !item.pages.length;
  if (!sel.length && !allPagesUnloaded) return notify('该项未选择分 P');

  // 单项下载用该项自己的清晰度/编码；编码为空表示沿用批量编码顺序。
  const q = itemQuality.value[index] && itemQuality.value[index] !== 'auto' ? itemQuality.value[index] : '';
  const single = itemCodec.value[index];
  const codecs: Codec[] = single ? [single] : [...codecOrder.value];

  const args: string[] = ['video', item.bvid];
  if (!allPagesUnloaded) args.push('-p', sel.join(','));
  if (q) args.push('-q', q);
  if (codecs.length) args.push('-dc', ...codecs);
  args.push('--concurrency', String(concurrency.value));
  if (force.value) args.push('-f');
  const qlabel = q ? qualityLabelFor(q) : t('自动最高');
  launchDownload(args, item.title, item.bvid, qlabel, codecs.map((c) => c.toUpperCase()).join(' → '));
}

// 注意：下载页只负责发起，"停止/取消当前下载"属于任务队列管理职责，
// 由队列页的 pauseTask（→ cancel_cli）统一处理，下载页不再提供 stopDownload。

// ---------------------------------------------------------------------------
// 任务队列控制：暂停 / 继续 / 重新下载 / 删除（含批量）。
// 一次只跑一个 CLI 进程，暂停即终止当前进程；断点续传由内核保留分片实现。
// ---------------------------------------------------------------------------
/** 暂停任务：仅当前运行中的任务需要终止进程；排队任务直接改状态。 */
async function pauseTask(id: string) {
  const task = tasks.value.find((t) => t.id === id);
  if (!task || (task.status !== 'running' && task.status !== 'connecting' && task.status !== 'queued')) return;
  if ((task.status === 'running' || task.status === 'connecting') && activeRunId.value === id) {
    // 先清 activeRunId，让随后到达的 cli-done 事件被忽略，避免覆盖 paused 状态。
    activeRunId.value = '';
    try {
      await invoke('cancel_cli');
    } catch (e) {
      addLog('warn', t('暂停时取消进程失败：{error}', { error: String(e) }));
    }
    running.value = false;
  }
  task.status = 'paused';
  task.detail = t('已暂停（可续传）');
  for (const row of task.items) if (row.status === 'running' || row.status === 'connecting' || row.status === 'queued') row.status = 'paused';
  notify('已暂停');
  // 暂停的是当前运行任务时进程已取消，队列里的下一个任务接上。
  pumpQueue();
}

/** 继续任务：用原始参数重启 CLI，内核从分片断点接着下。 */
async function resumeTask(id: string) {
  const task = tasks.value.find((t) => t.id === id);
  if (!task || task.status !== 'paused') return;
  for (const row of task.items) if (row.status === 'paused') row.status = 'queued';
  if (running.value) {
    // 有其他任务在跑：排队等待调度器接上，而不是拒绝用户。
    task.status = 'queued';
    task.detail = t('排队中…');
    notify('已加入下载队列');
    return;
  }
  await startCliForTask(task, task.args);
}

/** 重新下载：加 -f 强制覆盖，从头下载。 */
async function redownloadTask(id: string) {
  const task = tasks.value.find((t) => t.id === id);
  if (!task) return;
  const isActive = running.value && activeRunId.value === id;
  if (isActive) {
    activeRunId.value = '';
    await invoke('cancel_cli').catch(() => {});
    running.value = false;
  }
  const args = task.args.includes('-f') ? [...task.args] : [...task.args, '-f'];
  task.args = args;
  task.progress = 0;
  task.files = [];
  task.items = []; // 重新下载时由新的 plan 事件重建清单
  if (running.value) {
    // 其他任务在跑：排队等待，不打断当前下载。
    task.status = 'queued';
    task.detail = t('排队中…');
    notify('已加入下载队列');
    return;
  }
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
        if (n > 0) notify(t('已删除 {count} 个文件', { count: n }));
      } catch (e) {
        addLog('warn', t('删除文件失败：{error}', { error: String(e) }));
      }
    }
  }
  // 半截子分片一律清理（只在没有其它运行中任务时安全）。
  if (!running.value) {
    try { await invoke('clean_partial_files'); } catch { /* ignore */ }
  }
  // 从内存移除（deep watch 不再触发 upsert），再删数据库记录。
  tasks.value = tasks.value.filter((t) => !ids.includes(t.id));
  // 删除的是当前运行任务时进程已取消，队列里的下一个任务接上。
  pumpQueue();
  try {
    await invoke('delete_download_tasks', { ids });
    notify(t('已删除 {count} 个任务', { count: removing.length }));
  } catch (e) {
    addLog('error', t('删除任务失败：{error}', { error: String(e) }));
    notify('删除任务失败');
  }
}

function markTask(message: string) {
  const active = tasks.value.find((t) => t.id === activeRunId.value);
  if (!active) return;
  if (message.includes('清晰度') || message.includes('quality')) {
    const m = message.match(/(\d{3,4}x\d{3,4})/);
    if (m) active.detail = t('已选流 {value}', { value: m[1] });
  } else if (message.includes('完成：成功') || message.includes('succeeded')) {
    active.status = 'done';
    active.progress = 100;
    active.detail = t('已完成');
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
        bvid: it.bvid, page: it.page, title: it.title,
        videoTitle: it.videoTitle || '', part: it.part || '', pic: it.pic,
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
    // 单个文件的进度事件。stage=connect 表示已开始解析/连接但还没字节进度：
    // 标为 connecting（连接中），与真正排队（queued）区分开；其余 stage 带字节进度则标 running。
    const task = tasks.value.find((t) => t.id === activeRunId.value);
    if (task && typeof ev.percent === 'number') {
      const row = task.items.find((it) => it.bvid === ev.bvid && it.page === ev.page && it.file === ev.file)
        || task.items.find((it) => it.file === ev.file);
      if (row) {
        const pct = Math.max(0, Math.min(100, Math.round(ev.percent)));
        if (ev.stage === 'connect') {
          if (row.status === 'queued') {
            row.status = 'connecting';
            row.stage = 'connect';
          }
        } else {
          // 真实字节进度：connect 事件 percent=0，不能覆盖已有进度。
          if (pct > 0 || ev.stage) row.progress = pct;
          if (ev.stage) row.stage = ev.stage;
          if (row.status === 'queued' || row.status === 'connecting') row.status = 'running';
        }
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
      task.detail = ev.label ? t('正在处理 {current}/{total}', { current: ev.current ?? 0, total: ev.total ?? 0 }) : `${task.progress}%`;
    }
  } else if (ev.type === 'error') {
    addLog('error', ev.message || t('未知'));
    running.value = false;
    const task = tasks.value.find((t) => t.id === activeRunId.value);
    if (task) {
      task.status = 'failed';
      task.detail = ev.message || t('下载失败');
      for (const row of task.items) if (row.status === 'queued' || row.status === 'connecting' || row.status === 'running') row.status = 'failed';
    }
    activeRunId.value = '';
    pumpQueue();
  } else if (ev.type === 'done') {
    running.value = false;
    // 只结束当前 runId 对应的任务（一次只跑一个 CLI 进程），避免把排队/历史任务误标完成。
    const active = tasks.value.find((t) => t.id === activeRunId.value);
    if (active) {
      active.status = 'done';
      active.progress = 100;
      active.detail = t('已完成');
      for (const row of active.items) if (row.status !== 'failed') { row.status = 'done'; row.progress = 100; }
      if (Array.isArray(ev.files)) active.files = ev.files;
      if (typeof ev.dir === 'string' && ev.dir) active.dir = ev.dir;
      notifyDownloadComplete(active.title || t('下载'));
    }
    activeRunId.value = '';
    addLog('success', t('已完成'));
    pumpQueue();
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

/** GUI 配置字段统一在这里落地；旧版 config.json 里的外观字段由 loadGuiConfig 迁移。 */
function applyGuiConfig(cfg: Record<string, any>) {
  if (cfg.themeMode === 'system' || cfg.themeMode === 'dark' || cfg.themeMode === 'light') {
    themeMode.value = cfg.themeMode;
  }
  if (cfg.accentMode === 'system' || cfg.accentMode === 'custom') accentMode.value = cfg.accentMode;
  if (isHexColor(cfg.accentColor)) customAccent.value = cfg.accentColor.toLowerCase();
  if (Array.isArray(cfg.recentAccents)) {
    recentAccents.value = cfg.recentAccents.filter(isHexColor).slice(0, MAX_RECENT_ACCENTS).map((c: string) => c.toLowerCase());
  }
  setLocalePref(cfg.language);
}

async function loadGuiConfig() {
  if (IS_WEB) {
    applyLocalAppearance(readLocalAppearance());
    return;
  }
  try {
    const cfg = await invoke<Record<string, any>>('read_gui_config');
    guiConfigRaw.value = cfg ?? {};
    // 兼容旧版本：外观偏好曾写在 config.json 顶层，首次读到时搬进 config.gui.json。
    const legacy = configRaw.value;
    let migrated = false;
    for (const key of ['themeMode', 'accentMode', 'accentColor', 'recentAccents'] as const) {
      if (guiConfigRaw.value[key] === undefined && legacy[key] !== undefined) {
        guiConfigRaw.value[key] = legacy[key];
        migrated = true;
      }
    }
    applyGuiConfig(guiConfigRaw.value);
    if (migrated) await invoke('save_gui_config', { value: guiConfigRaw.value });
  } catch (e) {
    addLog('warn', t('读取 GUI 配置失败：{error}', { error: String(e) }));
  }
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
    // 桌面端启动时一律以「Web 远程关闭」为初始状态，不恢复上次的勾选；
    // 账户、端口等设置仍照常读取，用户可在设置页手动重新开启。
    if (IS_WEB && typeof cfg.webRemote === 'boolean') webRemote.value = cfg.webRemote;
    else if (!IS_WEB) webRemote.value = false;
    if (typeof cfg.webPort === 'number') webRemotePort.value = cfg.webPort;
    if (typeof cfg.webUsername === 'string' && cfg.webUsername.trim()) webRemoteUsername.value = cfg.webUsername;
    webRemoteHasPassword.value = typeof cfg.webPasswordHash === 'string' && !!cfg.webPasswordHash;

    // 外观偏好在 loadGuiConfig() 中处理；Web 仍读浏览器 localStorage。
    if (IS_WEB) applyLocalAppearance(readLocalAppearance());
  } catch (e) {
    addLog('warn', t('读取配置失败：{error}', { error: String(e) }));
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
  };
  // GUI 专属偏好写入独立文件，config.json 只保留 CLI 与下载设置。
  for (const key of ['themeMode', 'accentMode', 'accentColor', 'recentAccents'] as const) delete next[key];
  const guiValue: Record<string, unknown> = {
    ...guiConfigRaw.value,
    language: localePreference.value,
    themeMode: themeMode.value,
    accentMode: accentMode.value,
    accentColor: customAccent.value,
    recentAccents: [...recentAccents.value],
  };
  if (IS_WEB) {
    // Web 远程不把浏览器偏好写回远程主机，只存当前浏览器。
    writeLocalAppearance({
      themeMode: themeMode.value,
      customAccent: customAccent.value,
      recentAccents: [...recentAccents.value],
      language: localePreference.value,
    });
  }
  try {
    if (!IS_WEB) {
      await invoke('save_gui_config', { value: guiValue });
      guiConfigRaw.value = guiValue;
    }
    await invoke('save_config', { value: next });
    configRaw.value = next;
    if (!silent) {
      notify('设置已保存');
      addLog('success', IS_WEB ? '设置已保存，外观偏好存于当前浏览器' : '设置已写入 data/config.json');
    }
  } catch (e) {
    if (!silent) notify('保存失败');
    addLog('error', String(e));
  }
}

interface WebRemoteStatus {
  enabled: boolean;
  port: number;
  username: string;
  hasPassword: boolean;
  credentialsRemoved?: number;
}

async function loadWebRemoteStatus() {
  try {
    const status = await invoke<WebRemoteStatus>('web_remote_status');
    // 桌面端每次启动都视为关闭，不把 config.json 里上次的勾选带进界面。
    webRemote.value = IS_WEB ? status.enabled : false;
    webRemotePort.value = status.port;
    webRemoteUsername.value = status.username;
    webRemoteHasPassword.value = status.hasPassword;
  } catch (e) {
    addLog('warn', t('读取 Web 远程设置失败：{error}', { error: String(e) }));
  }
}

/// 恢复到未设置 Web 用户名密码的状态：删除登录账户与全部通行密钥。
/// Tauri 侧会同时停止后台远程服务；Web 侧会清空会话，用户回到首次设置门禁。
async function resetWebRemote(): Promise<boolean> {
  try {
    const status = await invoke<WebRemoteStatus>('web_remote_reset');
    webRemote.value = false;
    webRemotePort.value = status.port;
    webRemoteUsername.value = '';
    webRemotePassword.value = '';
    webRemotePasswordConfirm.value = '';
    webRemoteHasPassword.value = false;
    if (!IS_WEB) {
      await invoke('web_remote_stop').catch(() => undefined);
    }
    notify('已重置 Web 远程账户与全部通行密钥');
    addLog('success', t('Web 远程已恢复为未设置状态，清除 {count} 个通行密钥', { count: status.credentialsRemoved ?? 0 }));
    return true;
  } catch (e) {
    notify('重置 Web 远程失败');
    addLog('error', t('重置 Web 远程失败：{error}', { error: String(e) }));
    return false;
  }
}

/// Web 远程开关：立即启动/停止服务并持久化开关状态，与「保存远程设置」解耦。
async function toggleWebRemote(enabled: boolean) {
  if (enabled && (!webRemoteUsername.value.trim() || !webRemoteHasPassword.value)) {
    webRemote.value = false;
    notify('请先设置远程用户名和密码，再开启 Web 远程');
    return;
  }
  try {
    const status = await invoke<WebRemoteStatus>('web_remote_set_enabled', { enabled });
    webRemote.value = status.enabled;
    notify(enabled ? 'Web 远程已开启' : 'Web 远程已关闭');
    addLog('success', enabled ? t('Web 远程已开启') : t('Web 远程已关闭'));
  } catch (e) {
    webRemote.value = !enabled;
    notify(enabled ? '开启 Web 远程失败' : '关闭 Web 远程失败');
    addLog('error', t('切换 Web 远程失败：{error}', { error: String(e) }));
  }
}

/// 仅保存远程账户与端口配置；是否开启远程由开关独立控制。
async function saveWebRemote() {
  // 用户名为空即显式重置；弹框确认由设置页负责。
  if (!webRemoteUsername.value.trim()) {
    await resetWebRemote();
    return;
  }
  if (webRemotePassword.value) {
    if (webRemotePassword.value.length < 6) {
      notify('密码至少 6 位，且不能全是数字');
      return;
    }
    if (/^\d+$/.test(webRemotePassword.value)) {
      notify('密码不能全是数字');
      return;
    }
    if (webRemotePassword.value !== webRemotePasswordConfirm.value) {
      notify('两次输入的密码不一致');
      return;
    }
  }
  try {
    const status = await invoke<WebRemoteStatus>('web_remote_save_config', {
      port: webRemotePort.value,
      username: webRemoteUsername.value.trim(),
      password: webRemotePassword.value,
    });
    webRemote.value = status.enabled;
    webRemotePort.value = status.port;
    webRemoteUsername.value = status.username;
    webRemoteHasPassword.value = status.hasPassword;
    webRemotePassword.value = '';
    webRemotePasswordConfirm.value = '';
    notify('远程设置已保存');
    addLog('success', t('远程设置已保存，端口 {port}', { port: status.port }));
  } catch (e) {
    notify('保存远程设置失败');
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
  uiFrozenCount.value += 1;
  try {
    const picked = await invoke<string | null>('choose_download_dir');
    if (!picked) return; // 用户取消
    downloadDir.value = picked;
    notify('下载目录已更新');
  } catch (e) {
    notify('当前环境无法选择文件夹');
    addLog('warn', t('选择下载目录失败：{error}', { error: String(e) }));
  } finally {
    uiFrozenCount.value = Math.max(0, uiFrozenCount.value - 1);
  }
}

/** 把当前明暗/强调色一次性同步到 CSS 变量、Fluent token 与窗口标题栏。 */
function applyAppearance() {
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light';
  applyAccentVars(accentColors.value);
  applyFluentTheme(dark.value, accentColors.value);
  // 仅桌面端覆盖窗口标题栏；Web 端外观完全由浏览器 CSS 变量驱动，不调用窗口 API。
  if (!IS_WEB) {
    // 跟随系统时也显式传当前明暗：Windows 的「系统模式」和「应用模式」是两个开关，
    // 交给 Tauri 的 null 会跟系统模式，与应用实际采用的 AppsUseLightTheme 不一致。
    void win.setTheme(dark.value ? 'dark' : 'light').catch(() => {
      // 浏览器预览模式下忽略
    });
    // Windows 的窗口材质需要跟随明暗主题重调（mica 换 dark 参数 / acrylic 换色调）；
    // macOS 的 under-window 自动跟随系统外观，Linux/鸿蒙无材质。
    if (OS_PLATFORM === 'windows') {
      void invoke('apply_window_material', { dark: dark.value }).catch(() => {});
    }
  }
}

watch([dark, accentColors], applyAppearance);

/** 外观改动即时生效并静默写盘，不必等用户点「保存设置」。 */
function setThemeMode(mode: ThemeMode) {
  themeMode.value = mode;
  // 刚从手动切回「跟随系统」时立刻对齐一次，避免等下一个轮询周期。
  if (mode === 'system') void refreshSystemAppearance();
  void saveSettings({ silent: true });
}

/** GUI 语言即时生效并静默写入 config.gui.json（Web 存当前浏览器）。 */
function setGuiLocale(value: GuiLocalePref) {
  setLocalePref(value);
  void saveSettings({ silent: true });
}

function setAccentMode(mode: AccentMode) {
  accentMode.value = mode;
  if (mode === 'system') void refreshSystemAppearance();
  void saveSettings({ silent: true });
}

/** 选色板色或自定义色：自动切到手动模式，并更新「最近使用的颜色」。 */
function chooseAccent(hex: string) {
  if (!isHexColor(hex)) return;
  const value = hex.toLowerCase();
  accentMode.value = 'custom';
  customAccent.value = value;
  recentAccents.value = [value, ...recentAccents.value.filter((c) => c !== value)].slice(0, MAX_RECENT_ACCENTS);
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

/** 读取 Windows 当前强调色（Explorer\Accent 的 AccentColorMenu，DWM 兜底）。Web 端主题色只来自浏览器。 */
async function refreshSystemAccent() {
  if (IS_WEB) return;
  try {
    const hex = await invoke<string | null>('system_accent_color');
    if (isHexColor(hex)) systemAccent.value = hex.toLowerCase();
  } catch {
    // 浏览器预览没有 Tauri 命令，保留默认蓝。
  }
}

/**
 * 刷新「跟随系统」依赖的两项系统状态。
 *
 * Windows 上不能只靠 prefers-color-scheme：WebView2 跟的是「系统模式」，而 Windows
 * 还有独立的「默认应用模式」开关（AppsUseLightTheme）。应用主题以应用模式为准，
 * 由 Rust 直接读注册表；Web / macOS / Linux 仍用 matchMedia。
 */
async function refreshSystemAppearance() {
  if (IS_WEB) return;
  if (OS_PLATFORM === 'windows') {
    try {
      const darkNow = await invoke<boolean | null>('system_theme_dark');
      if (typeof darkNow === 'boolean') systemDark.value = darkNow;
    } catch {
      // 命令不可用时保留 matchMedia 的结果。
    }
  }
  await refreshSystemAccent();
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
    const restored: Task[] = rows.map((r) => ({
      ...r,
      args: Array.isArray(r.args) ? r.args : parseJsonArray(r.args),
      files: Array.isArray(r.files) ? r.files : parseJsonArray(r.files),
      items: (Array.isArray(r.items) ? r.items as Task['items'] : parseJsonItems(r.items))
        .map((it) => ({ ...it, taskId: r.id })), // 旧库无 taskId，按所属任务补齐
    }));
    // 归一化残留的 running/connecting/queued 由 reconcileRunningState 统一处理：桌面端进程随窗
    // 口重启而消失，Web 端进程在服务端独立存活，刷新页面不能把在跑的任务改成暂停。
    tasks.value = restored;
  } catch (e) {
    addLog('warn', t('读取下载队列失败：{error}', { error: String(e) }));
  }
  queueLoaded = true;
}

/**
 * 校准残留的运行状态。
 * - Web：下载进程在服务端独立存活，刷新页面不应把它当成暂停。先从服务端拿当前
 *   run_id，恢复 activeRunId/running；其余确实没有进程在跑的残留任务才归一化。
 * - 桌面端：进程随窗口退出而终止，所有残留 running/connecting/queued 一律归一化成 paused。
 */
async function reconcileRunningState() {
  let liveRunId = '';
  if (IS_WEB) {
    try {
      const status = await invoke<{ runId: string; running: boolean }>('cli_status');
      if (status.running && status.runId) liveRunId = status.runId;
    } catch {
      // 服务端未实现或暂不可用：按无进程处理，归一化残留任务。
    }
  }
  const hasLiveTask = liveRunId && tasks.value.some((t) => t.id === liveRunId && (t.status === 'running' || t.status === 'connecting'));
  if (hasLiveTask) {
    activeRunId.value = liveRunId;
    running.value = true;
  }
  for (const t of tasks.value) {
    if (t.id === liveRunId && hasLiveTask) continue; // 服务端仍在跑，保持原样
    if (t.status === 'running' || t.status === 'connecting' || t.status === 'queued') {
      t.status = 'paused';
      t.detail = '已暂停（可续传）';
      for (const row of t.items) {
        if (row.status === 'running' || row.status === 'connecting' || row.status === 'queued') row.status = 'paused';
      }
    }
  }
  if (hasLiveTask) addLog('info', '已恢复进行中的下载任务');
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
        videoTitle: String(x.videoTitle || ''),
        part: String(x.part || ''),
        pic: String(x.pic || ''),
        file: String(x.file || ''),
        relPath: String(x.relPath || x.file || ''),
        owner: String(x.owner || ''),
        source: (['video', 'user', 'season', 'series', 'collection'].includes(String(x.source))
          ? x.source : 'video') as Task['items'][number]['source'],
        collectionName: String(x.collectionName || ''),
        collectionKind: (['user', 'season', 'series', 'collection'].includes(String(x.collectionKind))
          ? x.collectionKind : '') as Task['items'][number]['collectionKind'],
        index: Number(x.index) || 0,
        taskId: String(x.taskId || ''),
        status: (['running', 'connecting', 'queued', 'done', 'failed', 'paused'].includes(String(x.status))
          ? x.status : 'queued') as Task['items'][number]['status'],
        progress: typeof x.progress === 'number' ? Math.max(0, Math.min(100, x.progress)) : 0,
        stage: (['connect', 'video', 'audio', 'merge'].includes(String(x.stage))
          ? x.stage : undefined) as Task['items'][number]['stage'],
      }));
  } catch {
    return [];
  }
}

async function clearQueue() {
  const keep = tasks.value.filter((t) => t.status === 'running' || t.status === 'connecting');
  const keepIds = keep.map((t) => t.id);
  try {
    // Tauri v2 命令参数在 JS 侧必须用 camelCase（Rust 的 keep_ids → keepIds）。
    await invoke('clear_download_queue', { keepIds });
    // 命令成功后才更新内存，避免失败时前端已清空、数据库却没删。
    tasks.value = keep;
    notify('已清空队列');
  } catch (e) {
    addLog('warn', t('清空队列失败：{error}', { error: String(e) }));
    notify('清空队列失败');
  }
}

// ---------------------------------------------------------------------------
// 生命周期：由 App.vue 调用
// ---------------------------------------------------------------------------
async function init() {
  // 重新初始化（Web 会话过期后再次登录）时先清掉旧监听，避免重复注册。
  unlistens.forEach((fn) => fn && fn());
  unlistens = [];
  // 关闭监听先注册：即使后续数据加载卡住/失败，窗口关闭按钮仍能正常工作。
  const closeUnlisten = await listen('close-requested', requestClose);
  unlistens.push(closeUnlisten);
  systemThemeQuery = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null;
  // Windows 上以 Rust 读到的「应用模式」为准；matchMedia 跟的是另一个「系统模式」
  // 开关，若继续监听它的 change，切换系统模式时会把应用主题改回去。
  if (systemThemeQuery) {
    // 先给一个初始值；Windows 随后会被 Rust 读到的应用模式覆盖，仅作命令失败时的兜底。
    onSystemThemeChange(systemThemeQuery);
    if (IS_WEB || OS_PLATFORM !== 'windows') {
      systemThemeQuery.addEventListener?.('change', onSystemThemeChange);
    }
  }
  // 回到窗口时复查系统明暗/强调色；Windows 的注册表变化不会可靠触发
  // prefers-color-scheme 事件，因此再加一个低频轮询，仅在跟随系统/自动时读取。
  if (!IS_WEB) {
    window.addEventListener('focus', refreshSystemAppearance);
    if (systemAppearanceTimer) window.clearInterval(systemAppearanceTimer);
    systemAppearanceTimer = window.setInterval(() => {
      if (themeMode.value === 'system' || (supportsAccent.value && accentMode.value === 'system')) {
        void refreshSystemAppearance();
      }
    }, 2000);
  }
  // 先确定本平台是否支持「自动」主题色（Linux 按桌面环境判定），再读配置，
  // loadConfig / effectiveAccent 才能把不支持的平台的 accentMode=system 分流到手动。
  if (!IS_WEB) {
    try {
      supportsAccent.value = await invoke<boolean>('supports_system_accent');
    } catch {
      supportsAccent.value = OS_PLATFORM === 'windows' || OS_PLATFORM === 'macos';
    }
    try {
      nativeDecorations.value = await invoke<boolean>('use_native_decorations');
    } catch {
      // 旧版 CLI/Web 服务没有该命令，保留按平台推断的默认值。
    }
  }
  await Promise.all([
    loadHistory(), loadQueue(), refreshLoginState(), refreshMaxCache(),
    ...(IS_WEB ? [] : [refreshSystemAppearance()]),
  ]);
  await reconcileRunningState();
  await loadConfig();
  await loadGuiConfig();
  await loadWebRemoteStatus();
  if (!IS_WEB) {
    // Tauri 启动时 Web 服务一律默认关闭：不再按上次配置自动拉起，
    // 同时把关闭状态写回 config.json，保证开关显示与实际状态一致。
    try {
      const status = await invoke<WebRemoteStatus>('web_remote_set_enabled', { enabled: false });
      webRemote.value = status?.enabled === true;
    } catch (e) {
      webRemote.value = false;
      addLog('warn', t('启动时关闭 Web 远程失败：{error}', { error: String(e) }));
    }
    // 同步内存配置，避免后续 saveSettings 用旧的 webRemote=true 覆盖落盘结果。
    if (configRaw.value && typeof configRaw.value === 'object') configRaw.value.webRemote = false;
  }
  applyAppearance();
  await checkExpiredCredentials(); // 凭据失效则提醒重新登录（nav 实测为准；放在外观应用后避免弹窗闪一下）
  const lineUnlisten = await listen<{ run_id: string; line: string }>('cli-line', (e) => {
    if (e.payload.run_id !== activeRunId.value) return;
    handleCliLine(e.payload.line);
  });
  const doneUnlisten = await listen<{ run_id: string; code: number }>('cli-done', (e) => {
    if (e.payload.run_id !== activeRunId.value) return;
    // 进程异常退出但没有发 error 事件时，不能让任务永远停在「下载中」。
    if (e.payload.code !== 0) {
      const task = tasks.value.find((t) => t.id === e.payload.run_id);
      if (task && (task.status === 'running' || task.status === 'connecting')) {
        task.status = 'failed';
        task.detail = t('下载失败（进程退出码 {code}）', { code: e.payload.code });
        for (const row of task.items) if (row.status === 'queued' || row.status === 'connecting' || row.status === 'running') row.status = 'failed';
      }
      notify('下载失败，请查看日志');
    }
    running.value = false;
    activeRunId.value = '';
    pumpQueue();
  });
  unlistens.push(lineUnlisten, doneUnlisten);
  try {
    maximized.value = await win.isMaximized();
  } catch {
    maximized.value = false;
  }
}

function dispose() {
  unlistens.forEach((fn) => fn && fn());
  unlistens = [];
  stopQrPolling();
  systemThemeQuery?.removeEventListener?.('change', onSystemThemeChange);
  window.removeEventListener('focus', refreshSystemAppearance);
  if (systemAppearanceTimer) {
    window.clearInterval(systemAppearanceTimer);
    systemAppearanceTimer = undefined;
  }
  if (toastTimer) window.clearTimeout(toastTimer);
}

// ---------------------------------------------------------------------------
// 单例导出
// ---------------------------------------------------------------------------
const state = {
  // 状态
  nav, dark, themeMode, accentMode, customAccent, recentAccents, effectiveAccent,
  systemAccent, supportsAccent, maximized, nativeDecorations, target, kind, quality, concurrency, cacheMB, maxCacheMB,
  force, allPages, downloadDir, namingTemplate, multiPageDirTemplate, collectionDirTemplate,
  running, logs, toast, activeRunId, configRaw, guiConfigRaw, localePreference,
  webRemote, webRemotePort, webRemoteUsername, webRemotePassword, webRemotePasswordConfirm, webRemoteHasPassword,
  user, loginDialogOpen, qr, modalOpen, openModal, closeModal, uiFrozen,
  confirmOpen, confirmTaskIds, confirmRowCount, alsoDeleteFiles, askDelete, confirmDelete,
  closeConfirmOpen, requestClose, doShutdown,
  inspecting, inspectStage, inspectResult, inspectSource, inspectKind,
  selectedPages, pageQuality, pageCodec, batchQuality,
  listSelected, itemPages, itemQuality, itemCodec, collectionAssets, codecOrder, history, tasks,
  itemDetailLoading, itemDetailLoaded,
  // 计算属性
  showResult, cacheInvalid, isVideo, videoInfo, listInfo, collectionInfo, activeCount, doneCount, overall, codecOrderLabel,
  accentColors,
  // 方法
  notify, addLog, qualityLabelFor, qualityOptionsFor, qualityOptionsForItem,
  codecLabelFor, codecOptionsFor, codecOptionsForItem, fmtDuration, formatTime,
  loadHistory, pushHistory, deleteHistory, clearHistory, useHistory,
  refreshLoginState, checkExpiredCredentials, openUserSpace, logout, openVideoFile, showInFolder, openLoginDialog, closeLoginDialog, refreshQr,
  togglePage, isAllPagesSelected, toggleAllPages, effectiveSelected,
  toggleListItem, isAllListItemsSelected, toggleAllListItems, isItemAllPages, toggleItemAllPages, toggleItemPage, listSelectionSpec,
  loadItemDetail, observeItemDetail, unobserveItemDetail,
  switchKind, resetInspect, reparseCurrent, doInspect, historyKey,
  kindMismatch, confirmKindSwitch, cancelKindSwitch,
  launchDownload, startBatchDownload, startPageDownload, startListBatchDownload, startItemDownload,
  startCollectionDownload, toggleCollectionAsset, chooseCollectionQr,
  pauseTask, resumeTask, redownloadTask, deleteTasks,
  markTask, handleCliLine, loadConfig, changeDownloadDir,
  setThemeMode, setAccentMode, setGuiLocale, chooseAccent, refreshSystemAccent, refreshMaxCache, windowAction,
  loadWebRemoteStatus, saveWebRemote, resetWebRemote, toggleWebRemote,
  loadQueue, clearQueue,
  init, dispose,
};

export function useAppState() {
  return state;
}
