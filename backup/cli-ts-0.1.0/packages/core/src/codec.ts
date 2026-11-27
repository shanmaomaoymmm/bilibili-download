/** 视频编码选择。与 B 站 playurl 返回流的 codecid 对应：7=AVC、12=HEVC、13=AV1。 */
export type Codec = 'avc' | 'hevc' | 'av1';

export const CODEC_VALUES: readonly Codec[] = ['avc', 'hevc', 'av1'];

/** 解析单个编码值。非法值列出可选值。 */
export function parseCodec(input?: string | Codec | null): Codec {
  if (input === undefined || input === null || input === '') return 'avc';
  const raw = String(input).trim().toLowerCase();
  if (raw === 'avc' || raw === 'h264') return 'avc';
  if (raw === 'hevc' || raw === 'h265') return 'hevc';
  if (raw === 'av1') return 'av1';
  throw new Error(`无效编码 "${input}"，可选：${CODEC_VALUES.join(' / ')}（默认 avc）`);
}

/**
 * 解析编码优先级列表，如 `-dc av1 hevc`。
 * 支持空格/逗号分隔或数组；去重后始终把 AVC 作为最后兜底。
 */
export function parseCodecs(
  input?: string | Codec | ReadonlyArray<string | Codec> | null
): Codec[] {
  if (input === undefined || input === null || input === '') return ['avc'];
  const tokens = Array.isArray(input)
    ? input
    : String(input).trim().split(/[\s,]+/);
  const parsed = tokens
    .map((t) => parseCodec(String(t).trim()))
    .filter((c) => c !== undefined);
  if (!parsed.length) return ['avc'];
  const unique = [...new Set(parsed)];
  if (!unique.includes('avc')) unique.push('avc');
  return unique;
}

/** 把配置里可能是单个值或数组的形式统一成优先级列表。 */
export function codecPreference(input?: Codec | Codec[] | string | null): Codec[] {
  return parseCodecs(input);
}

/** 日志展示用大写标签。 */
export function codecLabel(codec?: Codec): string {
  return codec ? codec.toUpperCase() : '未知';
}
