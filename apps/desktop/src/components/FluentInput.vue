<script setup lang="ts">
/**
 * 单行输入框：把 fluent-text-input 适配成 v-model。
 *
 * 以 @fluentui/web-components@3.2.5 实际代码为准：
 * - 驱动显示用 current-value 属性（value 只是原生 input 的镜像）。
 * - 内部 input 事件被组件转换为在 host 上派发的 change 事件，
 *   该组件在 change 里读取 e.target.value 回写，兼容输入即改的体验。
 */
import { ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: string | number;
    type?: string;
    placeholder?: string;
    disabled?: boolean;
    min?: number;
    max?: number;
    ariaLabel?: string;
  }>(),
  { type: 'text', placeholder: '', disabled: false, ariaLabel: '' },
);

const emit = defineEmits<{
  'update:modelValue': [value: string | number];
  enter: [];
}>();

const current = ref(String(props.modelValue));
watch(
  () => props.modelValue,
  (v) => {
    const s = String(v);
    if (s !== current.value) current.value = s;
  },
);

function onInput(e: Event) {
  const value = (e.target as HTMLInputElement).value ?? '';
  current.value = value;
  emitValue(value);
}

function onChange(e: Event) {
  const value = (e.target as HTMLInputElement).value ?? '';
  current.value = value;
  emitValue(value);
}

function emitValue(value: string) {
  // 数字输入框回传 number，与 v-model.number 的语义一致。
  if (props.type === 'number') {
    const n = Number(value);
    emit('update:modelValue', Number.isFinite(n) ? n : 0);
  } else {
    emit('update:modelValue', value);
  }
}
</script>

<template>
  <fluent-text-input
    class="f-input"
    :type="type"
    :current-value="current"
    :placeholder="placeholder"
    :disabled.prop="disabled"
    :min="min"
    :max="max"
    :aria-label="ariaLabel"
    @input="onInput"
    @change="onChange"
    @keydown.enter="emit('enter')"
  >
    <slot />
  </fluent-text-input>
</template>

<style scoped lang="scss">
.f-input {
  width: 100%;
  min-width: 0;
}
</style>
