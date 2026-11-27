/**
 * `-p` 选择语法解析。
 *
 * 语法（序号均从 1 开始）：
 *   4          单个
 *   4,5,6      列表
 *   4-6        连续范围
 *   4(2)       第 4 项的第 2 分 P
 *   4(1,3-5)   第 4 项的第 1、3、4、5 分 P
 *   4,5(2)     第 4 项全部分 P + 第 5 项的第 2 分 P
 *   4-6(2)     第 4~6 项各自第 2 分 P
 *
 * 语义随上下文变化：
 *   - 合集/系列/用户：序号 = 视频在列表中的位置；括号 = 该视频的分 P。
 *   - 单 BV：序号 = 分 P 号；括号忽略（无意义）。
 *   - 未提供选择：全部下载。
 */

export interface SelectionEntry {
  /** 起始序号（含）。 */
  from: number;
  /** 结束序号（含），单个时等于 from。 */
  to: number;
  /** 该条目选中的分 P；undefined 表示全部分 P。 */
  pages?: number[];
}

export interface Selection {
  entries: SelectionEntry[];
  raw: string;
}

/** 解析一个「数字或范围」片段，如 `4` 或 `4-6`。 */
function parseRange(token: string, label: string): { from: number; to: number } {
  const m = token.trim().match(/^(\d+)\s*-\s*(\d+)$/);
  if (m) {
    const from = parseInt(m[1], 10);
    const to = parseInt(m[2], 10);
    if (from < 1 || to < 1) throw new Error(`${label}序号必须大于 0: ${token}`);
    if (from > to) throw new Error(`${label}范围起点不能大于终点: ${token}`);
    return { from, to };
  }
  if (!/^\d+$/.test(token.trim())) {
    throw new Error(`${label}格式无效: "${token}"（应为数字或 起-止 范围）`);
  }
  const n = parseInt(token.trim(), 10);
  if (n < 1) throw new Error(`${label}序号必须大于 0: ${token}`);
  return { from: n, to: n };
}

/** 按顶层逗号切分（忽略括号内的逗号）。 */
function splitTopLevel(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let buf = '';
  for (const ch of input) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(buf);
      buf = '';
    } else {
      buf += ch;
    }
  }
  parts.push(buf);
  return parts.map((s) => s.trim()).filter(Boolean);
}

/** 解析括号内的分 P 列表，如 `2` 或 `1,3-5`。 */
function parsePages(inner: string): number[] {
  const out = new Set<number>();
  for (const token of splitTopLevel(inner)) {
    const { from, to } = parseRange(token, '分 P');
    for (let i = from; i <= to; i++) out.add(i);
  }
  if (out.size === 0) throw new Error('分 P 选择为空');
  return [...out].sort((a, b) => a - b);
}

/** 解析 `-p` 字符串；空字符串/undefined 返回 undefined（表示全选）。 */
export function parseSelection(input?: string): Selection | undefined {
  if (input === undefined || input === null) return undefined;
  const raw = input.trim();
  if (!raw) return undefined;
  if (/\(/.test(raw) && !/\)/.test(raw)) throw new Error('-p 语法错误: 括号未闭合');

  const entries: SelectionEntry[] = [];
  for (const token of splitTopLevel(raw)) {
    // 拆分 "序号部分" 与 "可选的分P括号"
    const parenStart = token.indexOf('(');
    let head = token;
    let pages: number[] | undefined;
    if (parenStart >= 0) {
      if (!token.endsWith(')')) throw new Error(`-p 语法错误: "${token}" 括号未闭合`);
      head = token.slice(0, parenStart);
      pages = parsePages(token.slice(parenStart + 1, -1));
    }
    const { from, to } = parseRange(head, '序号');
    entries.push({ from, to, ...(pages ? { pages } : {}) });
  }
  if (entries.length === 0) throw new Error('-p 未解析出任何序号');
  return { entries, raw };
}

/** 展开选择中的全部序号（1-based，去重升序）。 */
export function selectedIndices(selection: Selection): number[] {
  const set = new Set<number>();
  for (const e of selection.entries) {
    for (let i = e.from; i <= e.to; i++) set.add(i);
  }
  return [...set].sort((a, b) => a - b);
}

/** 某个序号对应的分 P 选择；多个条目命中时合并。undefined 表示全部分 P。 */
export function pagesForIndex(selection: Selection, index: number): number[] | undefined {
  let merged: Set<number> | undefined;
  for (const e of selection.entries) {
    if (index >= e.from && index <= e.to && e.pages) {
      merged = merged || new Set<number>();
      for (const p of e.pages) merged.add(p);
    }
  }
  return merged ? [...merged].sort((a, b) => a - b) : undefined;
}

/** 将选择展开为序号->分P 的映射（用于 dry-run 预览）。 */
export function selectionPreview(selection: Selection): string {
  return selection.entries
    .map((e) => {
      const idx = e.from === e.to ? `${e.from}` : `${e.from}-${e.to}`;
      return e.pages ? `${idx}(${e.pages.join(',')})` : idx;
    })
    .join(',');
}
