#!/usr/bin/env node
import { Command, Option } from 'commander';
import { run, createQrLogin, getLoginState, pollQrLogin, clearCookies } from '@bili/core';
import type { RunOptions } from '@bili/core';
import { TerminalReporter } from './reporter';

const program = new Command();

program
  .name('bili-dl')
  .description('Portable Bilibili downloader (BV / user / season / series)')
  .version('0.1.1')
  .option('-d, --dir <path>', '下载目录（默认 ./download）')
  .option('--concurrency <n>', '并发数，默认取配置文件（初始 2）')
  .option('-dc, --codec <codec...>', '视频编码优先级：avc（默认）/ hevc / av1；可跟多个按序回退，如 -dc av1 hevc')
  .addOption(new Option('-c <value>', '已废弃：编码请用 -dc，并发请用 --concurrency').hideHelp())
  .option('-q, --quality <level>', '清晰度：360/480/720/1080/1080+/4k/8k（不填=实际最高；缺档自动升一级）')
  .option('--all-pages', '下载多 P 视频的全部分 P')
  .option('-p, --pages <spec>', '选择下载项：合集按视频序号、单BV按分P号，如 4,5,6 / 4-6 / 4,5(2)')
  .option('--dry-run', '只解析不下载')
  .option('-f, --force', '强制重新下载并覆盖已存在的文件（旧低画质文件可用此重新下载）')
  .option('--guest', '跳过登录提示，以游客模式运行')
  .option('--json', '输出 NDJSON（供 GUI 消费）')
  .option('--max-pages <n>', '用户空间最多翻页数', parseInt)
  .addOption(
    new Option('--kind <type>', 'info 命令按指定类型解释输入：video/user/season/series；GUI 按选项卡传入')
      .choices(['video', 'user', 'season', 'series']),
  );

function makeRun(command: string) {
  return async (inputs: string[], opts: any) => {
    // commander 子命令的 action opts 不含全局选项，需手动合并 program.opts()
    opts = { ...program.opts(), ...opts };
    const reporter = new TerminalReporter(!!opts.json);
    try {
      if (opts.c !== undefined) {
        throw new Error('-c 已不再支持：编码请用 -dc <avc|hevc|av1>，并发请用 --concurrency <n>');
      }
      let concurrency: number | undefined;
      if (opts.concurrency !== undefined) {
        concurrency = Number(String(opts.concurrency).trim());
        if (!Number.isInteger(concurrency) || concurrency < 1) {
          throw new Error(`并发数必须是正整数，收到 "${opts.concurrency}"`);
        }
      }
      const options: RunOptions = {
        dir: opts.dir,
        concurrency,
        quality: opts.quality,
        codec: opts.codec,
        allPages: opts.allPages,
        pages: opts.pages,
        dryRun: opts.dryRun,
        force: opts.force,
        guest: opts.guest,
        maxPages: opts.maxPages,
      };
      const result = await run(command, inputs, options, reporter);
      if (opts.json) {
        // 附加产物文件清单与目录，供 GUI 做「删除任务时可选删除文件」；
        // 纯附加字段，不改变任何命令的参数、类型判断或输出语义。
        const done: Record<string, unknown> = { type: 'done', command };
        if (result.outcome) {
          done.files = result.outcome.files;
          done.dir = result.outcome.dir;
        }
        process.stdout.write(JSON.stringify(done) + '\n');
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
  .description('按合集链接或 season_id 下载（与 series 的 ID 会重合，必须显式选命令）')
  .action(makeRun('season'));

program
  .command('series <targets...>')
  .description('按视频列表链接或 series_id 下载（与 season 的 ID 会重合，必须显式选命令）')
  .action(makeRun('series'));

program
  .command('info <target>')
  .description('解析视频/UP主/合集信息，不下载（GUI 用于填充下载表单）')
  .action(async (target: string) => {
    const opts = { ...program.opts() };
    const reporter = new TerminalReporter(!!opts.json);
    try {
      await run('info', [target], { maxPages: opts.maxPages, kind: opts.kind }, reporter);
      if (opts.json) {
        process.stdout.write(JSON.stringify({ type: 'done', command: 'info' }) + '\n');
      }
    } catch (e: any) {
      const msg = e?.message || String(e);
      reporter.log(msg, 'error');
      if (opts.json) process.stdout.write(JSON.stringify({ type: 'error', message: msg }) + '\n');
      process.exitCode = 1;
    }
  });

program
  .command('items <bvids...>')
  .description('批量查询列表项详情（分 P/时长/封面），供 GUI 视口懒加载')
  .action(async (bvids: string[]) => {
    const opts = { ...program.opts() };
    const reporter = new TerminalReporter(!!opts.json);
    try {
      await run('items', bvids, {}, reporter);
      if (opts.json) {
        process.stdout.write(JSON.stringify({ type: 'done', command: 'items' }) + '\n');
      }
    } catch (e: any) {
      const msg = e?.message || String(e);
      reporter.log(msg, 'error');
      if (opts.json) process.stdout.write(JSON.stringify({ type: 'error', message: msg }) + '\n');
      process.exitCode = 1;
    }
  });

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
  .command('auth <action> [arg]')
  .description('登录态查询与二维码登录（GUI 通过 --json 消费）')
  .action(async (action: string, arg?: string) => {
    const global = program.opts();
    const reporter = new TerminalReporter(!!global.json);
    try {
      if (action === 'status') {
        reporter.data({ type: 'auth-status', state: await getLoginState() });
      } else if (action === 'qr-start') {
        const ticket = await createQrLogin();
        if (global.json) {
          reporter.data({
            type: 'auth-qr',
            key: ticket.key,
            url: ticket.url,
            qrDataUrl: ticket.qrDataUrl,
          });
        } else {
          console.log(`请用B站 App 扫码: ${ticket.url}`);
        }
      } else if (action === 'qr-poll') {
        if (!arg) throw new Error('缺少二维码 key：auth qr-poll <key>');
        reporter.data({ type: 'auth-poll', ...(await pollQrLogin(arg)) });
      } else if (action === 'logout') {
        clearCookies();
        reporter.data({ type: 'auth-logout', state: { isLogin: false } });
        reporter.log('已退出登录，本地 Cookie 已清除', 'success');
      } else {
        throw new Error(`未知 auth 操作：${action}`);
      }
    } catch (e: any) {
      const msg = e?.message || String(e);
      reporter.log(msg, 'error');
      if (global.json) process.stdout.write(JSON.stringify({ type: 'error', message: msg }) + '\n');
      process.exitCode = 1;
    }
  });

program
  .command('config [key] [values...]')
  .description('查看或修改配置（config codec av1 hevc 可设置编码优先级）')
  .action((key?: string, values?: string[]) => {
    const global = program.opts();
    const reporter = new TerminalReporter(!!global.json);
    run('config', key ? [key, ...(values || [])] : [], {}, reporter).catch((e) => {
      reporter.log(e?.message || String(e), 'error');
      process.exitCode = 1;
    });
  });

program.parseAsync(process.argv);
