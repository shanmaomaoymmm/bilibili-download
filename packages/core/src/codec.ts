/** 视频编码选择。与 B 站 playurl 返回流的 codecid 对应：7=AVC、12=HEVC、13=AV1。 */
export type Codec = 'avc' | 'hevc' | 'av1';

export const CODEC_VALUES: readonly Codec[] = ['avc', 'hevc', 'av1'];

/** 解析 -c/--codec 与 config.codec。非法值列出可选值。 */
export function parseCodec(input?: string | Codec | null): Codec {
  if (input === undefined || input === null || input === '') return 'avc';
  const raw = String(input).trim().toLowerCase();
  if (raw === 'avc' || raw === 'h264') return 'avc';
  if (raw === 'hevc' || raw === 'h265') return 'hevc';
  if (raw === 'av1') return 'av1';
  throw new Error(`无效编码 "${input}"，可选：${CODEC_VALUES.join(' / ')}（默认 avc）`);
}

/** 日志展示用大写标签。 */
export function codecLabel(codec?: Codec): string {
  return codec ? codec.toUpperCase() : '未知';
}
