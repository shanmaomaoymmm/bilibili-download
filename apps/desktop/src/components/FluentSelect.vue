<script setup lang="ts">
/**
 * 下拉选择：把 fluent-dropdown 的 value/change 适配成 v-model。
 *
 * 以 @fluentui/web-components@3.2.5 实际代码为准：
 * - 真实标签是 <fluent-dropdown> + <fluent-option>。注意 option.options.js 里
 *   `tagName = ${prefix}-option`，自 3.0.0-rc.16（PR #36095）起就是这样；
 *   custom-elements.json 和 JSDoc 里残留的 `fluent-dropdown-option` 是过期信息，
 *   运行时并不存在该自定义元素（写成它会得到无样式、无 value 的未升级元素）。
 * - dropdown 的 value 取选中 option 的 value；选中变化派发 change 事件。
 * - 选项文本由 option 的 text content 决定。
 * - 关键一：dropdown 的默认 slot 只接受一个 <fluent-listbox>（源码
 *   `slotchangeHandler` 用 `assignedElements().find(isListbox)`），必须把
 *   options 包在 listbox 里；直接把 option 放到 dropdown 下不会建立 listbox，
 *   `selectedOptions` 恒为空，控件显示空白。listbox.js 需要单独注册。
 * - 关键二：Vue 默认把 `:value` 当 HTML attribute 写到 host，FAST 只映射到
 *   `initialValue`，并不会真正选中 option。初始选中要在对应 <fluent-option>
 *   上绑定 `:selected.prop`，控件按钮才会显示当前值的文本。
 */
import { computed } from 'vue';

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

function onChange(e: Event) {
  const raw = (e.target as HTMLElement & { value?: string }).value ?? '';
  const match = props.options.find((o) => String(o.value) === raw);
  // 保留原始类型：数字选项回传 number，其余回传 string。
  emit('update:modelValue', match ? match.value : raw);
}
</script>

<template>
  <fluent-dropdown
    class="f-select"
    :value="current"
    :disabled.prop="disabled"
    :placeholder="placeholder"
    @change="onChange"
  >
    <fluent-listbox>
      <fluent-option
        v-for="o in options"
        :key="String(o.value)"
        :value="String(o.value)"
        :selected.prop="String(o.value) === current"
      >
        <span slot="checked-indicator" class="option-indicator"></span>
        {{ o.label }}
      </fluent-option>
    </fluent-listbox>
  </fluent-dropdown>
</template>

<style scoped lang="scss">
// 对齐 Win11 设置里的下拉框：收起时细边框无蓝色底线，
// 展开时选中项用浅灰圆角高亮 + 左侧蓝色竖条，而不是默认对勾。
.f-select {
  width: 100%;
  min-width: 0;

  --colorNeutralStroke1: var(--stroke-strong);
  --colorNeutralStrokeAccessible: transparent;
  --colorNeutralBackground1Hover: var(--hover);
  --colorNeutralBackground1Pressed: var(--hover);
  --colorNeutralForeground2Hover: var(--text);
  --borderRadiusMedium: 8px;

  // Win11 设置风格：聚焦/展开时不要 FAST 默认的粗黑焦点环和底部蓝线，
  // 改成与控件同宽的内嵌细蓝边，与列表的浅灰高亮 + 蓝色竖条保持协调。
  --colorStrokeFocus1: var(--accent);
  --colorStrokeFocus2: transparent;
  --colorCompoundBrandStroke: transparent;

  fluent-listbox {
    --spacingHorizontalXS: 6px;
    --spacingHorizontalXXS: 4px;
    --shadow16: 0 8px 24px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.08);

    // Win11 行为：列表从按钮顶部开始、覆盖按钮本身，而不是贴在按钮下方。
    // 官方用 anchor(outside)（控件下边缘外侧），这里改成 anchor(inside)（控件上边缘内侧）。
    // 同时禁用 flip-block 回退，避免 Chromium 把列表翻到控件上方。
    &[popover] {
      inset-block-start: anchor(inside);
      position-try-fallbacks: none;
      transform-origin: top center;
    }

    // Win11 风格展开动画：轻微下滑 + 淡入，列表从按钮位置“长出来”。
    &[popover]:popover-open {
      animation: fluent-dropdown-in 130ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1));
    }
  }

  fluent-option {
    min-height: 32px;
    padding: 6px 12px 6px 2px;
    column-gap: 6px;
    border-radius: 6px;

    &[current-selected] {
      background: var(--hover);
      color: var(--text);
    }
  }

  // 用官方 checked-indicator 槽位渲染 Win11 风格的蓝色竖条，覆盖默认对勾。
  // 竖条紧贴选中项灰底左边缘（option 左 padding 仅 2px）。
  .option-indicator {
    width: 3px;
    height: 18px;
    aspect-ratio: auto;
    flex: 0 0 3px;
    border-radius: 2px;
    background: var(--accent);
  }

  // FAST 默认用 :state(selected) 控制对勾可见性；这里按 current-selected 属性显式显示竖条。
  fluent-option[current-selected] .option-indicator { visibility: visible; }
}

// Vue scoped 会给 keyframes 名加哈希后缀并同步改写 animation 引用，无需手动处理。
@keyframes fluent-dropdown-in {
  from { opacity: 0; transform: translateY(-6px) scaleY(0.96); }
  to { opacity: 1; transform: translateY(0) scaleY(1); }
}
</style>
