import { Config, Reporter, AuthResult } from './types';
import { loadConfig, saveConfig } from './config';
import { ensureLayout } from './paths';
import { BiliApi } from './bili/api';
import { authenticate, loadCookies } from './auth';
import { resolve, InputKind } from './resolver';
import { runDownload, DownloadOutcome } from './scheduler';
import { downloadDir } from './config';
import { parseQuality } from './quality';
import { parseCodecs } from './codec';
import type { Codec } from './codec';
import { inspect, inspectItems } from './inspect';

export { inspect, inspectItems, coverDisplay } from './inspect';
export type { InspectResult, InspectVideo, InspectList, InspectItem, InspectItemDetail } from './inspect';

export * from './types';
export { parseQuality, qualityCandidates, qualityLabel, QUALITY_TOKENS } from './quality';
export { parseCodec, parseCodecs, codecPreference, codecLabel, CODEC_VALUES } from './codec';
export type { Codec } from './codec';
export { detectKind } from './resolver';
export type { InputKind } from './resolver';
export { resolve, fetchUserProfile } from './resolver';

export interface RunOptions {
  /** 强制按该类型解释输入（GUI 选项卡 -> info --kind）；不填才自动识别。 */
  kind?: InputKind;
  dir?: string;
  concurrency?: number;
  /** 清晰度档位字符串（360/480/720/1080/1080+/4k/8k）或旧数字 qn；不填=自动最高。 */
  quality?: string | number;
  /** 视频编码优先级：avc（默认）/ hevc / av1，可传多个按顺序回退。 */
  codec?: Codec | Codec[] | string | string[];
  allPages?: boolean;
  dryRun?: boolean;
  /** 强制重新下载，覆盖已存在的文件（用于旧版本低画质文件的重新下载）。 */
  force?: boolean;
  guest?: boolean;
  maxPages?: number;
  /** -p 选择语法：合集按视频序号、单 BV 按分 P 号。如 "4,5,6" / "4-6" / "4,5(2)"。 */
  pages?: string;
}

export interface RunResult {
  auth: AuthResult;
  outcome?: DownloadOutcome;
  refs?: number;
}

/** 翻页上限：未指定 / 非正数 = 不限，靠接口 count 自然终止（支持几万投稿）。 */
function resolveMaxPages(value: unknown): number {
  if (value === undefined || value === null) return Infinity;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : Infinity;
}

/** 并发数必须是正整数，否则 worker 数为 NaN 会导致一个任务都不执行。 */
function requireConcurrency(value: unknown, source: string): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`${source}并发数必须是正整数，当前为 ${JSON.stringify(value)}`);
  }
  return n;
}

/** 统一运行入口：CLI 与 Tauri 都通过它调用，reporter 决定输出形式。 */
export async function run(
  command: string,
  inputs: string[],
  options: RunOptions,
  reporter: Reporter
): Promise<RunResult> {
  ensureLayout();
  let cfg: Config = loadConfig();
  if (options.dir) cfg = { ...cfg, downloadDir: options.dir };
  if (options.concurrency !== undefined) cfg = { ...cfg, concurrency: options.concurrency };
  if (options.quality !== undefined) cfg = { ...cfg, quality: options.quality };
  if (options.codec !== undefined) cfg = { ...cfg, codec: parseCodecs(options.codec) };
  if (options.allPages !== undefined) cfg = { ...cfg, allPages: options.allPages };
  // 非法清晰度/编码在下载开始前就报错，避免每个任务都失败一次
  parseQuality(cfg.quality);
  parseCodecs(cfg.codec);
  // config 查看命令不要求配置里已有合法并发数；其余命令一律校验
  if (!(command === 'config' && inputs.length === 0)) {
    cfg.concurrency = requireConcurrency(cfg.concurrency, options.concurrency !== undefined ? '命令行' : '配置');
  }

  switch (command) {
    case 'info': {
      if (inputs.length === 0) throw new Error('请提供输入: info <视频链接|BV号|用户空间|合集>');
      const api = new BiliApi(loadCookies());
      const result = await inspect(inputs[0], api, resolveMaxPages(options.maxPages), options.kind);
      reporter.data({ type: 'info', result });
      return { auth: { state: { isLogin: false }, mode: 'guest' } };
    }

    case 'items': {
      // 列表项详情懒加载：批量按 bvid 取分 P/时长/封面，供 GUI 视口内渲染。
      if (inputs.length === 0) throw new Error('请提供 BV 号: items <bvid...>');
      const api = new BiliApi(loadCookies());
      const items = await inspectItems(inputs, api);
      reporter.data({ type: 'items', items });
      return { auth: { state: { isLogin: false }, mode: 'guest' } };
    }

    case 'config': {
      if (inputs.length === 0) {
        reporter.log(JSON.stringify(loadConfig(), null, 2));
      } else {
        const [key, value] = inputs;
        const patch: Partial<Config> = {};
        if (key === 'concurrency') patch.concurrency = requireConcurrency(value, '配置');
        else if (key === 'quality') patch.quality = value;
        else if (key === 'codec') patch.codec = parseCodecs(inputs.slice(1));
        else if (key === 'downloadCacheMB') patch.downloadCacheMB = Math.max(0, parseInt(value, 10) || 0);
        else if (key === 'downloadDir') patch.downloadDir = value;
        else if (key === 'namingTemplate') patch.namingTemplate = value;
        else if (key === 'multiPageDirTemplate') patch.multiPageDirTemplate = value;
        else if (key === 'collectionDirTemplate') patch.collectionDirTemplate = value;
        else if (key === 'allPages') patch.allPages = value === 'true';
        else if (key === 'ffmpegPath') patch.ffmpegPath = value;
        else if (key === 'language') patch.language = ['auto', 'zh-CN', 'en'].includes(value) ? value as Config['language'] : 'auto';
        else throw new Error(`未知配置项: ${key}`);
        cfg = saveConfig(patch);
        reporter.log(`已设置 ${key} = ${(cfg as any)[key]}`, 'success');
      }
      return { auth: { state: { isLogin: false }, mode: 'guest' } };
    }

    case 'login': {
      const auth = await authenticate(reporter, { autoPrompt: true, guest: options.guest });
      return { auth };
    }

    case 'video':
    case 'user':
    case 'season':
    case 'series': {
      if (inputs.length === 0) throw new Error(`请提供输入: ${command} <目标>`);

      // 首次使用/未登录时提示（dry-run 不打扰）
      const auth = options.dryRun
        ? { state: { isLogin: false }, mode: 'guest' as const }
        : await authenticate(reporter, { autoPrompt: true, guest: options.guest });

      const api = new BiliApi(loadCookies());
      const refs = [];
      // 用户已通过子命令选择类型，不能再用 detectKind 覆盖：UID 与两种列表 ID 都是纯数字且重合。
      const kind = command as InputKind;
      for (const input of inputs) {
        reporter.log(`解析 ${kind}: ${input}`);
        const list = await resolve(input, api, resolveMaxPages(options.maxPages), kind);
        refs.push(...list);
      }
      if (refs.length === 0) throw new Error('没有解析到任何视频');

      const outcome = await runDownload(refs, cfg, reporter, {
        downdir: downloadDir(cfg, options.dir),
        allPages: options.allPages,
        dryRun: options.dryRun,
        force: options.force,
        pages: options.pages,
      });
      return { auth, outcome, refs: refs.length };
    }

    default:
      throw new Error(`未知命令: ${command}`);
  }
}

/** 导出 BiliApi 供高级用法。 */
export { BiliApi };
export { loadCookies };
export { getLoginState, createQrLogin, pollQrLogin, clearCookies } from './auth';
