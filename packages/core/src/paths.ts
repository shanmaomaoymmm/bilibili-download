import * as path from 'node:path';
import * as fs from 'node:fs';

/** 项目根：本文件编译后在 dist/，上一级即包根，再上一级为仓库根。 */
function findRoot(): string {
  let dir = __dirname;
  for (let i = 0; i < 5; i++) {
    if (fs.existsSync(path.join(dir, 'pnpm-workspace.yaml'))) return dir;
    dir = path.dirname(dir);
  }
  // 开发期（ts-node）或打包后兜底
  return path.resolve(__dirname, '..', '..', '..');
}

export const PROJECT_ROOT = findRoot();
export const DATA_DIR = path.join(PROJECT_ROOT, 'data');
export const COOKIE_FILE = path.join(DATA_DIR, 'cookies.json');
export const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
export const STATE_FILE = path.join(DATA_DIR, 'state.json');
export const TMP_DIR = path.join(DATA_DIR, 'tmp');

export function ensureLayout(): void {
  for (const d of [DATA_DIR, TMP_DIR]) fs.mkdirSync(d, { recursive: true });
}

export function resolvePath(p: string): string {
  return path.isAbsolute(p) ? p : path.resolve(PROJECT_ROOT, p);
}
