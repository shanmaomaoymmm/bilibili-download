import * as fs from 'node:fs';
import { DEFAULT_CONFIG, Config } from './types';
import { CONFIG_FILE, ensureLayout, resolvePath } from './paths';

export function loadConfig(): Config {
  ensureLayout();
  let cfg: Config = { ...DEFAULT_CONFIG };
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
      cfg = { ...cfg, ...raw };
    } catch {
      // 配置损坏则用默认值
    }
  } else {
    // 首次运行：落盘默认配置，保证 data/config.json 自动生成。
    // 不依赖用户显式执行 `config set`，CLI 与 GUI 启动时都能拿到同一份默认值。
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  }
  return cfg;
}

export function saveConfig(patch: Partial<Config>): Config {
  ensureLayout();
  const cfg = { ...loadConfig(), ...patch };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
  return cfg;
}

export function downloadDir(cfg: Config, override?: string): string {
  return resolvePath(override || cfg.downloadDir);
}
