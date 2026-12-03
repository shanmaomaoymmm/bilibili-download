/**
 * B 站 CDN 图片缓存（模块级单例）。
 *
 * 队列封面和用户头像都来自 B 站 CDN：有防盗链，且 Win7 自带的旧版 WebView2
 * 对 CDN 的 TLS/图片解码不稳定。统一走 Rust 的 cache_cover 命令下载到项目
 * data/cache/covers，返回 data URL 供 <img> 直接渲染；缓存命中时零子进程开销。
 *
 * 浏览器预览/CDP mock / 鸿蒙端 invoke 不可用时回退到原始 URL，
 * 保证界面不会因缓存不可用而空白。
 */
import { ref } from 'vue';
import { invoke } from '../bridge';

/** url → 可渲染的 src（data URL 或原始 URL）。 */
const images = ref<Record<string, string>>({});
const pending = new Set<string>();

/** 取 B 站图片的可渲染 src；未就绪时先返回原 URL，缓存完成后响应式更新。 */
function imageSrc(url: string): string {
  if (!url) return '';
  const hit = images.value[url];
  if (hit) return hit;
  if (!pending.has(url)) {
    pending.add(url);
    invoke<string>('cache_cover', { url })
      .then((dataUrl) => {
        images.value = { ...images.value, [url]: dataUrl || url };
        pending.delete(url);
      })
      .catch(() => {
        images.value = { ...images.value, [url]: url };
        pending.delete(url);
      });
  }
  return images.value[url] || url;
}

/** 兼容既有队列封面的命名。 */
const coverSrc = imageSrc;

const state = { images, imageSrc, coverSrc };

export function useImageCache() {
  return state;
}
