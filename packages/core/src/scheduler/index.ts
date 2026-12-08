import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import { BiliApi, VideoInfo, PlayUrlInfo } from '../bili/api';
import { cookieHeader, UA, request } from '../bili/client';
import { Config, Reporter, TaskState, VideoRef } from '../types';
import { TMP_DIR, STATE_FILE, ensureLayout } from '../paths';
import { renderName, renderCollectionDir, renderMultiPageDir } from './naming';
import {
  parseSelection, selectedIndices, pagesForIndex, selectionPreview,
} from './selection';
import { loadNative } from '../engine';
import { loadCookies } from '../auth';
import {
  parseQuality, qualityCandidates, qualityLabel, QUALITY_MAIN_QN,
} from '../quality';
import { codecLabel, parseCodecs } from '../codec';
import { MemoryDownloadCache, formatCacheMB } from '../cache';

function loadState(): Record<string, TaskState> {
  ensureLayout();
  if (!fs.existsSync(STATE_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function saveState(states: Record<string, TaskState>): void {
  ensureLayout();
  fs.writeFileSync(STATE_FILE, JSON.stringify(states, null, 2), 'utf8');
}

/**
 * 计算某个任务的目标子目录。
 * - 来自合集/用户/系列：{下载根}/{collectionDirTemplate}
 * - 单 BV 多 P：{下载根}/{multiPageDirTemplate}
 * - 单 BV 单 P：下载根目录
 */
export function resolveTargetDir(
  cfg: Config,
  ref: VideoRef,
  info: import('../bili/api').VideoInfo,
  downdir: string
): string {
  if (ref.collection) {
    return path.join(downdir, renderCollectionDir(cfg, ref.collection));
  }
  if (info.pages.length > 1) {
    return path.join(downdir, renderMultiPageDir(cfg, info));
  }
  return downdir;
}

/** 递归收集目录下所有 mp4 的相对路径。 */
function collectMp4(dir: string, base: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) out.push(...collectMp4(full, base));
    else if (name.toLowerCase().endsWith('.mp4')) out.push(path.relative(base, full));
  }
  return out;
}

export interface DownloadOutcome {
  total: number;
  ok: number;
  skipped: number;
  failed: number;
  /** 下载根目录（绝对路径），供 GUI 定位已下载文件。 */
  dir: string;
  /** 本次运行产出的 mp4 相对 dir 的路径。 */
  files: string[];
}

/** 正在进行的任务，供 Ctrl+C 同步清理，避免留下半截文件。 */
const activeJobs = new Set<{ work: string; tempTarget: string }>();
let cancelled = false;
let signalRegistered = false;

/**
 * 收到 Ctrl+C 时的同步清理：只删合成到一半的临时成品，保留 work 目录里的分片。
 * 分片是断点续传的状态载体，留着下次才能从断点接着下（JiJiDownCore 同款思路）。
 */
export function cleanupInterrupted(): void {
  for (const job of activeJobs) {
    try { fs.rmSync(job.tempTarget, { force: true }); } catch { /* ignore */ }
  }
  activeJobs.clear();
}

function ensureSignalHandler(reporter: Reporter): void {
  if (signalRegistered) return;
  signalRegistered = true;
  process.once('SIGINT', () => {
    cancelled = true;
    reporter.log('收到 Ctrl+C，清理未完成的下载…', 'warn');
    cleanupInterrupted();
    process.exit(130);
  });
}

/**
 * 清理遗留的空工作目录。
 *
 * 断点状态不只 .partN：视频流合并成功后 Rust 会删掉 .partN、留下 video.m4s，
 * 此时若音频流还没下完，目录里没有 .partN 但有完整的 video.m4s。
 * 旧逻辑把这种目录整锅端掉，导致重启后视频流白下——只删真正没有续传价值的空壳。
 */
export function cleanStaleTemp(): void {
  if (!fs.existsSync(TMP_DIR)) return;
  for (const name of fs.readdirSync(TMP_DIR)) {
    const dir = path.join(TMP_DIR, name);
    try {
      if (!fs.statSync(dir).isDirectory()) continue;
      const useful = fs.readdirSync(dir).some((f) => /\.part\d+$/.test(f) || /\.(m4s|merging)$/.test(f));
      if (!useful) fs.rmSync(dir, { recursive: true, force: true });
    } catch { /* ignore */ }
  }
}

/** 同目录内原子落盘：先写 .part.mp4，完成后再替换目标，杜绝半截成品。 */
function finalizeOutput(temp: string, target: string): void {
  if (fs.existsSync(target)) fs.rmSync(target, { force: true });
  fs.renameSync(temp, target);
}

/** 下载单个分 P。 */
/**
 * 探测流的总字节数。
 * 注意：DASH 模式下 playUrl 的 videoSize/audioSize 是带宽(bandwidth, bps)而非文件字节，
 * 直接当大小用会导致进度瞬间到 100%，所以一律通过 CDN 的 Content-Range 拿真实大小。
 * 探测失败时退回估算值（bandwidth × duration / 8），再失败返回 0（前端只显示阶段文案）。
 */
async function probeStreamSize(
  url: string,
  referer: string,
  cookie: string,
  fallbackBytes = 0
): Promise<number> {
  try {
    const res = await request(url, {
      method: 'GET',
      headers: {
        Range: 'bytes=0-0',
        Referer: referer,
        ...(cookie ? { Cookie: cookie } : {}),
      },
      retries: 1,
      timeoutMs: 12000,
    });
    const cr = res.headers.get('content-range') || '';
    const total = Number(cr.split('/')[1]);
    if (Number.isFinite(total) && total > 0) return total;
    const len = Number(res.headers.get('content-length'));
    if (Number.isFinite(len) && len > 0) return len;
  } catch { /* 探测失败：用估算值兜底 */ }
  return fallbackBytes > 0 ? Math.floor(fallbackBytes) : 0;
}

/**
 * 轮询 work 目录下 dest 的分片（video.m4s.partN）大小之和，换算成阶段内百分比。
 * 分片边下边 append 写盘，因此能反映真实进度；缓存命中时直接写完 dest，轮询立即结束。
 */
function watchPartProgress(
  dest: string,
  total: number | (() => number),
  base: number,
  span: number,
  report: (percent: number) => void
): () => void {
  const dir = path.dirname(dest);
  const name = path.basename(dest);
  let last = -1;
  const timer = setInterval(() => {
    try {
      let bytes = 0;
      for (const f of fs.readdirSync(dir)) {
        if (f.startsWith(`${name}.part`) && /\.part\d+$/.test(f)) {
          bytes += fs.statSync(path.join(dir, f)).size;
        }
      }
      if (!bytes) return; // 尚未落盘完成首批块
      // 流大小可能在后台重取真实链接后变化，这里按 getter 实时读。
      const size = typeof total === 'function' ? total() : total;
      // size<=0（探测失败/缓存命中）：阶段内给一个爬升但不封顶的估计，最多到阶段上限。
      const ratio = size > 0 ? Math.min(1, bytes / size) : Math.min(1, bytes / (bytes + 8 * 1024 * 1024));
      const pct = Math.max(0, Math.min(100, Math.round(base + ratio * span)));
      if (pct !== last) {
        last = pct;
        report(pct);
      }
    } catch { /* 目录尚未建立等：忽略 */ }
  }, 400);
  return () => clearInterval(timer);
}

async function downloadPage(
  api: BiliApi,
  cfg: Config,
  reporter: Reporter,
  ref: VideoRef,
  info: VideoInfo,
  page: number,
  targetDir: string,
  states: Record<string, TaskState>,
  downdir: string,
  force: boolean,
  cache: MemoryDownloadCache,
  onDone: (label: string, status: 'done' | 'failed' | 'skipped') => void
): Promise<'ok' | 'skipped' | 'failed'> {
  // key 带上目标目录，避免不同集合/多 P 分组中相同 bvid 互相覆盖
  const group = path.relative(downdir, targetDir) || '_root';
  const key = `${group}/${ref.bvid}_p${page}`;
  // tmp 工作目录用短 hash，彻底避开中文长标题导致的路径超限
  const workKey = crypto.createHash('sha256').update(key).digest('hex').slice(0, 20);
  fs.mkdirSync(targetDir, { recursive: true });
  const target = path.join(targetDir, renderName(cfg, info, page));
  const state: TaskState = {
    key, bvid: ref.bvid, page, target, status: 'pending', updatedAt: Date.now(),
  };
  states[key] = state;
  saveState(states);

  if (!force && fs.existsSync(target) && fs.statSync(target).size > 1024 * 100) {
    state.status = 'done';
    saveState(states);
    reporter.log(`跳过已存在: ${path.basename(target)}`, 'success');
    onDone(path.basename(target), 'skipped');
    return 'skipped';
  }

  const cid = info.pages.find((p) => p.page === page)?.cid || ref.cid;
  if (!cid) {
    state.status = 'failed';
    state.error = '缺少 cid';
    saveState(states);
    return 'failed';
  }

  const work = path.join(TMP_DIR, workKey);
  const tempTarget = `${target}.part.mp4`;
  const job = { work, tempTarget };

  try {
    // 语义档位：缺档自动升一级；同档最高帧率（在 playUrl 内完成）。
    const choice = parseQuality(cfg.quality);
    const candidates = qualityCandidates(choice);
    const codecPrefs = parseCodecs(cfg.codec);
    const play: PlayUrlInfo = await api.playUrl(ref.bvid, cid, candidates, codecPrefs);
    const actualQn = play.quality;
    if (choice.mode === 'fixed' && actualQn < QUALITY_MAIN_QN[choice.token]) {
      reporter.log(
        `${ref.bvid} p${page}: ${qualityLabel(choice)} 无片源且无更高档可用，实际 ${actualQn}`,
        'warn'
      );
    }
    if (play.codecFallback) {
      reporter.log(
        `${ref.bvid} p${page}: ${codecLabel(codecPrefs[0])} 在该档无片源，已按优先级回退 ${codecLabel(play.codec)}`,
        'warn'
      );
    }
    const fps = play.frameRate ? ` @${parseFloat(play.frameRate).toFixed(0)}fps` : '';
    const codec = play.codec ? ` · ${codecLabel(play.codec)}` : '';
    if (play.width && play.height) {
      reporter.log(
        `清晰度 ${qualityLabel(choice)} → ${actualQn} · ${play.width}x${play.height}${fps}${codec}: ${path.basename(target)}`,
        'info'
      );
    }
    if (!play.videoUrl) throw new Error('未获取到视频流地址');

    // 进度上报：视频流 0~78%，音频流 78~96%，合成 96~99%，完成置 100%。
    // 单流（无音频）视频占 0~96%。
    const fileName = path.basename(target);
    const duration = info.pages.find((p) => p.page === page)?.duration || 0;
    const reportProgress = (percent: number, stage: 'video' | 'audio' | 'merge') => {
      reporter.progressItem?.({
        bvid: ref.bvid, page, file: fileName, percent, stage,
      });
    };
    const hasAudio = play.dash && !!play.audioUrl;

    const native = loadNative();
    // 强制下载：整个 work 目录重建，分片和已下完的流一起清掉，确保真从头开始。
    if (force) fs.rmSync(work, { recursive: true, force: true });
    fs.mkdirSync(work, { recursive: true });
    activeJobs.add(job);
    const cookies = cookieHeader(loadCookies());
    const referer = `https://www.bilibili.com/video/${ref.bvid}/`;

    /** 缓存 key 用 CDN 路径，避开每次请求都会变化的鉴权查询参数。 */
    const cacheKey = (u: string): string => {
      try {
        return new URL(u).pathname;
      } catch {
        return u;
      }
    };

    let videoTotal = 0;
    let audioTotal = 0;

    const chunkNames = (dest: string): string[] => {
      const dir = path.dirname(dest);
      const name = path.basename(dest);
      return fs.readdirSync(dir).filter((f) => f.startsWith(`${name}.part`) && /\.part\d+$/.test(f));
    };
    /** 流已完整落盘（上次恰好中断在合成阶段）：直接复用，不重下。 */
    const streamComplete = (dest: string, total: number): boolean => {
      try {
        if (!fs.existsSync(dest) || chunkNames(dest).length) return false;
        const size = fs.statSync(dest).size;
        return size > 0 && (total <= 0 || Math.abs(size - total) <= Math.max(4096, total * 0.01));
      } catch {
        return false;
      }
    };
    const clearChunks = (dest: string) => {
      const dir = path.dirname(dest);
      for (const f of chunkNames(dest)) {
        try { fs.rmSync(path.join(dir, f), { force: true }); } catch { /* ignore */ }
      }
    };

    /**
     * 依次尝试主/备 CDN。整份 playUrl 过期（403/404/410 或探测不到大小）时，
     * 后台重新取该任务的真实链接并用新链接续传，最多 2 次，避免长任务半途失败。
     */
    const downloadStream = async (o: {
      urls: string[];
      dest: string;
      label: string;
      kind: 'video' | 'audio';
      fallbackBytes: number;
    }) => {
      let urls = o.urls;
      let skipCache = false;
      for (let round = 0; round <= 2; round++) {
        let lastErr = '';
        for (const u of urls) {
          const key = cacheKey(u);
          if (!skipCache) {
            const cached = cache.get(key);
            if (cached) {
              fs.writeFileSync(o.dest, cached);
              return { ok: true, path: o.dest, bytes: cached.byteLength };
            }
          }
          const r = await native.downloadFile({
            url: u,
            dest: o.dest,
            referer,
            userAgent: UA,
            cookie: cookies.Cookie || '',
            parts: Math.max(2, Number.isInteger(cfg.concurrency) && cfg.concurrency > 0 ? cfg.concurrency : 1),
            maxRetries: 3,
          });
          if (r.ok) {
            if (r.resumed) reporter.log(`${o.label}从断点续传完成: ${path.basename(o.dest)}`, 'success');
            if (cache.enabled) {
              try {
                const size = fs.statSync(o.dest).size;
                if (cache.canStore(size)) {
                  cache.evictFor(size);
                  cache.set(key, fs.readFileSync(o.dest));
                }
              } catch { /* 缓存失败不影响下载结果 */ }
            }
            return r;
          }
          lastErr = r.error || '未知错误';
        }

        // 所有 CDN 都失败且错误像链接过期 → 后台重取真实链接。
        const expired = /HTTP\s+(403|404|410)\b|无法探测文件大小|大小不符|Content-Range 与请求不符/.test(lastErr);
        if (!expired || round === 2) {
          throw new Error(`${o.label}下载失败（已尝试 ${urls.length} 个 CDN）: ${lastErr.slice(0, 200)}`);
        }
        reporter.log(`${o.label}真实链接已失效，后台重新获取…`, 'warn');
        let fresh: PlayUrlInfo;
        try {
          fresh = await api.playUrl(ref.bvid, cid, candidates, codecPrefs);
        } catch (e) {
          throw new Error(`${o.label}重新获取真实链接失败: ${String(e).slice(0, 160)}`);
        }
        const next = (o.kind === 'video'
          ? [fresh.videoUrl, ...(fresh.videoBackups || [])]
          : [fresh.audioUrl, ...(fresh.audioBackups || [])]).filter(Boolean) as string[];
        if (!next.length) throw new Error(`${o.label}重新获取的真实链接为空`);
        urls = next;
        // 新链接可能沿用旧 CDN pathname，跳过缓存，避免拿旧内容冒充新流。
        skipCache = true;
        const newTotal = await probeStreamSize(next[0], referer, cookies.Cookie || '', o.fallbackBytes);
        const oldTotal = o.kind === 'video' ? videoTotal : audioTotal;
        if (o.kind === 'video') videoTotal = newTotal || oldTotal;
        else audioTotal = newTotal || oldTotal;
        // 流大小变了，分片边界全变：旧分片必须丢弃；大小一致则保留，从断点续传。
        if (newTotal > 0 && oldTotal > 0 && Math.abs(newTotal - oldTotal) > Math.max(4096, oldTotal * 0.01)) {
          reporter.log(`${o.label}流大小变化，已清理旧分片后重新下载`, 'warn');
          clearChunks(o.dest);
        }
      }
      throw new Error(`${o.label}重试次数已用尽`);
    };

    const videoDest = path.join(work, 'video.m4s');
    const videoUrls = [play.videoUrl, ...(play.videoBackups || [])].filter(Boolean) as string[];
    const videoFallback = (play.videoSize || 0) * duration / 8;
    videoTotal = await probeStreamSize(videoUrls[0] || '', referer, cookies.Cookie || '', videoFallback);
    if (streamComplete(videoDest, videoTotal)) {
      reporter.log(`视频流已完成，直接复用: ${path.basename(videoDest)}`, 'success');
    } else {
      const stopVideo = watchPartProgress(videoDest, () => videoTotal, 0, hasAudio ? 78 : 96, (p) => reportProgress(p, 'video'));
      try {
        await downloadStream({ urls: videoUrls, dest: videoDest, label: '视频流', kind: 'video', fallbackBytes: videoFallback });
      } finally {
        stopVideo();
      }
    }
    reportProgress(hasAudio ? 78 : 96, 'video');

    let finalSource = videoDest;
    if (hasAudio && play.audioUrl) {
      const audioDest = path.join(work, 'audio.m4s');
      const audioUrls = [play.audioUrl, ...(play.audioBackups || [])].filter(Boolean) as string[];
      const audioFallback = (play.audioSize || 0) * duration / 8;
      audioTotal = await probeStreamSize(audioUrls[0] || '', referer, cookies.Cookie || '', audioFallback);
      if (streamComplete(audioDest, audioTotal)) {
        reporter.log(`音频流已完成，直接复用: ${path.basename(audioDest)}`, 'success');
      } else {
        const stopAudio = watchPartProgress(audioDest, () => audioTotal, 78, 18, (p) => reportProgress(p, 'audio'));
        try {
          await downloadStream({ urls: audioUrls, dest: audioDest, label: '音频流', kind: 'audio', fallbackBytes: audioFallback });
        } finally {
          stopAudio();
        }
      }
      reportProgress(96, 'audio');

      state.status = 'merging';
      state.quality = actualQn;
      state.codec = play.codec;
      saveState(states);
      reporter.log(`合成: ${path.basename(target)}`, 'info');
      reportProgress(98, 'merge');
      const merged = await native.muxAv({
        video: videoDest,
        audio: audioDest,
        output: tempTarget,
        ffmpegPath: cfg.ffmpegPath,
      });
      if (!merged.ok) throw new Error(`音视频合成失败: ${merged.error}`);
      finalizeOutput(tempTarget, target);
      finalSource = target;
    } else {
      fs.copyFileSync(videoDest, tempTarget);
      finalizeOutput(tempTarget, target);
      finalSource = target;
    }

    // 完成后清理临时目录
    try {
      fs.rmSync(work, { recursive: true, force: true });
    } catch {
      // ignore
    }
    state.status = 'done';
    state.quality = actualQn;
    state.codec = play.codec;
    state.updatedAt = Date.now();
    saveState(states);
    onDone(path.basename(target), 'done');
    return 'ok';
  } catch (e: any) {
    state.status = 'failed';
    state.error = String(e?.message || e);
    state.updatedAt = Date.now();
    saveState(states);
    reporter.log(`失败 ${path.basename(target)}: ${state.error}`, 'error');
    onDone(path.basename(target), 'failed');
    return 'failed';
  } finally {
    activeJobs.delete(job);
    // work 目录里的分片是断点状态：成功路径已删除，失败/取消时保留供下次续传。
    // 这里只删合成到一半的临时成品，避免把它误认成完整文件。
    try { fs.rmSync(tempTarget, { force: true }); } catch { /* ignore */ }
  }
}

/** 批量下载入口。 */
export async function runDownload(
  refs: VideoRef[],
  cfg: Config,
  reporter: Reporter,
  opts: { downdir: string; allPages?: boolean; dryRun?: boolean; pages?: string; force?: boolean }
): Promise<DownloadOutcome> {
  ensureLayout();
  cancelled = false;
  ensureSignalHandler(reporter);
  cleanStaleTemp();
  const downdir = opts.downdir;
  fs.mkdirSync(downdir, { recursive: true });
  const states = loadState();
  const api = new BiliApi(loadCookies());
  const selection = parseSelection(opts.pages);
  if (selection) reporter.log(`选择 -p ${selectionPreview(selection)}`);

  // 按选择过滤集合来源的视频
  const selectedIdx = selection ? new Set(selectedIndices(selection)) : null;
  const activeRefs = selectedIdx
    ? refs.filter((r) => {
        // 集合来源按 index 筛选；单 BV（无 collection）只有一项，不按序号过滤，
        // 其 selection 的序号在下面当作分 P 号使用。
        if (!r.collection) return true;
        return selectedIdx.has(r.index || 1);
      })
    : refs;

  if (opts.dryRun) {
    reporter.log(`[dry-run] 选中 ${activeRefs.length} 个视频，目标根目录 ${downdir}`);
    if (selection) reporter.log(`  -p ${selectionPreview(selection)}`);
    const groups = new Map<string, number>();
    for (const r of activeRefs) {
      const g = r.collection
        ? renderCollectionDir(cfg, r.collection)
        : '(单视频根目录，多 P 时按模板建子目录)';
      groups.set(g, (groups.get(g) || 0) + 1);
      const idx = r.collection ? `[${r.index}] ` : '';
      const chosen = selection && r.collection ? pagesForIndex(selection, r.index || 1) : undefined;
      const pageHint = chosen ? ` 分P:${chosen.join(',')}` : '';
      reporter.log(`  ${idx}${r.bvid}  ${(r.title || '').slice(0, 24)}${pageHint}`);
    }
    reporter.log('目录分组：');
    for (const [g, n] of groups) reporter.log(`  [目录] ${g}  (${n} 个)`);
    return { total: activeRefs.length, ok: 0, skipped: 0, failed: 0, dir: path.resolve(downdir), files: [] };
  }

  const cache = new MemoryDownloadCache(cfg.downloadCacheMB);
  if (cache.enabled) {
    reporter.log(
      `内存下载缓存 ${formatCacheMB(cache.maxBytes)}（系统 20% 上限 ${formatCacheMB(cache.systemCapBytes)}）`,
      'info'
    );
    if (cache.clamped) {
      reporter.log(
        `配置的下载缓存超过系统内存 20%，已自动锁定为 ${formatCacheMB(cache.maxBytes)}`,
        'warn'
      );
    }
  } else {
    reporter.log('内存下载缓存已关闭', 'info');
  }

  const outcome: DownloadOutcome = { total: 0, ok: 0, skipped: 0, failed: 0, dir: path.resolve(downdir), files: [] };

  // 先解析每个视频的详情与分 P
  const tasks: Array<{ ref: VideoRef; info: VideoInfo; pages: number[]; targetDir: string }> = [];
  for (let i = 0; i < activeRefs.length; i++) {
    const ref = activeRefs[i];
    try {
      const info = await api.videoInfo(ref.bvid);
      const allPages = info.pages.map((p) => p.page);
      let pages: number[];

      if (selection && ref.collection) {
        // 集合来源：括号里的分 P 覆盖；无括号则全部分 P
        const chosen = pagesForIndex(selection, ref.index || 1);
        pages = chosen
          ? allPages.filter((p) => chosen.includes(p))
          : allPages;
      } else if (selection && !ref.collection) {
        // 单 BV：selection 的序号即分 P 号
        const chosen = selectedIndices(selection);
        pages = allPages.filter((p) => chosen.includes(p));
      } else if (ref.page) {
        // URL 里 ?p=N 指定单个分 P
        pages = [ref.page];
      } else {
        // 未提供 -p：默认全部分 P
        pages = allPages;
      }

      // 校验：分 P 号必须在视频实际分 P 范围内
      const valid = pages.filter((p) => allPages.includes(p));
      if (valid.length < pages.length) {
        reporter.log(
          `${ref.bvid} 忽略不存在的分 P: ${pages.filter((p) => !allPages.includes(p)).join(',')}`,
          'warn'
        );
      }
      pages = valid;
      if (pages.length === 0) continue;

      const targetDir = resolveTargetDir(cfg, ref, info, downdir);
      tasks.push({ ref, info, pages, targetDir });
    } catch (e: any) {
      reporter.log(`解析失败 ${ref.bvid}: ${e?.message || e}`, 'error');
      outcome.failed++;
    }
    if ((i + 1) % 20 === 0) reporter.log(`已解析 ${i + 1}/${activeRefs.length}`);
  }

  outcome.total = tasks.reduce((n, t) => n + t.pages.length, 0);
  // 防御：即使调用方绕过 core.run 传入了非法并发，也不能让 worker 数为 NaN
  const concurrency =
    Number.isInteger(cfg.concurrency) && cfg.concurrency > 0 ? cfg.concurrency : 1;
  if (concurrency !== cfg.concurrency) {
    reporter.log(`并发数 ${cfg.concurrency} 无效，已按 1 处理`, 'warn');
  }
  reporter.log(`开始下载 ${outcome.total} 个分 P，并发 ${concurrency}`);

  // 并发 worker（按任务分片）
  const queue: Array<{ ref: VideoRef; info: VideoInfo; page: number; targetDir: string }> = [];
  for (const t of tasks) {
    for (const p of t.pages) queue.push({ ref: t.ref, info: t.info, page: p, targetDir: t.targetDir });
  }

  // 附加事件：把真实下载计划推给 GUI，任务队列据此展开成「每个视频文件一行」。
  // 封面统一用主封面 info.pic（分 P 没有单独封面），终端 Reporter 不实现 plan，故 CLI 输出不变。
  reporter.plan?.(
    queue.map((j) => {
      const part = j.info.pages.find((p) => p.page === j.page)?.part;
      const title = j.info.pages.length > 1 && part && part !== j.info.title
        ? `${j.info.title} · ${part}` : j.info.title;
      const relPath = path.relative(downdir, path.join(j.targetDir, renderName(cfg, j.info, j.page)));
      return {
        bvid: j.ref.bvid,
        page: j.page,
        title,
        videoTitle: j.info.title,
        part: part || '',
        pic: j.info.pic || j.ref.pic || '',
        file: path.basename(relPath),
        relPath,
        owner: j.info.owner || j.ref.owner || '',
        source: j.ref.source || 'video',
        collectionName: j.ref.collection?.name || '',
        collectionKind: j.ref.collection?.kind || '',
        index: j.ref.index || 0,
      };
    })
  );

  let cursor = 0;
  let completed = 0;
  const worker = async () => {
    while (cursor < queue.length && !cancelled) {
      const job = queue[cursor++];
      const r = await downloadPage(
        api, cfg, reporter, job.ref, job.info, job.page, job.targetDir, states, downdir,
        opts.force || false,
        cache,
        (label, status) => {
          reporter.progress(++completed, queue.length, label);
          reporter.item?.({ bvid: job.ref.bvid, page: job.page, file: label, status });
        }
      );
      if (r === 'ok') outcome.ok++;
      else if (r === 'skipped') outcome.skipped++;
      else outcome.failed++;
    }
  };

  const workers = Array.from({ length: concurrency }, () => worker());
  await Promise.all(workers);

  outcome.files = collectMp4(downdir, downdir);
  if (cache.enabled) {
    reporter.log(
      `缓存命中 ${cache.hits} / 未命中 ${cache.misses}，占用 ${formatCacheMB(cache.usedBytes)}/${formatCacheMB(cache.maxBytes)}`,
      'info'
    );
  }
  reporter.log(
    `完成：成功 ${outcome.ok}，跳过 ${outcome.skipped}，失败 ${outcome.failed}，目录 ${downdir}`,
    'success'
  );
  return outcome;
}
