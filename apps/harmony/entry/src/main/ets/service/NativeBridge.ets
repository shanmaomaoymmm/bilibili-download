import { invoke as rustInvoke, setDataDir, takeEvents } from 'libbili_native.so';
import { window } from '@kit.ArkUI';
import { TauriBridge } from './TauriBridge';
import { DebugConfig } from './DebugConfig';

interface InvokeEnvelope {
  cmd: string;
  args: Record<string, Object>;
}

interface PendingResult {
  done: boolean;
  data?: Object | null;
  error?: string;
}

interface AsyncKeyResult {
  __asyncKey: string;
}

interface NotDoneResult {
  done: boolean;
}

interface FailedResult {
  done: boolean;
  error: string;
}

interface PollDataResult {
  done: boolean;
  data: Object | null;
}

interface ConfigPatch {
  downloadDir: string;
  downloadDirUri: string;
}

interface SaveConfigArgs {
  value: ConfigPatch;
}

interface OkEnvelope {
  ok: boolean;
  data: Object | null;
}

interface DebugInfo {
  buildMode: string;
  webDebugging: boolean;
  dataDir: string;
  commands: number;
  errors: number;
  events: number;
  pending: number;
}

interface ErrorEnvelope {
  ok: boolean;
  error: string;
}

/**
 * 注入到 ArkWeb 的 JSProxy 对象。
 * 必须是具名类实例，内联对象字面量在 ArkTS 下方法不会被正确导出。
 *
 * 命令主链路已经交给 Rust CLI 核心（NAPI .so）：
 *   JS invoke -> NativeBridge.invoke -> Rust NativeRuntime.invoke -> bili-cli
 * ArkTS 侧只保留少量窗口/目录命令，并负责把 Rust 事件泵回 WebView。
 */
export class NativeBridge {
  private backend: TauriBridge;
  private results: Map<string, PendingResult> = new Map<string, PendingResult>();
  private seq: number = 0;
  private pumpTimer: number = -1;
  private commandCount: number = 0;
  private errorCount: number = 0;
  private eventCount: number = 0;

  constructor(backend: TauriBridge) {
    this.backend = backend;
    setDataDir(backend.filesDir());
    backend.prepareWebAssets();
    this.pumpTimer = setInterval(() => {
      this.pumpEvents();
    }, 120);
  }

  invoke(payload: string): string {
    let envelope: InvokeEnvelope;
    try {
      envelope = JSON.parse(payload) as InvokeEnvelope;
    } catch (e) {
      return this.okError('桥接参数不是合法 JSON');
    }

    const cmd: string = envelope.cmd ?? '';
    const args: Record<string, Object> = envelope.args ?? {};
    this.commandCount++;
    DebugConfig.log(`invoke ${cmd}`);

    if (cmd === 'poll_result') {
      return this.pollResult(String(args['key'] ?? ''));
    }

    // 纯 GUI 命令仍由 ArkTS 处理，避免 Rust 侧误判为未知命令。
    if (cmd === 'choose_download_dir') {
      const dirKey: string = 'd' + (++this.seq);
      this.results.set(dirKey, { done: false });
      this.backend.chooseDownloadDir()
        .then(async (picked: string | null) => {
          if (picked !== null && picked.length > 0) {
            // TauriBridge 只更新自己的 prefs；Rust 核心的 config.json 必须同步，
            // 否则 run_cli 仍按旧 downloadDir 落盘。
            const patch: ConfigPatch = {
              downloadDir: picked,
              downloadDirUri: this.backend.getDownloadDirUri(),
            };
            const saveArgs: SaveConfigArgs = { value: patch };
            await rustInvoke('save_config', JSON.stringify(saveArgs));
          }
          this.results.set(dirKey, { done: true, data: picked ?? null });
        })
        .catch((e: Error) => {
          this.errorCount++;
          DebugConfig.warn(`choose_download_dir 失败: ${e.message}`);
          this.results.set(dirKey, { done: true, error: e.message });
        });
      const dirAsyncKey: AsyncKeyResult = { __asyncKey: dirKey };
      return this.ok(dirAsyncKey);
    }
    if (cmd === 'shutdown_app') {
      this.backend.emit('close-requested', {});
      return this.ok(undefined);
    }

    // 自绘标题栏的窗口操作：同步执行，保证 startMoving 赶上按下的那一刻。
    if (cmd === 'window_minimize' || cmd === 'window_toggle_maximize' ||
        cmd === 'window_start_move' || cmd === 'window_is_maximized') {
      const mainWindow: window.Window | undefined = AppStorage.get<window.Window>('harmonyWindow');
      if (mainWindow === undefined) return this.ok(false);
      try {
        if (cmd === 'window_minimize') {
          mainWindow.minimize();
          return this.ok(undefined);
        }
        if (cmd === 'window_start_move') {
          mainWindow.startMoving();
          return this.ok(undefined);
        }
        const maximized: boolean = mainWindow.getWindowStatus() === window.WindowStatusType.MAXIMIZE;
        if (cmd === 'window_toggle_maximize') {
          if (maximized) mainWindow.recover();
          else mainWindow.maximize();
          return this.ok(undefined);
        }
        return this.ok(maximized);
      } catch (e) {
        this.errorCount++;
        DebugConfig.warn(`窗口命令 ${cmd} 失败: ${String(e)}`);
        console.error(`[BiliDL] 窗口命令 ${cmd} 失败: ${String(e)}`);
        return this.ok(false);
      }
    }

    const key: string = 'r' + (++this.seq);
    this.results.set(key, { done: false });
    rustInvoke(cmd, JSON.stringify(args))
      .then((json: string) => {
        try {
          this.results.set(key, { done: true, data: JSON.parse(json) as Object });
        } catch (e) {
          this.errorCount++;
          DebugConfig.warn(`${cmd} 返回不是合法 JSON: ${String(e)}`);
          this.results.set(key, { done: true, error: 'Rust 返回不是合法 JSON：' + String(e) });
        }
      })
      .catch((e: Error) => {
        this.errorCount++;
        DebugConfig.warn(`${cmd} 失败: ${e.message}`);
        this.results.set(key, { done: true, error: e.message });
      });

    // JS 侧 asyncInvoke 会拿这个 key 轮询 poll_result。
    const asyncKey: AsyncKeyResult = { __asyncKey: key };
    return this.ok(asyncKey);
  }

  invokeAsync(payload: string): Promise<string> {
    return Promise.resolve(this.invoke(payload));
  }

  private pollResult(key: string): string {
    const result: PendingResult | undefined = this.results.get(key);
    if (!result || !result.done) {
      const pending: NotDoneResult = { done: false };
      return this.ok(pending);
    }
    this.results.delete(key);
    if (result.error !== undefined) {
      const failed: FailedResult = { done: true, error: result.error };
      return this.ok(failed);
    }
    const finished: PollDataResult = { done: true, data: result.data ?? null };
    return this.ok(finished);
  }

  private pumpEvents(): void {
    let events: string[];
    try {
      events = takeEvents();
    } catch (e) {
      return;
    }
    for (const raw of events) {
      this.eventCount++;
      try {
        const item = JSON.parse(raw) as Record<string, Object>;
        const event: string = String(item['event'] ?? '');
        const payload: Record<string, Object> = (item['payload'] as Record<string, Object>) ?? {};
        if (event === 'cli-line') {
          this.handleCliLine(payload);
        }
        if (event.length > 0) this.backend.emit(event, payload);
      } catch (e) {
        // 单条事件解析失败不影响后续事件。
      }
    }
  }

  private handleCliLine(payload: Record<string, Object>): void {
    try {
      const line: Object | undefined = JSON.parse(String(payload['line'] ?? '')) as Object;
      if (!line) return;
      const record: Record<string, Object> = line as Record<string, Object>;
      if (record['type'] !== 'done') return;
      const files: Array<string> = (record['files'] as Array<string>) ?? [];
      if (files.length > 0) {
        this.backend.copyDownloadedFiles(files).catch((e: Error) => {
          console.error(`[BiliDL] 复制下载文件失败: ${e.message}`);
        });
      }
    } catch (e) {
      // 非 JSON CLI 行（日志/提示）忽略。
    }
  }

  /** 供调试面板展示；只汇总计数与路径，不打印 Cookie/鉴权参数。 */
  debugInfo(): string {
    const info: DebugInfo = {
      buildMode: DebugConfig.buildMode,
      webDebugging: DebugConfig.webDebugging,
      dataDir: this.backend.filesDir(),
      commands: this.commandCount,
      errors: this.errorCount,
      events: this.eventCount,
      pending: this.results.size,
    };
    return JSON.stringify(info);
  }

  private ok(data?: Object | null): string {
    const envelope: OkEnvelope = { ok: true, data: data ?? null };
    return JSON.stringify(envelope);
  }

  private okError(message: string): string {
    const envelope: ErrorEnvelope = { ok: false, error: message };
    return JSON.stringify(envelope);
  }
}
