<script setup lang="ts">
/**
 * 编码优先级拖拽排序（下载页批量栏与设置页共用）。
 *
 * 参考 Microsoft Learn 的 WinUI 拖放文档 + Fluent 动效基线：
 * - 用 Pointer Events，绕开 WebView2 中原生 HTML5 Drag & Drop 鼠标触发不稳定的问题；
 * - 拾取瞬间出现“抬起”的浮层（shadow + 1.04 scale），原位留虚线占位；
 * - 拖动中浮层跟手、目标位置显示 3px 品牌色插入线，其余卡片不动避免抖动；
 * - 松手时一次性提交排序，手动 FLIP + 200ms 减速曲线平滑归位（snap-to-position）；
 * - 键盘焦点后按 ←/→ 也能调整，作为非拖拽的等价路径。
 */
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import type { Codec } from '../types';
import FluentIcon from './FluentIcon.vue';

const props = defineProps<{ modelValue: Codec[] }>();
const emit = defineEmits<{ 'update:modelValue': [Codec[]] }>();

interface CodecDragState {
  pointerId: number;
  codec: Codec;
  el: HTMLElement;
  containerRect: DOMRect;
  baseOrder: Codec[];
  centers: number[];
  from: number;
  grabOffsetX: number;
  width: number;
  height: number;
}

let drag: CodecDragState | null = null;
let dropTimer: number | undefined;
const sortEl = ref<HTMLElement | null>(null);
const dragCodec = ref<Codec | null>(null);
const dropIndex = ref<number | null>(null);
const ghost = ref<{ x: number; y: number; width: number; height: number } | null>(null);
const justDropped = ref<Codec | null>(null);

const ghostStyle = computed(() => {
  if (!ghost.value || !drag) return {};
  const { x, y, width, height } = ghost.value;
  const origin = drag.containerRect;
  return {
    width: `${width}px`,
    height: `${height}px`,
    transform: `translate3d(${x - origin.left}px, ${y - origin.top}px, 0) scale(1.04)`,
  };
});

/** 目标索引只基于按下瞬间的中心点计算，浮层跟手时不会因布局变化来回跳。 */
function targetIndex(x: number, s: CodecDragState): number {
  let target = s.from;
  for (let i = s.from + 1; i < s.centers.length; i++) if (x >= s.centers[i]) target = i;
  for (let i = 0; i < s.from; i++) if (x <= s.centers[i]) { target = i; break; }
  return target;
}

function beginCodecDrag(c: Codec, e: PointerEvent) {
  if (e.button !== 0) return;
  const el = e.currentTarget as HTMLElement;
  const container = sortEl.value || el.parentElement;
  if (!container) return;
  const rect = el.getBoundingClientRect();
  const chips = [...container.querySelectorAll<HTMLElement>('.codec-sort-item')];
  drag = {
    pointerId: e.pointerId,
    codec: c,
    el,
    containerRect: container.getBoundingClientRect(),
    baseOrder: [...props.modelValue],
    centers: chips.map((chip) => {
      const r = chip.getBoundingClientRect();
      return r.left + r.width / 2;
    }),
    from: props.modelValue.indexOf(c),
    grabOffsetX: e.clientX - rect.left,
    width: rect.width,
    height: rect.height,
  };
  dragCodec.value = c;
  dropIndex.value = drag.from;
  ghost.value = { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
  justDropped.value = null;
  try { el.setPointerCapture?.(e.pointerId); } catch { /* 合成事件或旧 WebView 不支持时忽略 */ }
  e.preventDefault();
}

function moveCodecDrag(e: PointerEvent) {
  if (!drag || drag.pointerId !== e.pointerId || !ghost.value) return;
  ghost.value = { ...ghost.value, x: e.clientX - drag.grabOffsetX };
  dropIndex.value = targetIndex(e.clientX, drag);
}

function flashDropped(c: Codec) {
  justDropped.value = c;
  if (dropTimer) window.clearTimeout(dropTimer);
  dropTimer = window.setTimeout(() => { justDropped.value = null; }, 300);
}

/**
 * 手动 FLIP：先记下每个 chip 的旧位置，改完顺序后用 transform 把它们放回旧位置，
 * 再在下一帧清空 transform，让卡片按 Fluent 减速曲线滑到新位置。
 * 比 TransitionGroup 更可控：拖拽浮层/占位与排序提交同帧发生时 move class 容易失效。
 */
async function commitOrder(next: Codec[]) {
  const container = sortEl.value;
  if (!container) { emit('update:modelValue', next); return; }
  const before = new Map<string, DOMRect>();
  for (const chip of container.querySelectorAll<HTMLElement>('.codec-sort-item')) {
    const key = chip.dataset.codec;
    if (key) before.set(key, chip.getBoundingClientRect());
  }
  emit('update:modelValue', next);
  await nextTick();
  const chips = [...container.querySelectorAll<HTMLElement>('.codec-sort-item')];
  const moved: HTMLElement[] = [];
  for (const chip of chips) {
    const prev = before.get(chip.dataset.codec || '');
    if (!prev) continue;
    const dx = prev.left - chip.getBoundingClientRect().left;
    if (Math.abs(dx) < 1) continue;
    chip.style.transition = 'none';
    chip.style.transform = `translateX(${dx}px)`;
    moved.push(chip);
  }
  if (!moved.length) return;
  void container.offsetHeight; // 强制重排，让起始 transform 生效
  requestAnimationFrame(() => {
    for (const chip of moved) {
      chip.style.transition = 'transform 200ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1))';
      chip.style.transform = '';
      const clear = () => {
        chip.style.transition = '';
        chip.removeEventListener('transitionend', clear);
      };
      chip.addEventListener('transitionend', clear);
    }
  });
}

function endCodecDrag(e: PointerEvent) {
  if (!drag || drag.pointerId !== e.pointerId) return;
  const s = drag;
  const target = dropIndex.value ?? s.from;
  try { s.el.releasePointerCapture?.(e.pointerId); } catch { /* 同上 */ }
  drag = null;
  dragCodec.value = null;
  ghost.value = null;
  dropIndex.value = null;
  if (target === s.from) return;
  const next = s.baseOrder.filter((x) => x !== s.codec);
  next.splice(target, 0, s.codec);
  void commitOrder(next);
  flashDropped(s.codec);
}

/** 键盘等价路径：聚焦卡片后按 ←/→ 移动一位。 */
function moveCodecByKey(c: Codec, dir: -1 | 1) {
  const list = [...props.modelValue];
  const i = list.indexOf(c);
  if (i < 0) return;
  const j = Math.max(0, Math.min(list.length - 1, i + dir));
  if (i === j) return;
  list.splice(i, 1);
  list.splice(j, 0, c);
  void commitOrder(list);
  flashDropped(c);
}

/** 插入线画在“落点缝隙”左侧那张卡片的左边，避免被跟手的浮层遮住。 */
function markerClass(c: Codec): string {
  if (!drag || dropIndex.value === null || dropIndex.value === drag.from) return '';
  const i = props.modelValue.indexOf(c);
  const last = props.modelValue.length - 1;
  if (dropIndex.value > drag.from) {
    if (i === dropIndex.value + 1) return 'drop-before';
    if (dropIndex.value === last && i === dropIndex.value) return 'drop-after';
  } else if (i === dropIndex.value) {
    return 'drop-before';
  }
  return '';
}

onBeforeUnmount(() => {
  if (dropTimer) window.clearTimeout(dropTimer);
});
</script>

<template>
  <div class="codec-sort-wrap">
    <div ref="sortEl" class="codec-sort">
      <div
        v-for="c in modelValue"
        :key="c"
        :data-codec="c"
        class="codec-sort-item"
        :class="{
          placeholder: dragCodec === c,
          dropped: justDropped === c,
          [markerClass(c)]: true,
        }"
        tabindex="0"
        :aria-label="$t('{value} 编码，左右方向键调整优先级', { value: c.toUpperCase() })"
        @pointerdown="beginCodecDrag(c, $event)"
        @pointermove="moveCodecDrag"
        @pointerup="endCodecDrag"
        @pointercancel="endCodecDrag"
        @keydown.left.prevent="moveCodecByKey(c, -1)"
        @keydown.right.prevent="moveCodecByKey(c, 1)"
      >
        <span class="sort-label">{{ c.toUpperCase() }}</span>
        <FluentIcon name="drag" :size="14" />
      </div>
    </div>
    <div v-if="ghost" class="codec-ghost" :style="ghostStyle" aria-hidden="true">
      <span class="sort-label">{{ dragCodec?.toUpperCase() }}</span>
      <FluentIcon name="drag" :size="14" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.codec-sort-wrap { position: relative; }
.codec-sort { display: flex; gap: 8px; }
.codec-sort-item {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 40px;
  border: 1px solid var(--stroke-strong);
  border-radius: 8px;
  background: var(--field);
  cursor: grab;
  user-select: none;
  touch-action: none;
  position: relative;
  outline: none;
  transition: box-shadow 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;

  &:hover { border-color: var(--accent); }
  &:focus-visible { box-shadow: 0 0 0 1px var(--accent) inset; border-color: var(--accent); }

  // 拾取后原位留虚线占位，内容隐藏但尺寸保持，后续卡片不会被挤动。
  &.placeholder {
    border-style: dashed;
    border-color: var(--accent);
    background: transparent;
    opacity: 0.5;
    > * { visibility: hidden; }
  }

  // 落点确认：松手后短暂的品牌色底闪一下（Fluent 动效的 confirm）。
  &.dropped { animation: codec-drop-confirm 280ms ease-out; }

  // 插入线：向右拖画目标卡片右边，向左拖画目标卡片左边。
  &.drop-before::before,
  &.drop-after::after {
    content: '';
    position: absolute;
    top: 3px;
    bottom: 3px;
    width: 3px;
    border-radius: 2px;
    background: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-ring);
  }
  &.drop-before, &.drop-after { z-index: 6; }
  &.drop-before::before { left: -4px; }
  &.drop-after::after { right: -4px; }
}

// 抬起后跟随指针的浮层：Fluent 拖放的 lift 视觉（阴影 + 轻微放大）。
.codec-ghost {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 1px solid var(--accent);
  border-radius: 8px;
  background: var(--field);
  pointer-events: none;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.22), 0 2px 6px rgba(0, 0, 0, 0.1);
  animation: codec-ghost-in 100ms ease-out both;
}

.sort-label { font-size: 14px; font-weight: 600; }

@keyframes codec-ghost-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes codec-drop-confirm {
  from { background: var(--accent-ring); }
  to { background: var(--field); }
}

@media (prefers-reduced-motion: reduce) {
  .codec-ghost, .codec-sort-item.dropped { animation: none; }
}
</style>
