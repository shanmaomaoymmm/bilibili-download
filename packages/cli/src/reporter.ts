import * as readline from 'node:readline';
import type { Reporter, DownloadPlanItem, DownloadItemEvent, DownloadProgressEvent } from '@bili/core';
import { coverDisplay, type InspectResult } from '@bili/core';

/** 人类可读终端输出。 */
export class TerminalReporter implements Reporter {
  constructor(private jsonMode = false) {}

  log(message: string, level: 'info' | 'warn' | 'error' | 'success' = 'info'): void {
    if (this.jsonMode) {
      process.stdout.write(JSON.stringify({ type: 'log', level, message }) + '\n');
      return;
    }
    const prefix: Record<string, string> = {
      info: '', warn: '[warn] ', error: '[error] ', success: '[ok] ',
    };
    const line = prefix[level] + message;
    if (level === 'error') console.error(line);
    else console.log(line);
  }

  data(payload: Record<string, unknown>): void {
    if (payload.type === 'info' && payload.result) {
      if (this.jsonMode) {
        // Tauri 调用：原样输出，图像数据（封面 URL）保留原值供 GUI 渲染
        process.stdout.write(JSON.stringify(payload) + '\n');
        return;
      }
      // 命令行调用：图像数据换成文件名/哈希，不把 URL/图片塞进终端
      const result = payload.result as InspectResult;
      if (result.kind === 'video') {
        const safe = { ...result, pic: coverDisplay(result.pic) };
        console.log(JSON.stringify(safe, null, 2));
      } else {
        console.log(JSON.stringify(result, null, 2));
      }
      return;
    }
    if (this.jsonMode) process.stdout.write(JSON.stringify(payload) + '\n');
    else console.log(JSON.stringify(payload, null, 2));
  }

  progress(current: number, total: number, label?: string): void {
    if (this.jsonMode) {
      process.stdout.write(JSON.stringify({ type: 'progress', current, total, label }) + '\n');
      return;
    }
    process.stdout.write(`\r  [${current}/${total}] ${label || ''}   `);
    if (current >= total) process.stdout.write('\n');
  }

  /** 附加事件：下载计划清单。仅在 GUI 的 NDJSON 模式输出，终端模式静默。 */
  plan(items: DownloadPlanItem[]): void {
    if (this.jsonMode) process.stdout.write(JSON.stringify({ type: 'plan', items }) + '\n');
  }

  /** 附加事件：单个分 P 完成。仅在 GUI 的 NDJSON 模式输出，终端模式静默。 */
  item(ev: DownloadItemEvent): void {
    if (this.jsonMode) process.stdout.write(JSON.stringify({ type: 'item', ...ev }) + '\n');
  }

  /** 附加事件：单个分 P 下载进度。仅在 GUI 的 NDJSON 模式输出，终端模式静默。 */
  progressItem(ev: DownloadProgressEvent): void {
    if (this.jsonMode) process.stdout.write(JSON.stringify({ type: 'progress-item', ...ev }) + '\n');
  }

  qrcode(content: string): void {
    if (this.jsonMode) {
      process.stdout.write(JSON.stringify({ type: 'qrcode', content }) + '\n');
      return;
    }
    console.log('\n' + content + '\n');
  }

  async ask(question: string, options: string[]): Promise<number> {
    if (this.jsonMode) {
      // GUI 模式下由前端弹窗回答；CLI 的 --json 场景默认选第一项（登录）
      process.stdout.write(JSON.stringify({ type: 'ask', question, options }) + '\n');
      return 1;
    }
    console.log(`\n${question}`);
    options.forEach((o, i) => console.log(`  [${i + 1}] ${o}`));
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return new Promise((resolve) => {
      rl.question('请选择: ', (answer) => {
        rl.close();
        const n = parseInt(answer.trim(), 10);
        resolve(n >= 1 && n <= options.length ? n : 1);
      });
    });
  }
}
