<script setup lang="ts">
/**
 * 官方 Fluent UI System Icons 适配层。
 *
 * 手写拟物 SVG 图标已弃用：图形全部来自 @fluentui/svg-icons，
 * 这里只按名字取 SVG 字符串，并按 size 缩放、继承 currentColor。
 */
import { computed } from 'vue';
import { fluentIconSvg } from '../icons/fluentIcons';

const props = withDefaults(defineProps<{ name: string; size?: number }>(), { size: 20 });
const svg = computed(() => fluentIconSvg(props.name));
const px = computed(() => `${props.size}px`);
</script>

<template>
  <span class="fluent-icon" :style="{ width: px, height: px }" v-html="svg"></span>
</template>

<style scoped lang="scss">
.fluent-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;

  :deep(svg) {
    display: block;
    width: 100%;
    height: 100%;
    fill: currentColor;
  }
}
</style>
