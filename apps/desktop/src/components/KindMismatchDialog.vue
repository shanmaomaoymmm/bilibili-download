<script setup lang="ts">
import { computed } from 'vue';
import { useAppState } from '../composables/useAppState';
import { t } from '../i18n';
import FluentIcon from './FluentIcon.vue';

// 与登录/删除确认弹窗一样挂在 App.vue 根层：整窗变暗，弹窗本身清晰。
const { kindMismatch, confirmKindSwitch, cancelKindSwitch, openModal, closeModal } = useAppState();

function kindLabel(kind: string): string {
  return kind === 'user' ? t('UP 主')
    : kind === 'season' ? t('合集')
      : kind === 'series' ? t('视频列表')
        : kind === 'collection' ? t('装扮收藏集')
          : t('视频');
}

const fromLabel = computed(() => kindLabel(kindMismatch.value?.from ?? 'video'));
const toLabel = computed(() => kindLabel(kindMismatch.value?.to ?? 'video'));
</script>

<template>
  <transition name="kind-fade" @before-enter="openModal" @leave="closeModal">
    <div v-if="kindMismatch" class="kind-overlay" @click.self="cancelKindSwitch">
      <div class="card kind-dialog">
        <div class="dialog-head">
          <strong>{{ $t('链接类型不匹配') }}</strong>
          <button class="dialog-close" :title="$t('关闭')" @click="cancelKindSwitch">
            <FluentIcon name="close" :size="15" />
          </button>
        </div>
        <p class="dialog-text">
          {{ $t('当前选中的是「{from}」，但输入看起来是「{to}」链接。是否切换到「{to}」并继续解析？', { from: fromLabel, to: toLabel }) }}
        </p>
        <div class="dialog-actions">
          <fluent-button @click="cancelKindSwitch">{{ $t('取消') }}</fluent-button>
          <fluent-button appearance="primary" @click="confirmKindSwitch">{{ $t('切换并解析') }}</fluent-button>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped lang="scss">
.kind-overlay {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.42);
}
.kind-dialog {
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
.dialog-text { margin: 0; font-size: 13px; line-height: 1.6; }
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
.kind-fade-enter-active, .kind-fade-leave-active { transition: opacity 0.18s ease; }
.kind-fade-enter-from, .kind-fade-leave-to { opacity: 0; }
</style>
