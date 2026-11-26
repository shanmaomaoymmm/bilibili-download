import type { Config, CollectionMeta } from '../types';
import type { VideoInfo } from '../bili/api';

/** 文件名主体最大长度（不含扩展名）；目录名最大长度。留出余量避免超长路径。 */
const MAX_NAME = 90;
const MAX_DIR = 60;

/** 清理 Windows 文件名非法字符。maxLen 控制单段长度，避免超长路径。 */
export function sanitize(name: string, maxLen = 100): string {
  return String(name || '')
    .replace(/[\\/:*?"<>|\r\n\t]/g, '_')
    .replace(/<[^>]+>/g, '')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .slice(0, maxLen) || 'untitled';
}

/**
 * 通用模板渲染：替换 {var}、清理未识别变量，最后清洗并限制长度。
 * @param keepExt 文件名场景传 '.mp4'：先截断主体再追加后缀，保证后缀不被截掉。
 */
function renderTemplate(
  template: string,
  vars: Record<string, string>,
  maxLen: number,
  keepExt = ''
): string {
  let name = template;
  for (const [k, v] of Object.entries(vars)) {
    name = name.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
  }
  name = name.replace(/\{[^}]+\}/g, '');
  name = sanitize(name, maxLen);
  if (keepExt && !name.toLowerCase().endsWith(keepExt.toLowerCase())) {
    // 为后缀预留长度，避免整体超限
    name = name.slice(0, maxLen - keepExt.length) + keepExt;
  }
  return name;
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
    title: sanitize(title, 40),
    bvid: info.bvid,
    aid: String(info.aid),
    owner: sanitize(info.owner, 30),
    ownerMid: String(info.ownerMid),
    page: String(page),
    part: sanitize(part, 40),
    quality: quality ? String(quality) : '',
    cid: String(info.pages.find((p) => p.page === page)?.cid || ''),
  };

  return renderTemplate(cfg.namingTemplate, vars, MAX_NAME, '.mp4');
}

/**
 * 合集/用户/系列目录名。默认 {name}_{id}。
 * 可用变量：{name} {id} {kind}
 */
export function renderCollectionDir(cfg: Config, collection: CollectionMeta): string {
  const vars: Record<string, string> = {
    name: sanitize(collection.name, MAX_DIR - String(collection.id).length - 1),
    id: String(collection.id),
    kind: collection.kind,
  };
  return renderTemplate(cfg.collectionDirTemplate, vars, MAX_DIR);
}

/**
 * 多 P 视频的目录名。默认 {title}_{bvid}_{owner}。
 * 可用变量：{title} {bvid} {aid} {owner} {ownerMid}
 */
export function renderMultiPageDir(cfg: Config, info: VideoInfo): string {
  // bvid 固定 12 字符 + 下划线，为 title/owner 预留余量
  const budget = MAX_DIR - info.bvid.length - 2;
  const ownerBudget = Math.max(8, Math.floor(budget * 0.35));
  const titleBudget = Math.max(8, budget - ownerBudget - 1);
  const vars: Record<string, string> = {
    title: sanitize(info.title, titleBudget),
    bvid: info.bvid,
    aid: String(info.aid),
    owner: sanitize(info.owner, ownerBudget),
    ownerMid: String(info.ownerMid),
  };
  return renderTemplate(cfg.multiPageDirTemplate, vars, MAX_DIR);
}
