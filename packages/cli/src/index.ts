#!/usr/bin/env node
import { Command } from 'commander';
import { run } from '@bili/core';
import type { RunOptions } from '@bili/core';
import { TerminalReporter } from './reporter';

const program = new Command();

program
  .name('bili-dl')
  .description('Portable Bilibili downloader (BV / user / season / series)')
  .version('0.1.0')
  .option('-d, --dir <path>', '下载目录（默认 ./download）')
  .option('-c, --concurrency <n>', '并发数', parseInt)
  .option('-q, --quality <n>', '清晰度代码（0=自动最高）', parseInt)
  .option('--all-pages', '下载多 P 视频的全部分 P')
  .option('-p, --pages <spec>', '选择下载项：合集按视频序号、单BV按分P号，如 4,5,6 / 4-6 / 4,5(2)')
  .option('--dry-run', '只解析不下载')
  .option('--guest', '跳过登录提示，以游客模式运行')
  .option('--json', '输出 NDJSON（供 GUI 消费）')
  .option('--max-pages <n>', '用户空间最多翻页数', parseInt);

function makeRun(command: string) {
  return async (inputs: string[], opts: any) => {
    // commander 子命令的 action opts 不含全局选项，需手动合并 program.opts()
    opts = { ...program.opts(), ...opts };
    const reporter = new TerminalReporter(!!opts.json);
    const options: RunOptions = {
      dir: opts.dir,
      concurrency: opts.concurrency,
      quality: opts.quality,
      allPages: opts.allPages,
      pages: opts.pages,
      dryRun: opts.dryRun,
      guest: opts.guest,
      maxPages: opts.maxPages,
    };
    try {
      await run(command, inputs, options, reporter);
      if (opts.json) {
        process.stdout.write(JSON.stringify({ type: 'done', command }) + '\n');
      }
    } catch (e: any) {
      const msg = e?.message || String(e);
      reporter.log(msg, 'error');
      if (opts.json) process.stdout.write(JSON.stringify({ type: 'error', message: msg }) + '\n');
      process.exitCode = 1;
    }
  };
}

program
  .command('video <targets...>')
  .description('按 BV 号或视频链接下载')
  .action(makeRun('video'));

program
  .command('user <targets...>')
  .description('按用户空间链接或 UID 下载全部投稿')
  .action(makeRun('user'));

program
  .command('season <targets...>')
  .description('按合集链接或 season_id 下载')
  .action(makeRun('season'));

program
  .command('series <targets...>')
  .description('按播放列表链接或 series_id 下载')
  .action(makeRun('series'));

program
  .command('login')
  .description('扫码登录并保存 Cookie')
  .action(async (opts: any) => {
    const global = program.opts();
    const reporter = new TerminalReporter(!!global.json);
    try {
      await run('login', [], { guest: false }, reporter);
    } catch (e: any) {
      reporter.log(e?.message || String(e), 'error');
      process.exitCode = 1;
    }
  });

program
  .command('config [key] [value]')
  .description('查看或修改配置')
  .action((key?: string, value?: string) => {
    const global = program.opts();
    const reporter = new TerminalReporter(!!global.json);
    run('config', key ? [key, value || ''] : [], {}, reporter).catch((e) => {
      reporter.log(e?.message || String(e), 'error');
      process.exitCode = 1;
    });
  });

program.parseAsync(process.argv);
