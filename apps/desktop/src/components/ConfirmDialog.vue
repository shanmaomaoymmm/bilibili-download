<script setup lang="ts">
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

// 与 LoginDialog 一样挂在 App.vue 根层：遮罩相对整个窗口铺满，
// 弹窗本身不在被模糊的主体（.body）里，不会出现「弹窗也被糊 + 只有局部变暗」。
const {
  confirmOpen, confirmTaskIds, confirmRowCount, alsoDeleteFiles,
  confirmDelete, openModal, closeModal,
} = useAppState();
</script>

<template>
  <transition name="confirm-fade" @before-enter="openModal" @leave="closeModal">
    <div v-if="confirmOpen" class="confirm-overlay" @click.self="confirmOpen = false">
      <div class="card confirm-dialog">
        <div class="dialog-head">
          <strong>{{ $t('删除任务') }}</strong>
          <button class="dialog-close" :title="$t('关闭')" @click="confirmOpen = false">
            <FluentIcon name="close" :size="15" />
          </button>
        </div>
        <p class="confirm-text">
          {{ $t('确定删除选中的 {videos} 个视频（属于 {tasks} 个下载任务）吗？此操作不可撤销。', { videos: confirmRowCount, tasks: confirmTaskIds.length }) }}
        </p>
        <label class="confirm-check">
          <input v-model="alsoDeleteFiles" type="checkbox" />
          <span>{{ $t('同时删除已下载的文件') }}</span>
        </label>
        <p class="tiny muted confirm-hint">{{ $t('未勾选时保留已下载文件；未完成的分片文件一律清理。') }}</p>
        <div class="dialog-actions">
          <fluent-button @click="confirmOpen = false">{{ $t('取消') }}</fluent-button>
          <fluent-button appearance="primary" @click="confirmDelete">{{ $t('删除') }}</fluent-button>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped lang="scss">
.confirm-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.42);
}
.confirm-dialog {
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
.confirm-text { margin: 0; font-size: 13px; }
.confirm-check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  line-height: 16px; // 与复选框等高，flex 居中后视觉重心一致
  cursor: pointer;

  input[type='checkbox'] {
    position: relative;
    top: 1px; // 原生复选框绘制重心略高于文字，微向下补偿
    width: 16px;
    height: 16px;
    flex: none;
    margin: 0;
    accent-color: var(--accent);
  }
}
.confirm-hint { margin: -6px 0 0; }
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;

  fluent-button {
    // 两个按钮圆角一致，只有「删除」是彩色强调色。
    --borderRadiusSmall: 6px;
    --borderRadiusMedium: 6px;
    --borderRadiusLarge: 6px;
  }
}

.confirm-fade-enter-active, .confirm-fade-leave-active { transition: opacity 0.18s ease; }
.confirm-fade-enter-from, .confirm-fade-leave-to { opacity: 0; }
</style>
