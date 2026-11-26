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
