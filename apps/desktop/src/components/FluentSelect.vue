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
    :disabled="disabled"
    :placeholder="placeholder"
    @change="onChange"
  >
    <fluent-listbox>
      <fluent-option
        v-for="o in options"
        :key="String(o.value)"
        :value="String(o.value)"
        :selected.prop="String(o.value) === current"
      >{{ o.label }}</fluent-option>
    </fluent-listbox>
  </fluent-dropdown>
</template>

<style scoped lang="scss">
.f-select {
  width: 100%;
  min-width: 0;
  --fluent-dropdown-background-color: transparent;
}
</style>
