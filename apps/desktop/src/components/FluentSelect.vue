<script lang="ts">
/**
 * 同时只允许一个下拉展开。放在普通 script 里才是模块级单例，
 * 保证 WebView2 109 下多个控件不会互相压住。
 */
let activeClose: (() => void) | null = null;
</script>

<script setup lang="ts">
/**
 * 下拉选择：保持原有 props/emits，不依赖 Fluent UI Web Components 的
 * <fluent-dropdown> + Popover API。
 *
 * Fluent UI Web Components 3.2.5 的 listbox 依赖 Chromium 114+ 的 popover
 * 与 CSS anchor positioning；WebView2 109（Win7 绿色版内置运行时）不支持，
 * 展开后 listbox 会留在正常文档流里，把按钮撑高并跑到按钮右侧。
 * 这里用 Vue + fixed 定位自己实现同款交互，Win10/Win11 外观保持不变，
 * 同时兼容 Win7 的 WebView2 109。
 */
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';

interface Option {
  value: string | number;
  label: string;
}

const props = defineProps<{
  modelValue: string | number | undefined;
  options: Option[];
  disabled?: boolean;
  placeholder?: string;
}>();

const emit = defineEmits<{ 'update:modelValue': [value: string | number] }>();

// fluent-dropdown 的 value 是字符串；数字选项回传时也保持字符串，按原类型还原。
const current = computed(() => (props.modelValue === undefined ? '' : String(props.modelValue)));
const selectedIndex = computed(() => {
  const i = props.options.findIndex((o) => String(o.value) === current.value);
  return i < 0 ? 0 : i;
});
const currentLabel = computed(() => props.options[selectedIndex.value]?.label ?? props.placeholder ?? '');

const open = ref(false);
const trigger = ref<HTMLButtonElement | null>(null);
const popover = ref<HTMLDivElement | null>(null);
const activeIndex = ref(0);
const popStyle = ref<Record<string, string>>({ left: '0px', top: '0px', width: '0px' });

function isSelected(o: Option) {
  return String(o.value) === current.value;
}

function updatePosition() {
  const el = trigger.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const height = popover.value?.offsetHeight ?? Math.min(props.options.length * 34 + 8, 320);
  // 优先像 Win11 一样从按钮顶部向下覆盖；靠近屏幕底部时改为向上展开。
  let top = rect.top;
  if (top + height > window.innerHeight - 8) top = rect.bottom - height;
  popStyle.value = {
    left: `${Math.max(8, rect.left)}px`,
    top: `${Math.max(8, top)}px`,
    width: `${rect.width}px`,
  };
}

function onDocumentPointerDown(e: PointerEvent) {
  const target = e.target as Node | null;
  if (!target) return;
  if (popover.value?.contains(target) || trigger.value?.contains(target)) return;
  close();
}

async function openPopover() {
  if (open.value || props.disabled || !props.options.length) return;
  activeClose?.();
  open.value = true;
  activeClose = close;
  activeIndex.value = selectedIndex.value;
  await nextTick();
  updatePosition();
  document.addEventListener('pointerdown', onDocumentPointerDown, true);
  window.addEventListener('resize', updatePosition);
  window.addEventListener('scroll', updatePosition, true);
}

function close() {
  if (!open.value) return;
  open.value = false;
  if (activeClose === close) activeClose = null;
  document.removeEventListener('pointerdown', onDocumentPointerDown, true);
  window.removeEventListener('resize', updatePosition);
  window.removeEventListener('scroll', updatePosition, true);
}

function onTriggerClick() {
  if (open.value) close();
  else void openPopover();
}

function select(o: Option) {
  emit('update:modelValue', o.value);
  close();
  trigger.value?.focus();
}

function moveActive(delta: number) {
  const count = props.options.length;
  if (!count) return;
  activeIndex.value = (activeIndex.value + delta + count) % count;
  void nextTick(() => {
    const nodes = popover.value?.querySelectorAll<HTMLButtonElement>('.f-select-option');
    nodes?.[activeIndex.value]?.focus({ preventScroll: true });
  });
}

function onTriggerKeydown(e: KeyboardEvent) {
  if (props.disabled) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (open.value) moveActive(e.key === 'ArrowDown' ? 1 : -1);
    else void openPopover();
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (open.value) {
      const o = props.options[activeIndex.value];
      if (o) select(o);
    } else {
      void openPopover();
    }
  } else if (e.key === 'Escape' && open.value) {
    e.preventDefault();
    close();
  }
}

function onPopoverKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    moveActive(e.key === 'ArrowDown' ? 1 : -1);
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    const o = props.options[activeIndex.value];
    if (o) select(o);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    close();
    trigger.value?.focus();
  } else if (e.key === 'Tab') {
    close();
  }
}

onBeforeUnmount(close);
</script>

<template>
  <div class="f-select">
    <button
      ref="trigger"
      type="button"
      class="f-select-trigger"
      :disabled="disabled"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="onTriggerClick"
      @keydown="onTriggerKeydown"
    >
      <span class="f-select-value">{{ currentLabel }}</span>
      <svg class="f-select-chevron" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.5 5.5 8 10l4.5-4.5" />
      </svg>
    </button>

    <Teleport to="body">
      <div
        v-if="open"
        ref="popover"
        class="f-select-popover"
        :style="popStyle"
        role="listbox"
        @keydown="onPopoverKeydown"
      >
        <button
          v-for="(o, i) in options"
          :key="String(o.value)"
          type="button"
          class="f-select-option"
          :class="{ 'is-selected': isSelected(o), 'is-active': activeIndex === i }"
          role="option"
          :aria-selected="isSelected(o)"
          @mouseenter="activeIndex = i"
          @click="select(o)"
        >
          <span class="f-option-indicator" aria-hidden="true"></span>
          <span>{{ o.label }}</span>
        </button>
      </div>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.f-select {
  width: 100%;
  min-width: 0;
  position: relative;
}

.f-select-trigger {
  width: 100%;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid var(--stroke-strong);
  border-radius: 8px;
  background: var(--card-strong);
  color: var(--text);
  font-size: 13px;
  text-align: left;
  transition: background-color 0.12s ease, border-color 0.12s ease;

  &:hover:not(:disabled) { background: var(--hover); }
  &:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  &[aria-expanded='true'] {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent-ring);
  }
}

.f-select-value {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.f-select-chevron {
  width: 14px;
  height: 14px;
  flex: none;
  fill: none;
  stroke: var(--text-2);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.f-select-popover {
  position: fixed;
  z-index: 9999;
  padding: 4px;
  border: 1px solid var(--stroke);
  border-radius: 8px;
  // 用不透明表面色，避免浮层下方的设置项文字透上来。
  background: var(--card-solid);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.08);
  color: var(--text);
  font-family: var(--font);
  font-size: 13px;
  animation: fluent-dropdown-in 130ms cubic-bezier(0.1, 0.9, 0.2, 1);
}

.f-select-option {
  width: 100%;
  min-height: 32px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px 5px 4px;
  border-radius: 6px;
  color: var(--text);
  font-size: 13px;
  text-align: left;
  white-space: nowrap;

  &:hover,
  &.is-active,
  &.is-selected { background: var(--hover); }
  &:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
}

.f-option-indicator {
  width: 3px;
  height: 18px;
  flex: 0 0 3px;
  border-radius: 2px;
  background: var(--accent);
  opacity: 0;
}

.f-select-option.is-selected .f-option-indicator { opacity: 1; }

@keyframes fluent-dropdown-in {
  from { opacity: 0; transform: translateY(-6px) scaleY(0.96); }
  to { opacity: 1; transform: translateY(0) scaleY(1); }
}
</style>
