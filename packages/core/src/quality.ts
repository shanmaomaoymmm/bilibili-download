/**
 * 清晰度档位解析。
 *
 * 用户-facing 档位：360 / 480 / 720 / 1080 / 1080+ / 4k / 8k
 * 不填（或 0 / auto）= 取该视频实际可下载的最高规格。
 *
 * B站 qn 代码与档位对应：
 *   16=360P  32=480P  64=720P  74=720P60
 *   80=1080P  112=1080P 高码率  116=1080P60
 *   120=4K  125=4K HDR  126=杜比视界  127=8K
 *
 * 「缺档升级一格」：若首选档位无片源，按阶梯升到下一档（如 480 缺失 → 720）。
 * 「帧率默认最高」：同档内把高帧率变体排在前面（74 优先于 64，116 优先于 80）。
 */

export type QualityToken = '360' | '480' | '720' | '1080' | '1080+' | '4k' | '8k';

export type QualityChoice =
  | { mode: 'auto' }
  | { mode: 'fixed'; token: QualityToken };

export const QUALITY_TOKENS: readonly QualityToken[] = [
  '360', '480', '720', '1080', '1080+', '4k', '8k',
];

/** 每个档位的主 qn（用于升级判定与旧数字兼容）。 */
export const QUALITY_MAIN_QN: Record<QualityToken, number> = {
  '360': 16,
  '480': 32,
  '720': 64,
  '1080': 80,
  '1080+': 112,
  '4k': 120,
  '8k': 127,
};

/** 同档候选 qn，按优先级排列：高帧率 / 高规格在前。 */
const VARIANTS: Record<QualityToken, number[]> = {
  '360': [16],
  '480': [32],
  '720': [74, 64],
  // 1080P60 与 1080P 同分辨率；高码率(112)归到 1080+ 档
  '1080': [116, 80],
  '1080+': [116, 112],
  '4k': [120, 125, 126],
  '8k': [127],
};

/** 旧数字 qn → 档位。 */
const QN_TO_TOKEN: Record<number, QualityToken> = {
  16: '360',
  32: '480',
  64: '720',
  74: '720',
  80: '1080',
  112: '1080+',
  116: '1080+',
  120: '4k',
  125: '4k',
  126: '4k',
  127: '8k',
};

/** 解析 -q / config.quality。非法输入给出可选值列表。 */
export function parseQuality(input?: string | number | null): QualityChoice {
  if (input === undefined || input === null) return { mode: 'auto' };
  const raw = String(input).trim().toLowerCase();
  if (!raw || raw === '0' || raw === 'auto') return { mode: 'auto' };

  const token = raw.replace(/p$/, '').replace(/\s+/g, '') as QualityToken;
  if ((QUALITY_TOKENS as readonly string[]).includes(token)) {
    return { mode: 'fixed', token };
  }

  const n = Number(raw);
  if (Number.isFinite(n) && n > 0) {
    if (QN_TO_TOKEN[n]) return { mode: 'fixed', token: QN_TO_TOKEN[n] };
    // 旧版非标准数字：向上找到第一个不低于它的档位（等价于「填错升一格」）
    const up = QUALITY_TOKENS.find((t) => QUALITY_MAIN_QN[t] >= n);
    if (up) return { mode: 'fixed', token: up };
    return { mode: 'fixed', token: '8k' };
  }

  throw new Error(
    `无效清晰度 "${input}"，可选：${QUALITY_TOKENS.join(' / ')}（不填=自动最高）`
  );
}

/**
 * 生成候选 qn 列表（按优先级）：首选档位变体 + 所有更高档位变体。
 * 空数组表示 auto，由调用方取实际最高档。
 */
export function qualityCandidates(choice: QualityChoice): number[] {
  if (choice.mode === 'auto') return [];
  const start = QUALITY_TOKENS.indexOf(choice.token);
  const out: number[] = [];
  for (let i = start; i < QUALITY_TOKENS.length; i++) {
    out.push(...VARIANTS[QUALITY_TOKENS[i]]);
  }
  return out;
}

/** qn 代码 → 档位 token（用于解析结果里把实际流映射到可选档位）。 */
export function qnToToken(qn: number): QualityToken | undefined {
  return QN_TO_TOKEN[qn];
}

/** 便于日志展示的档位名称。 */
export function qualityLabel(choice: QualityChoice): string {
  if (choice.mode === 'auto') return '自动最高';
  const labels: Record<QualityToken, string> = {
    '360': '360P', '480': '480P', '720': '720P',
    '1080': '1080P', '1080+': '1080P+', '4k': '4K', '8k': '8K',
  };
  return labels[choice.token];
}
