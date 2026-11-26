import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import { BiliApi, VideoInfo, PlayUrlInfo } from '../bili/api';
import { cookieHeader, UA } from '../bili/client';
import { Config, Reporter, TaskState, VideoRef } from '../types';
import { TMP_DIR, STATE_FILE, ensureLayout } from '../paths';
import { renderName, renderCollectionDir, renderMultiPageDir } from './naming';
import { loadNative } from '../engine';
import { loadCookies } from '../auth';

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
  files: string[];
}

/** 下载单个分 P。 */
async function downloadPage(
  api: BiliApi,
  cfg: Config,
  reporter: Reporter,
  ref: VideoRef,
  info: VideoInfo,
  page: number,
  targetDir: string,
  states: Record<string, TaskState>,
  downdir: string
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

  if (fs.existsSync(target) && fs.statSync(target).size > 1024 * 100) {
    state.status = 'done';
    saveState(states);
    reporter.log(`跳过已存在: ${path.basename(target)}`, 'success');
    return 'skipped';
  }

  const cid = info.pages.find((p) => p.page === page)?.cid || ref.cid;
  if (!cid) {
    state.status = 'failed';
    state.error = '缺少 cid';
    saveState(states);
    return 'failed';
  }

  try {
    // 选清晰度：用户指定 > 视频支持的最高档（自动降级）
    let qn = cfg.quality || 120;
    let play: PlayUrlInfo = await api.playUrl(ref.bvid, cid, qn);
    if (cfg.autoQualityFallback && play.supportFormats.length) {
      const want = cfg.quality || 120;
      const best = BiliApi.pickQuality(play.supportFormats, want);
      if (best !== qn || play.quality !== want) {
        qn = best;
        play = await api.playUrl(ref.bvid, cid, qn);
      }
    }
    if (!play.videoUrl) throw new Error('未获取到视频流地址');

    const native = loadNative();
    const work = path.join(TMP_DIR, workKey);
    fs.mkdirSync(work, { recursive: true });
    const cookies = cookieHeader(loadCookies());
    const referer = `https://www.bilibili.com/video/${ref.bvid}/`;

    /** 依次尝试主 CDN 与备用 CDN。 */
    const downloadWithBackup = async (urls: string[], dest: string, label: string) => {
      let lastErr = '';
      for (const u of urls) {
        const r = await native.downloadFile({
          url: u,
          dest,
          referer,
          userAgent: UA,
          cookie: cookies.Cookie || '',
          parts: Math.max(2, cfg.concurrency),
          maxRetries: 3,
        });
        if (r.ok) return r;
        lastErr = r.error || '未知错误';
      }
      throw new Error(`${label}下载失败（已尝试 ${urls.length} 个 CDN）: ${lastErr.slice(0, 200)}`);
    };

    const videoDest = path.join(work, 'video.m4s');
    await downloadWithBackup([play.videoUrl, ...(play.videoBackups || [])], videoDest, '视频流');

    let finalSource = videoDest;
    if (play.dash && play.audioUrl) {
      const audioDest = path.join(work, 'audio.m4s');
      await downloadWithBackup([play.audioUrl, ...(play.audioBackups || [])], audioDest, '音频流');

      state.status = 'merging';
      state.quality = qn;
      saveState(states);
      reporter.log(`合成: ${path.basename(target)}`, 'info');
      const merged = await native.muxAv({
        video: videoDest,
        audio: audioDest,
        output: target,
        ffmpegPath: cfg.ffmpegPath,
      });
      if (!merged.ok) throw new Error(`音视频合成失败: ${merged.error}`);
      finalSource = merged.path;
    } else {
      fs.copyFileSync(videoDest, target);
    }

    // 完成后清理临时目录
    try {
      fs.rmSync(work, { recursive: true, force: true });
    } catch {
      // ignore
    }
    state.status = 'done';
    state.quality = qn;
    state.updatedAt = Date.now();
    saveState(states);
    reporter.progress(1, 1, path.basename(target));
    return 'ok';
  } catch (e: any) {
    state.status = 'failed';
    state.error = String(e?.message || e);
    state.updatedAt = Date.now();
    saveState(states);
    reporter.log(`失败 ${path.basename(target)}: ${state.error}`, 'error');
    return 'failed';
  }
}

/** 批量下载入口。 */
export async function runDownload(
  refs: VideoRef[],
  cfg: Config,
  reporter: Reporter,
  opts: { downdir: string; allPages?: boolean; dryRun?: boolean }
): Promise<DownloadOutcome> {
  ensureLayout();
  const downdir = opts.downdir;
  fs.mkdirSync(downdir, { recursive: true });
  const states = loadState();
  const api = new BiliApi(loadCookies());

  if (opts.dryRun) {
    reporter.log(`[dry-run] 共 ${refs.length} 个视频，目标根目录 ${downdir}`);
    const groups = new Map<string, number>();
    for (const r of refs) {
      const g = r.collection
        ? renderCollectionDir(cfg, r.collection)
        : '(单视频根目录，多 P 时按模板建子目录)';
      groups.set(g, (groups.get(g) || 0) + 1);
    }
    for (const [g, n] of groups) reporter.log(`  [目录] ${g}  (${n} 个)`);
    return { total: refs.length, ok: 0, skipped: 0, failed: 0, files: [] };
  }

  const outcome: DownloadOutcome = { total: 0, ok: 0, skipped: 0, failed: 0, files: [] };

  // 先解析每个视频的详情与分 P
  const tasks: Array<{ ref: VideoRef; info: VideoInfo; pages: number[]; targetDir: string }> = [];
  for (let i = 0; i < refs.length; i++) {
    const ref = refs[i];
    try {
      const info = await api.videoInfo(ref.bvid);
      let pages = info.pages.map((p) => p.page);
      if (opts.allPages ?? cfg.allPages) {
        // 全部分 P
      } else {
        pages = ref.page ? [ref.page] : [1];
      }
      const targetDir = resolveTargetDir(cfg, ref, info, downdir);
      tasks.push({ ref, info, pages, targetDir });
    } catch (e: any) {
      reporter.log(`解析失败 ${ref.bvid}: ${e?.message || e}`, 'error');
      outcome.failed++;
    }
    if ((i + 1) % 20 === 0) reporter.log(`已解析 ${i + 1}/${refs.length}`);
  }

  outcome.total = tasks.reduce((n, t) => n + t.pages.length, 0);
  reporter.log(`开始下载 ${outcome.total} 个分 P，并发 ${cfg.concurrency}`);

  // 并发 worker（按任务分片）
  const queue: Array<{ ref: VideoRef; info: VideoInfo; page: number; targetDir: string }> = [];
  for (const t of tasks) {
    for (const p of t.pages) queue.push({ ref: t.ref, info: t.info, page: p, targetDir: t.targetDir });
  }

  let cursor = 0;
  const worker = async () => {
    while (cursor < queue.length) {
      const job = queue[cursor++];
      const r = await downloadPage(
        api, cfg, reporter, job.ref, job.info, job.page, job.targetDir, states, downdir
      );
      if (r === 'ok') outcome.ok++;
      else if (r === 'skipped') outcome.skipped++;
      else outcome.failed++;
    }
  };

  const workers = Array.from({ length: Math.max(1, cfg.concurrency) }, () => worker());
  await Promise.all(workers);

  outcome.files = collectMp4(downdir, downdir);
  reporter.log(
    `完成：成功 ${outcome.ok}，跳过 ${outcome.skipped}，失败 ${outcome.failed}，目录 ${downdir}`,
    'success'
  );
  return outcome;
}
