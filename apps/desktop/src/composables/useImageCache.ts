/**
 * 封面图片缓存（模块级单例）。
 *
 * 任务队列的每个视频行都要显示封面：B 站 CDN 有防盗链且离线不可用，
 * 所以统一走 Rust 的 cache_cover 命令下载到项目 data/cache/covers，
 * 返回 data URL 供 <img> 直接渲染。缓存命中时 Rust 侧零子进程开销。
 *
 * 浏览器预览/CDP mock 下 invoke 不可用，失败时回退到原始 URL，
 * 保证界面不会因缓存不可用而空白。
 */
import { ref } from 'vue';
import { invoke } from '@tauri-apps/api/core';

/** url → 可渲染的 src（data URL 或原始 URL）。 */
const covers = ref<Record<string, string>>({});
const pending = new Set<string>();

/** 取封面的可渲染 src；未就绪时先返回原 URL，缓存完成后响应式更新。 */
function coverSrc(url: string): string {
  if (!url) return '';
  const hit = covers.value[url];
  if (hit) return hit;
  if (!pending.has(url)) {
    pending.add(url);
    invoke<string>('cache_cover', { url })
      .then((dataUrl) => {
        covers.value = { ...covers.value, [url]: dataUrl || url };
        pending.delete(url);
      })
      .catch(() => {
        covers.value = { ...covers.value, [url]: url };
        pending.delete(url);
      });
  }
  return covers.value[url] || url;
}

const state = { covers, coverSrc };

export function useImageCache() {
  return state;
}
