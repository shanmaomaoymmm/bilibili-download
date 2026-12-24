import { common } from '@kit.AbilityKit';
import { preferences } from '@kit.ArkData';
import { fileIo as fs, picker, fileUri, fileShare, ReadOptions, WriteOptions } from '@kit.CoreFileKit';
import { webview } from '@kit.ArkWeb';
import { BiliService } from './BiliService';
import { ViewData } from '../model/BiliModels';

interface InvokeEnvelope {
  cmd: string;
  args: Record<string, Object>;
}

interface PlatformInfo {
  id: string;
  label: string;
  icon: string;
}

/**
 * 桌面端 dist 的本地命令后端。
 * 实现与 Tauri src-tauri/src/main.rs 同名的命令，让同一份 Vue 界面在鸿蒙端本地运行。
 */
export class TauriBridge {
  private context: common.UIAbilityContext;
  private service: BiliService = new BiliService();
  private controller: webview.WebviewController;
  private prefs: preferences.Preferences;

  private downloadDir: string = '';
  /** 用户通过系统 Picker 选中的目录 URI。file:// 可直接写；datashare:// 需在下载后 copy。 */
  private downloadDirUri: string = '';
  private config: Record<string, Object> = {};
  private guiConfig: Record<string, Object> = {};
  private running: boolean = false;
  private activeRunId: string = '';
  private cancelled: boolean = false;
  /** 异步命令结果表：key -> {done, data?, error?}。JS 侧轮询 poll_result 获取。 */
  private asyncResults: Record<string, Object> = {};
  private asyncSeq: number = 0;

  constructor(context: common.UIAbilityContext, controller: webview.WebviewController) {
    this.context = context;
    this.controller = controller;
    this.downloadDir = `${context.filesDir}/download`;
    this.prefs = preferences.getPreferencesSync(context, { name: 'bili_dl_config' });
    this.loadDefaults();
  }

  filesDir(): string {
    return this.context.filesDir;
  }

  getDownloadDir(): string {
    return this.downloadDir;
  }

  getDownloadDirUri(): string {
    return this.downloadDirUri;
  }

  /**
   * 把桌面 dist 的原始前端（未注入 Tauri 兼容桥）复制到应用私有 web/ 目录，
   * 供 Rust 进程内 Web 远程服务作为静态资源使用。
   */
  prepareWebAssets(): void {
    try {
      const root: string = `${this.context.filesDir}/web`;
      this.ensureDir(root);
      const manifest: Uint8Array = this.context.resourceManager.getRawFileContentSync('www/remote/files.json');
      const files: string[] = JSON.parse(this.rawText(manifest)) as string[];
      for (const rel of files) {
        const dest: string = `${root}/${rel}`;
        const idx: number = dest.lastIndexOf('/');
        this.ensureDir(dest.substring(0, idx));
        const data: Uint8Array = this.context.resourceManager.getRawFileContentSync(`www/remote/${rel}`);
        const file: fs.File = fs.openSync(dest, fs.OpenMode.CREATE | fs.OpenMode.TRUNC | fs.OpenMode.WRITE_ONLY);
        try {
          const bytes: ArrayBuffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
          fs.writeSync(file.fd, bytes);
        } finally {
          fs.closeSync(file);
        }
      }
    } catch (e) {
      console.error(`[BiliDL] 准备 Web 远程静态资源失败: ${String(e)}`);
    }
  }

  /** fileIo.mkdirSync 在目录已存在时会抛 File exists；资源目录重复初始化必须容错。 */
  private ensureDir(path: string): void {
    try {
      fs.mkdirSync(path, true);
    } catch (e) {
      // 已存在或并发创建均可忽略；真正不可写会在后续 openSync 时报错。
    }
  }

  private rawText(data: Uint8Array): string {
    let text: string = '';
    for (const byte of data) text += String.fromCharCode(byte);
    return text;
  }

  private persistPolicies(uri: string): Array<fileShare.PolicyInfo> {
    const policy: fileShare.PolicyInfo = {
      'uri': uri,
      'operationMode': fileShare.OperationMode.READ_MODE |
        fileShare.OperationMode.WRITE_MODE | fileShare.OperationMode.CREATE_MODE,
    };
    return [policy];
  }

  /** 调用系统文档选择器选择下载目录，并持久化访问授权。 */
  async chooseDownloadDir(): Promise<string | null> {
    try {
      const options: picker.DocumentSelectOptions = {
        'selectMode': picker.DocumentSelectMode.FOLDER,
        'maxSelectNumber': 1,
      };
      if (this.downloadDirUri.length > 0) options.defaultFilePathUri = this.downloadDirUri;
      const pickerInstance = new picker.DocumentViewPicker(this.context);
      const uris: Array<string> = await pickerInstance.select(options);
      if (uris.length === 0) return null;
      const uri: string = uris[0];
      try {
        await fileShare.persistPermission(this.persistPolicies(uri));
      } catch (e) {
        console.warn(`[BiliDL] 持久化目录授权失败: ${String(e)}`);
      }

      let path: string = '';
      if (uri.startsWith('file://')) {
        try {
          path = new fileUri.FileUri(uri).path;
        } catch (e) {
          path = '';
        }
      }
      this.downloadDirUri = uri;
      this.config['downloadDirUri'] = uri;
      if (path.length > 0 && this.canWriteDir(path)) {
        this.setDownloadDir(path);
      } else {
        // datashare:// 等文档 URI 无法交给 Rust std::fs 直接写，
        // 下载仍落在沙箱目录，完成后由 copyDownloadedFiles 复制到用户选中的目录。
        this.setDownloadDir(`${this.context.filesDir}/download`);
      }
      this.saveConfig();
      return this.downloadDir;
    } catch (e) {
      throw new Error(`选择下载目录失败: ${(e as Error).message ?? String(e)}`);
    }
  }

  private canWriteDir(path: string): boolean {
    try {
      fs.mkdirSync(path, true);
      const probe: string = `${path}/.bili_write_test`;
      const file: fs.File = fs.openSync(probe, fs.OpenMode.CREATE | fs.OpenMode.TRUNC | fs.OpenMode.WRITE_ONLY);
      fs.closeSync(file);
      fs.unlinkSync(probe);
      return true;
    } catch (e) {
      return false;
    }
  }

  private setDownloadDir(path: string): void {
    this.downloadDir = path;
    this.config['downloadDir'] = path;
    try {
      fs.mkdirSync(path, true);
    } catch (e) {
      // 目录不可写时仍保留配置，由后续 copy 兜底。
    }
  }

  private saveConfig(): void {
    this.prefs.putSync('config', JSON.stringify(this.config));
    this.prefs.flushSync();
  }

  /** 当下载目录是文档 URI 时，把 Rust 产物复制到用户选中的目录。 */
  async copyDownloadedFiles(files: Array<string>): Promise<void> {
    if (this.downloadDirUri.length === 0) return;
    // 已拿到可直接写的真实路径时，Rust 已直接写进所选目录，无需再复制。
    // 只有文档 URI 回退到沙箱 download/ 时才需要把产物复制过去。
    if (this.downloadDir !== `${this.context.filesDir}/download`) return;
    try {
      await fileShare.activatePermission(this.persistPolicies(this.downloadDirUri));
      // file://docs/... 不能直接交给 fs；需剥掉 scheme+authority 得到纯路径。
      const dirPath: string = this.downloadDirUri.replace(/^file:\/\/docs/, '');
      for (const file of files) {
        const name: string = file.substring(file.lastIndexOf('/') + 1);
        const source: string = file.startsWith('/') ? file : `${this.downloadDir}/${file}`;
        const destPath: string = dirPath.endsWith('/') ? `${dirPath}${name}` : `${dirPath}/${name}`;
        // 用户目录文件必须 READ_WRITE，单独 WRITE_ONLY 在鸿蒙上会被拒绝。
        const input: fs.File = fs.openSync(source, fs.OpenMode.READ_ONLY);
        const output: fs.File = fs.openSync(destPath,
          fs.OpenMode.READ_WRITE | fs.OpenMode.CREATE | fs.OpenMode.TRUNC);
        try {
          const bufSize: number = 64 * 1024;
          const buf: ArrayBuffer = new ArrayBuffer(bufSize);
          let offset: number = 0;
          let readOptions: ReadOptions = { offset: offset, length: bufSize };
          let readLen: number = fs.readSync(input.fd, buf, readOptions);
          while (readLen > 0) {
            const writeOptions: WriteOptions = { length: readLen };
            fs.writeSync(output.fd, buf, writeOptions);
            offset = offset + readLen;
            readOptions = { offset: offset, length: bufSize };
            readLen = fs.readSync(input.fd, buf, readOptions);
          }
        } finally {
          fs.closeSync(input);
          fs.closeSync(output);
        }
      }
    } catch (e) {
      console.error(`[BiliDL] 复制下载文件到所选目录失败: ${String(e)}`);
    }
  }

  emit(event: string, payload: Record<string, Object>): void {
    this.emitEvent(event, payload);
  }

  private loadDefaults(): void {
    const defaults: Record<string, Object> = {
      'concurrency': 2,
      'downloadCacheMB': 256,
      'downloadDir': this.downloadDir,
      'namingTemplate': '{title}_{bvid}_{owner}_{page}.mp4',
      'multiPageDirTemplate': '{title}_{bvid}_{owner}',
      'collectionDirTemplate': '{name}_{id}',
      'codec': ['avc', 'hevc', 'av1'],
      'quality': 'auto',
      'webRemote': false,
      'webRemotePort': 2636,
      'webRemoteUsername': '',
      'webRemoteHasPassword': false,
      'allPages': false,
      'force': false,
      'language': 'auto',
    };
    this.config = defaults;
    const guiDefaults: Record<string, Object> = {
      'language': 'auto',
      'themeMode': 'system',
      'accentMode': 'system',
      'accentColor': '#0f6cbd',
      'recentAccents': [],
    };
    this.guiConfig = guiDefaults;
    const savedGui: string = this.prefs.getSync('guiConfig', '') as string;
    if (savedGui.length > 0) {
      try {
        const obj: Record<string, Object> = JSON.parse(savedGui) as Record<string, Object>;
        for (const key of Object.keys(obj)) this.guiConfig[key] = obj[key];
      } catch (e) {
        // 忽略损坏的 GUI 配置
      }
    }
    const saved: string = this.prefs.getSync('config', '') as string;
    if (saved.length > 0) {
      try {
        const obj: Record<string, Object> = JSON.parse(saved) as Record<string, Object>;
        for (const key of Object.keys(obj)) this.config[key] = obj[key];
      } catch (e) {
        // 忽略损坏的本地配置
      }
    }
    const savedDir: string = String(this.config['downloadDir'] ?? '');
    if (savedDir.length > 0) this.downloadDir = savedDir;
    this.downloadDirUri = String(this.config['downloadDirUri'] ?? '');
    if (this.downloadDirUri.length > 0) {
      fileShare.activatePermission(this.persistPolicies(this.downloadDirUri)).catch((e: Error) => {
        console.warn(`[BiliDL] 恢复下载目录授权失败: ${e.message}`);
      });
    }
    const cookie: string = this.prefs.getSync('cookie', '') as string;
    this.service.setCookie(cookie);
    try {
      fs.mkdirSync(this.downloadDir, true);
    } catch (e) {
      // 目录已存在
    }
  }

  /** JS 侧 window.__BiliNative.invoke(payload) 的入口，返回 JSON 字符串。 */
  invoke(payload: string): string {
    let env: InvokeEnvelope;
    try {
      env = JSON.parse(payload) as InvokeEnvelope;
    } catch (e) {
      return this.err('非法调用参数');
    }
    const cmd: string = env.cmd ?? '';
    const args: Record<string, Object> = env.args ?? {};

    // 异步命令：这里不能返回 Promise（JSProxy 的 async 方法在 JS 侧只拿到数字句柄），
    // 改为立即返回 {__asyncKey}，JS 侧轮询 poll_result 取真正结果。
    if (cmd === 'inspect_video' || cmd === 'auth_status') {
      const key: string = 'a' + (this.asyncSeq++);
      const pending: Record<string, Object> = { '__asyncKey': key };
      this.asyncResults[key] = { 'done': false } as Record<string, Object>;
      this.runAsync(key, cmd, args);
      return this.ok(pending);
    }

    try {
      const data: Object | undefined = this.dispatch(cmd, args);
      return this.ok(data);
    } catch (error) {
      return this.err((error as Error).message ?? String(error));
    }
  }

  /** 执行异步命令并把结果写入 asyncResults。 */
  private runAsync(key: string, cmd: string, args: Record<string, Object>): void {
    if (cmd === 'inspect_video') {
      this.doInspect(String(args['target'] ?? ''), String(args['kind'] ?? 'video'))
        .then((data: Object) => {
          const r: Record<string, Object> = { 'done': true, 'data': data };
          this.asyncResults[key] = r;
        })
        .catch((error: Error) => {
          const r: Record<string, Object> = { 'done': true, 'error': error.message ?? String(error) };
          this.asyncResults[key] = r;
        });
    } else if (cmd === 'auth_status') {
      this.service.authStatus()
        .then((data: Record<string, Object>) => {
          this.prefs.putSync('auth', JSON.stringify(data));
          this.prefs.flushSync();
          const r: Record<string, Object> = { 'done': true, 'data': data };
          this.asyncResults[key] = r;
        })
        .catch(() => {
          const data: Record<string, Object> = { 'isLogin': false, 'hasCredentials': this.service.getCookie().length > 0 };
          const r: Record<string, Object> = { 'done': true, 'data': data };
          this.asyncResults[key] = r;
        });
    }
  }

  /** JS 侧轮询：返回 {done, data?/error?}，取到后清理。 */
  private pollResult(key: string): Object {
    const raw: Object | undefined = this.asyncResults[key];
    if (!raw) {
      const pending: Record<string, Object> = { 'done': false };
      return pending;
    }
    const rec: Record<string, Object> = raw as Record<string, Object>;
    if (rec['done'] === true) this.asyncResults[key] = { 'done': false } as Record<string, Object>;
    return rec;
  }

  /** 异步命令入口（inspect_video / auth_status），供 JS 侧 Promise 等待。 */
  async invokeAsync(payload: string): Promise<string> {
    let env: InvokeEnvelope;
    try {
      env = JSON.parse(payload) as InvokeEnvelope;
    } catch (e) {
      return this.err('非法调用参数');
    }
    const cmd: string = env.cmd ?? '';
    const args: Record<string, Object> = env.args ?? {};
    try {
      let data: Object | undefined;
      if (cmd === 'inspect_video') {
        data = await this.doInspect(String(args['target'] ?? ''), String(args['kind'] ?? 'video'));
      } else if (cmd === 'auth_status') {
        data = await this.service.authStatus();
        this.prefs.putSync('auth', JSON.stringify(data));
        this.prefs.flushSync();
      } else {
        data = this.dispatch(cmd, args);
      }
      return this.ok(data);
    } catch (error) {
      return this.err((error as Error).message ?? String(error));
    }
  }

  private ok(data: Object | undefined): string {
    if (data === undefined) return '{"ok":true}';
    return JSON.stringify({ 'ok': true, 'data': data } as Record<string, Object>);
  }

  private err(message: string): string {
    return JSON.stringify({ 'ok': false, 'error': message } as Record<string, Object>);
  }

  private remoteStatus(): Record<string, Object> {
    const status: Record<string, Object> = {
      'enabled': false, 'port': 2636, 'username': '', 'hasPassword': false,
    };
    return status;
  }

  private dispatch(cmd: string, args: Record<string, Object>): Object | undefined {
    switch (cmd) {
      // ---- 异步结果轮询 ----
      case 'poll_result':
        return this.pollResult(String(args['key'] ?? ''));

      // ---- 配置 ----
      case 'read_config':
        return this.config;
      case 'save_config':
        this.config = (args['value'] as Record<string, Object>) ?? {};
        this.prefs.putSync('config', JSON.stringify(this.config));
        this.prefs.flushSync();
        return undefined;
      case 'read_gui_config':
        return this.guiConfig;
      case 'save_gui_config':
        this.guiConfig = (args['value'] as Record<string, Object>) ?? {};
        this.prefs.putSync('guiConfig', JSON.stringify(this.guiConfig));
        this.prefs.flushSync();
        return undefined;
      case 'app_platform': {
        const platform: PlatformInfo = { id: 'harmony', label: 'HarmonyOS', icon: 'harmony' };
        return platform;
      }
      case 'max_download_cache_mb':
        return 512;
      case 'system_accent_color':
        return undefined;
      case 'choose_download_dir':
        return this.downloadDir;

      // ---- 登录态 ----
      case 'auth_status': {
        const cached: string = this.prefs.getSync('auth', '') as string;
        if (cached.length > 0) {
          try {
            return JSON.parse(cached) as Object;
          } catch (e) {}
        }
        const state: Record<string, Object> = {
          'isLogin': false, 'hasCredentials': this.service.getCookie().length > 0,
        };
        return state;
      }
      case 'auth_qr_start': {
        const qr: Record<string, Object> = {
          'image': '', 'url': '', 'message': '鸿蒙端请在设置中填入 Cookie 登录',
          'status': 'failed', 'key': '',
        };
        return qr;
      }
      case 'auth_qr_poll': {
        const poll: Record<string, Object> = { 'status': 'expired', 'state': { 'isLogin': false } as Record<string, Object> };
        return poll;
      }
      case 'auth_logout':
        this.service.setCookie('');
        this.prefs.putSync('cookie', '');
        this.prefs.putSync('auth', '{"isLogin":false}');
        this.prefs.flushSync();
        return undefined;
      case 'webauthn_list': {
        const list: Record<string, Object> = { 'credentials': [] as Array<Object> };
        return list;
      }
      case 'webauthn_revoke':
        return undefined;

      // ---- Web 远程（鸿蒙端本地运行，不启用远程服务）----
      case 'web_remote_status':
      case 'web_remote_save_config':
      case 'web_remote_set_enabled':
      case 'web_remote_reset':
      case 'web_remote_start':
      case 'web_remote_stop':
        return this.remoteStatus();

      // ---- 解析历史 ----
      case 'list_inspect_history':
        return this.readArray('history');
      case 'push_inspect_history': {
        const list: Array<Object> = this.readArray('history');
        const entry = args['entry'] as Record<string, Object> | undefined;
        if (entry) {
          const filtered: Array<Object> = list.filter((item: Object) => {
            const rec = item as Record<string, Object>;
            return rec['bvid'] !== entry['bvid'];
          });
          filtered.unshift(entry);
          this.writeArray('history', filtered.slice(0, 50));
        }
        return undefined;
      }
      case 'delete_inspect_history': {
        const bvid: string = String(args['bvid'] ?? '');
        const filtered: Array<Object> = this.readArray('history').filter((item: Object) => {
          const rec = item as Record<string, Object>;
          return rec['bvid'] !== bvid;
        });
        this.writeArray('history', filtered);
        return undefined;
      }
      case 'clear_inspect_history':
        this.writeArray('history', []);
        return undefined;

      // ---- 下载队列 ----
      case 'list_download_queue':
        return this.readArray('queue');
      case 'upsert_download_queue': {
        const list: Array<Object> = this.readArray('queue');
        const task = args['task'] as Record<string, Object> | undefined;
        if (task) {
          const id: string = String(task['id'] ?? '');
          const idx: number = list.findIndex((item: Object) => (item as Record<string, Object>)['id'] === id);
          if (idx >= 0) list[idx] = task; else list.unshift(task);
          this.writeArray('queue', list);
        }
        return undefined;
      }
      case 'clear_download_queue':
        this.writeArray('queue', []);
        return undefined;
      case 'delete_download_tasks':
        return 0;
      case 'remove_task_files':
        return 0;
      case 'clean_partial_files':
        return 0;

      // ---- 文件 / 系统 ----
      case 'cache_cover':
        return '';
      case 'open_video_file':
      case 'open_user_space':
      case 'open_download_page':
      case 'show_in_folder':
        return undefined;
      case 'shutdown_app':
        this.emit('close-requested', {});
        return undefined;

      // ---- 核心：视频解析（走 invokeAsync）----
      case 'inspect_video':
        return undefined;

      // ---- 核心：run_cli 异步下载（立即返回，进度由事件推送）----
      case 'run_cli': {
        const cliArgs: Array<string> = (args['args'] as Array<string>) ?? [];
        // 前端 invoke('run_cli', {args, runId}) 传的是驼峰 runId
        const runId: string = String(args['runId'] ?? args['run_id'] ?? '');
        this.startDownload(cliArgs, runId);
        return undefined;
      }
      case 'cancel_cli':
        this.cancelled = true;
        return false;
      case 'cli_status': {
        const status: Record<string, Object> = { 'runId': this.activeRunId, 'running': this.running };
        return status;
      }

      default:
        return undefined;
    }
  }

  private async doInspect(target: string, kind: string): Promise<Object> {
    const match: RegExpMatchArray | null = target.match(/[Bb][Vv][0-9A-Za-z]{10}/);
    if (!match || kind !== 'video') {
      throw new Error('鸿蒙端当前仅支持 BV 号 / 视频链接解析');
    }
    const bvid: string = match[0];
    const response = await this.service.view(bvid);
    if (response.code !== 0 || response.data === null) {
      throw new Error(response.message || '解析失败');
    }
    const data: ViewData = response.data;
    const pages = await Promise.all(data.pages.map((p) => this.service.inspectPage(bvid, p)));
    const result: Record<string, Object> = {
      'kind': 'video',
      'bvid': data.bvid,
      'title': data.title,
      'owner': data.owner.name,
      'ownerMid': data.owner.mid,
      'pic': data.pic,
      'pages': pages,
    };
    return result;
  }

  private async startDownload(cliArgs: Array<string>, runId: string): Promise<void> {
    if (this.running) {
      const e: Record<string, Object> = { 'type': 'error', 'message': '已有任务正在下载' };
      this.emitLine(runId, e);
      this.emitDone(runId, 1);
      return;
    }
    this.running = true;
    this.activeRunId = runId;
    this.cancelled = false;

    try {
      const kind: string = cliArgs.length > 0 ? cliArgs[0] : 'video';
      const bvid: string = cliArgs.length > 1 ? cliArgs[1] : '';
      if (kind !== 'video' || bvid.length === 0) {
        throw new Error('鸿蒙端当前仅支持单视频下载（video <BV号>）');
      }
      const pages: Array<number> = [1];
      let qn: number = 80;
      for (let i = 2; i < cliArgs.length; i++) {
        const a: string = cliArgs[i];
        if (a === '-p' || a === '--pages') {
          const raw: string = String(cliArgs[i + 1] ?? '1');
          pages.splice(0, pages.length, ...raw.split(',').map((s: string) => Number(s.trim()) || 1));
          i++;
        } else if (a === '-q' || a === '--quality') {
          qn = this.qualityToQn(String(cliArgs[i + 1] ?? 'auto'));
          i++;
        }
      }

      const infoResponse = await this.service.view(bvid);
      if (infoResponse.code !== 0 || infoResponse.data === null) {
        throw new Error(infoResponse.message || '获取视频信息失败');
      }
      const info: ViewData = infoResponse.data;

      const planItems: Array<Record<string, Object>> = [];
      for (const p of pages) {
        const pageInfo = info.pages.find((x) => x.page === p);
        const safeTitle: string = info.title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
        const fileName: string = `${safeTitle}_p${p}.mp4`;
        const item: Record<string, Object> = {
          'bvid': bvid, 'page': p, 'title': pageInfo ? pageInfo.part : info.title,
          'videoTitle': info.title, 'part': pageInfo ? pageInfo.part : '',
          'pic': info.pic, 'file': fileName, 'relPath': fileName,
          'owner': info.owner.name, 'source': 'video', 'collectionName': '',
          'collectionKind': '', 'index': 0,
        };
        planItems.push(item);
      }
      const planEvent: Record<string, Object> = { 'type': 'plan', 'items': planItems };
      this.emitLine(runId, planEvent);

      const total: number = pages.length;
      let current: number = 0;
      const files: Array<string> = [];
      for (const p of pages) {
        current++;
        const pageInfo = info.pages.find((x) => x.page === p);
        const cid: number = pageInfo ? pageInfo.cid : 0;
        const safeTitle: string = info.title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
        const fileName: string = `${safeTitle}_p${p}.mp4`;
        const filePath: string = `${this.downloadDir}/${fileName}`;
        const logEvent: Record<string, Object> = {
          'type': 'log', 'level': 'info', 'message': `正在下载 P${p}：${pageInfo ? pageInfo.part : info.title}`,
        };
        this.emitLine(runId, logEvent);

        const playResponse = await this.service.playUrl(bvid, cid, qn);
        if (playResponse.code !== 0 || playResponse.data === null || playResponse.data.durl.length === 0) {
          throw new Error(`P${p} 取播放地址失败：${playResponse.message}`);
        }
        const url: string = playResponse.data.durl[0].url;
        const size: number = playResponse.data.durl[0].size;
        const referer: string = `https://www.bilibili.com/video/${bvid}/`;

        const file = fs.openSync(filePath, fs.OpenMode.READ_WRITE | fs.OpenMode.CREATE | fs.OpenMode.TRUNC);
        try {
          const chunkSize: number = 2 * 1024 * 1024;
          let start: number = 0;
          while (start < size) {
            if (this.cancelled) throw new Error('下载已取消');
            const end: number = Math.min(start + chunkSize - 1, size - 1);
            const buffer: ArrayBuffer = await this.service.fetchRange(url, referer, start, end);
            fs.writeSync(file.fd, buffer, { offset: start });
            start += buffer.byteLength;
            const percent: number = Math.round(start * 100 / size);
            const progressItem: Record<string, Object> = {
              'type': 'progress-item', 'bvid': bvid, 'page': p, 'file': fileName,
              'percent': percent, 'stage': 'video',
            };
            this.emitLine(runId, progressItem);
            const progress: Record<string, Object> = { 'type': 'progress', 'current': current, 'total': total, 'label': `P${p}` };
            this.emitLine(runId, progress);
          }
        } finally {
          fs.closeSync(file);
        }
        const itemEvent: Record<string, Object> = { 'type': 'item', 'bvid': bvid, 'page': p, 'file': fileName, 'status': 'done' };
        this.emitLine(runId, itemEvent);
        files.push(fileName);
      }

      const doneEvent: Record<string, Object> = { 'type': 'done', 'files': files, 'dir': this.downloadDir };
      this.emitLine(runId, doneEvent);
      this.emitDone(runId, 0);
    } catch (error) {
      const message: string = (error as Error).message ?? String(error);
      const errorEvent: Record<string, Object> = { 'type': 'error', 'message': message };
      this.emitLine(runId, errorEvent);
      this.emitDone(runId, 1);
    } finally {
      this.running = false;
      this.activeRunId = '';
    }
  }

  private qualityToQn(token: string): number {
    const map: Record<string, number> = { 'auto': 80, '360': 16, '480': 32, '720': 64, '1080': 80, '1080+': 112, '4k': 120, '8k': 127 };
    return map[token] ?? 80;
  }

  private emitLine(runId: string, event: Record<string, Object>): void {
    const payload: Record<string, Object> = { 'run_id': runId, 'line': JSON.stringify(event) };
    this.emit('cli-line', payload);
  }

  private emitDone(runId: string, code: number): void {
    const payload: Record<string, Object> = { 'run_id': runId, 'code': code };
    this.emit('cli-done', payload);
  }

  private emitEvent(event: string, payload: Record<string, Object>): void {
    const script: string = `window.__biliEmit(${JSON.stringify(event)}, ${JSON.stringify(JSON.stringify(payload))})`;
    this.controller.runJavaScript(script).catch(() => {});
  }

  private readArray(key: string): Array<Object> {
    const raw: string = this.prefs.getSync(key, '[]') as string;
    try {
      return JSON.parse(raw) as Array<Object>;
    } catch (e) {
      return [];
    }
  }

  private writeArray(key: string, value: Array<Object>): void {
    this.prefs.putSync(key, JSON.stringify(value));
    this.prefs.flushSync();
  }
}
