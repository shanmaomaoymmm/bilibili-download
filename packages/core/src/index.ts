import { Config, Reporter, AuthResult } from './types';
import { loadConfig, saveConfig } from './config';
import { ensureLayout } from './paths';
import { BiliApi } from './bili/api';
import { authenticate, loadCookies } from './auth';
import { resolve, InputKind, detectKind } from './resolver';
import { runDownload, DownloadOutcome } from './scheduler';
import { downloadDir } from './config';

export * from './types';
export { detectKind } from './resolver';
export type { InputKind } from './resolver';

export interface RunOptions {
  dir?: string;
  concurrency?: number;
  quality?: number;
  allPages?: boolean;
  dryRun?: boolean;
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
  if (options.allPages !== undefined) cfg = { ...cfg, allPages: options.allPages };

  switch (command) {
    case 'config': {
      if (inputs.length === 0) {
        reporter.log(JSON.stringify(loadConfig(), null, 2));
      } else {
        const [key, value] = inputs;
        const patch: Partial<Config> = {};
        if (key === 'concurrency') patch.concurrency = parseInt(value, 10);
        else if (key === 'quality') patch.quality = parseInt(value, 10);
        else if (key === 'downloadDir') patch.downloadDir = value;
        else if (key === 'namingTemplate') patch.namingTemplate = value;
        else if (key === 'multiPageDirTemplate') patch.multiPageDirTemplate = value;
        else if (key === 'collectionDirTemplate') patch.collectionDirTemplate = value;
        else if (key === 'allPages') patch.allPages = value === 'true';
        else if (key === 'ffmpegPath') patch.ffmpegPath = value;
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
      for (const input of inputs) {
        const kind = detectKind(input);
        reporter.log(`解析 ${kind}: ${input}`);
        const list = await resolve(input, api, options.maxPages || 100);
        refs.push(...list);
      }
      if (refs.length === 0) throw new Error('没有解析到任何视频');

      const outcome = await runDownload(refs, cfg, reporter, {
        downdir: downloadDir(cfg, options.dir),
        allPages: options.allPages,
        dryRun: options.dryRun,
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
