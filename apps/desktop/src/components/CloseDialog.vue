<script setup lang="ts">
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

// 与登录/删除确认弹窗一样挂在 App.vue 根层：整窗变暗模糊，弹窗本身清晰。
const { closeConfirmOpen, doShutdown, openModal, closeModal } = useAppState();
</script>

<template>
  <transition name="close-fade" @before-enter="openModal" @leave="closeModal">
    <div v-if="closeConfirmOpen" class="close-overlay" @click.self="closeConfirmOpen = false">
      <div class="card close-dialog">
        <div class="dialog-head">
          <strong>{{ $t('关闭程序') }}</strong>
          <button class="dialog-close" :title="$t('关闭')" @click="closeConfirmOpen = false">
            <FluentIcon name="close" :size="15" />
          </button>
        </div>
        <p class="confirm-text">{{ $t('还有任务正在下载。关闭后下载会停止，合成到一半的文件会清理；已下载的分片会保留，下次打开可点「继续」从断点接着下。') }}</p>
        <div class="dialog-actions">
          <fluent-button @click="closeConfirmOpen = false">{{ $t('取消') }}</fluent-button>
          <fluent-button appearance="primary" @click="doShutdown">{{ $t('关闭并退出') }}</fluent-button>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped lang="scss">
.close-overlay {
  position: fixed;
  inset: 0;
  z-index: 110;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.42);
}
.close-dialog {
  width: 380px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--card-strong);
}
.dialog-head { display: flex; align-items: center; justify-content: space-between; }
.dialog-close {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  color: var(--text-2);
  &:hover { background: var(--hover); }
}
.confirm-text { margin: 0; font-size: 13px; line-height: 1.6; }
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;

  fluent-button {
    --borderRadiusSmall: 6px;
    --borderRadiusMedium: 6px;
    --borderRadiusLarge: 6px;
  }
}

.close-fade-enter-active, .close-fade-leave-active { transition: opacity 0.18s ease; }
.close-fade-enter-from, .close-fade-leave-to { opacity: 0; }
</style>
