import * as readline from 'node:readline';
import type { Reporter } from '@bili/core';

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

  progress(current: number, total: number, label?: string): void {
    if (this.jsonMode) {
      process.stdout.write(JSON.stringify({ type: 'progress', current, total, label }) + '\n');
      return;
    }
    const pct = total > 0 ? Math.round((current / total) * 100) : 0;
    process.stdout.write(`\r  [${pct}%] ${label || ''}   `);
    if (current >= total) process.stdout.write('\n');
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
