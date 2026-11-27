import * as path from 'node:path';
import { PROJECT_ROOT } from '../paths';

/**
 * Native 下载引擎绑定（Rust / napi-rs）。
 * 未编译时抛出可读错误，提示先执行 pnpm native:build。
 */

export interface DownloadRequest {
  url: string;
  dest: string;
  referer: string;
  userAgent: string;
  cookie?: string;
  parts: number;
  maxRetries: number;
}

export interface DownloadResult {
  ok: boolean;
  path: string;
  bytes: number;
  /** 本次是否命中了断点续传 */
  resumed?: boolean;
  error?: string;
}

export interface MuxRequest {
  video: string;
  audio: string;
  output: string;
  ffmpegPath: string;
}

export interface MuxResult {
  ok: boolean;
  path: string;
  error?: string;
}

interface NativeBinding {
  downloadFile(req: DownloadRequest): Promise<DownloadResult>;
  muxAv(req: MuxRequest): Promise<MuxResult>;
  fileSha256(filePath: string): Promise<string>;
}

let binding: NativeBinding | null = null;

export function loadNative(): NativeBinding {
  if (binding) return binding;
  const candidates = [
    path.join(PROJECT_ROOT, 'packages', 'native', 'bili_native.node'),
    path.join(PROJECT_ROOT, 'packages', 'native', 'dist', 'bili_native.node'),
  ];
  const fs = require('node:fs') as typeof import('node:fs');
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      binding = require(p) as NativeBinding;
      return binding;
    }
  }
  throw new Error(
    'Rust 原生引擎未编译。请先运行: pnpm native:build\n' +
    '（需要 Rust 工具链；FFmpeg 通过系统可执行文件调用）'
  );
}

export function nativeAvailable(): boolean {
  try {
    loadNative();
    return true;
  } catch {
    return false;
  }
}
