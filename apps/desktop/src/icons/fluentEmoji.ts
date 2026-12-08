/**
 * Fluent Emoji（microsoft/fluentui-emoji，Color 风格）映射。
 *
 * 图标来自 npm 包 `fluentui-emoji`（按官方仓库打包，modern 目录即 Color 风格）。
 * 只按需静态导入左侧导航用到的几个 SVG，避免把整包打进产物；
 * SVG 文件留在 node_modules，不提交到仓库。
 */
import downArrowSvg from 'fluentui-emoji/icons/modern/down-arrow.svg?raw';
import clipboardSvg from 'fluentui-emoji/icons/modern/clipboard.svg?raw';
import gearSvg from 'fluentui-emoji/icons/modern/gear.svg?raw';
import doorSvg from 'fluentui-emoji/icons/modern/door.svg?raw';

/** 项目内图标名 → Fluent Emoji SVG 字符串。 */
export const FLUENT_EMOJI: Record<string, string> = {
  download: downArrowSvg,
  queue: clipboardSvg,
  settings: gearSvg,
  logout: doorSvg,
};

/** 取 Fluent Emoji SVG；未知名回退到 download，避免空白。 */
export function fluentEmojiSvg(name: string): string {
  return FLUENT_EMOJI[name] ?? FLUENT_EMOJI.download;
}
