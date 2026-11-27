import * as os from 'node:os';

/**
 * 进程内下载内容缓存（LRU）。
 *
 * 以 CDN 流路径（去掉每次请求都会变化的鉴权查询参数）为 key 缓存已下载流的
 * 字节；同一进程内再次请求相同流时直接写盘，不再走网络。缓存不落盘，进程退出即释放。
 */
export class MemoryDownloadCache {
  /** 系统内存 20% 的硬上限（字节）。 */
  readonly systemCapBytes: number;
  /** 实际生效上限（字节），已按配置与系统上限钳制。 */
  readonly maxBytes: number;
  /** 配置值是否被系统上限钳制。 */
  readonly clamped: boolean;

  hits = 0;
  misses = 0;

  private readonly map = new Map<string, Buffer>();
  private bytes = 0;

  constructor(configuredMB: number) {
    this.systemCapBytes = Math.floor(os.totalmem() * 0.2);
    const requestedBytes = Math.max(0, Math.floor(Number(configuredMB) || 0)) * 1024 * 1024;
    this.clamped = requestedBytes > this.systemCapBytes;
    this.maxBytes = Math.min(requestedBytes, this.systemCapBytes);
  }

  get enabled(): boolean {
    return this.maxBytes > 0;
  }

  get(key: string): Buffer | undefined {
    const data = this.map.get(key);
    if (!data) {
      this.misses++;
      return undefined;
    }
    this.hits++;
    // LRU：命中后移到末尾
    this.map.delete(key);
    this.map.set(key, data);
    return data;
  }

  canStore(byteLength: number): boolean {
    return byteLength > 0 && byteLength <= this.maxBytes;
  }

  /** 在读取文件进内存之前先腾出空间，保证缓存占用不越过上限。 */
  evictFor(byteLength: number): void {
    while (this.bytes + byteLength > this.maxBytes && this.map.size) {
      const oldest = this.map.keys().next().value as string;
      const old = this.map.get(oldest);
      if (old) {
        this.map.delete(oldest);
        this.bytes -= old.byteLength;
      }
    }
  }

  set(key: string, data: Buffer): void {
    if (!this.canStore(data.byteLength)) return;
    this.evictFor(data.byteLength);
    const prev = this.map.get(key);
    if (prev) {
      this.map.delete(key);
      this.bytes -= prev.byteLength;
    }
    this.map.set(key, data);
    this.bytes += data.byteLength;
  }

  get usedBytes(): number {
    return this.bytes;
  }

  clear(): void {
    this.map.clear();
    this.bytes = 0;
  }
}

/** MB 展示，便于日志核对配置是否被钳制。 */
export function formatCacheMB(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(0)}MB`;
}
