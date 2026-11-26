import type { Config } from '../types';
import type { VideoInfo } from '../bili/api';

/** 清理 Windows 文件名非法字符。 */
export function sanitize(name: string): string {
  return String(name || '')
    .replace(/[\\/:*?"<>|\r\n\t]/g, '_')
    .replace(/<[^>]+>/g, '')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 100) || 'untitled';
}

/** 按模板生成文件名。默认 {title}_{bvid}_{owner}_{page}.mp4 */
export function renderName(
  cfg: Config,
  info: VideoInfo,
  page: number,
  quality?: number
): string {
  const part = info.pages.find((p) => p.page === page)?.part || info.title;
  // 多 P 时把分 P 标题拼进 title，避免同名
  const title = info.pages.length > 1 && part !== info.title ? `${info.title}_${part}` : info.title;

  const vars: Record<string, string> = {
    title: sanitize(title),
    bvid: info.bvid,
    aid: String(info.aid),
    owner: sanitize(info.owner),
    ownerMid: String(info.ownerMid),
    page: String(page),
    part: sanitize(part),
    quality: quality ? String(quality) : '',
    cid: String(info.pages.find((p) => p.page === page)?.cid || ''),
  };

  let name = cfg.namingTemplate;
  for (const [k, v] of Object.entries(vars)) {
    name = name.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
  }
  // 清理未替换的变量，保证扩展名
  name = name.replace(/\{[^}]+\}/g, '');
  if (!/\.mp4$/i.test(name)) name += '.mp4';
  return sanitize(name);
}
