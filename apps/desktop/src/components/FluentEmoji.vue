<script setup lang="ts">
/**
 * Fluent Emoji（Color 风格）适配层。
 *
 * 与 FluentIcon.vue 同构：按名字取官方彩色 SVG，按 size 缩放。
 * 注意：Color 风格自带配色，不继承 currentColor（与线性图标不同）。
 */
import { computed } from 'vue';
import { fluentEmojiSvg } from '../icons/fluentEmoji';

const props = withDefaults(defineProps<{ name: string; size?: number }>(), { size: 20 });
const svg = computed(() => fluentEmojiSvg(props.name));
const px = computed(() => `${props.size}px`);
</script>

<template>
  <span class="fluent-emoji" :style="{ width: px, height: px }" v-html="svg"></span>
</template>

<style scoped lang="scss">
.fluent-emoji {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;

  :deep(svg) {
    display: block;
    width: 100%;
    height: 100%;
    // 沿 emoji 图形轮廓投浅阴影，贴合 Fluent 2 的轻微立体感。
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.16));
  }
}
</style>
