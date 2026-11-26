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
