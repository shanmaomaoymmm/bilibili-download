<script setup lang="ts">
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { toast } = useAppState();
</script>

<template>
  <transition name="toast">
    <div v-if="toast" class="toast card"><FluentIcon name="check" :size="16" /> {{ toast }}</div>
  </transition>
</template>

<style scoped lang="scss">
.toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  padding: 10px 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  background: var(--card-strong);
  z-index: 20;
}
.toast-enter-active, .toast-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translate(-50%, 8px); }
</style>
