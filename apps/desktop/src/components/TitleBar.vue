<script setup lang="ts">
import appIcon from '../assets/app-icon.png';
import { invoke, IS_HARMONY, OS_PLATFORM } from '../bridge';
import { APP_NAME } from '../constants';
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { windowAction } = useAppState();

/** 鸿蒙电脑隐藏了系统标题栏，拖动区要同步通知窗口对象（Tauri 端由 drag-region 处理）。 */
function onTitlePointerDown(e: PointerEvent) {
  if (!IS_HARMONY) return;
  if ((e.target as HTMLElement | null)?.closest('.window-actions, .traffic-lights')) return;
  void invoke('window_start_move').catch(() => undefined);
}
</script>

<template>
  <header class="titlebar" data-tauri-drag-region>
    <!-- macOS：红绿灯三键居左；Windows / 鸿蒙三键居右 -->
    <div v-if="OS_PLATFORM === 'macos'" class="traffic-lights">
      <button class="tl close" :title="$t('关闭')" @click="windowAction('close')"><span>×</span></button>
      <button class="tl min" :title="$t('最小化')" @click="windowAction('min')"><span>−</span></button>
      <button class="tl max" :title="$t('最大化')" @click="windowAction('max')"><span>⤢</span></button>
    </div>
    <div class="brand" data-tauri-drag-region>
      <img class="brand-icon" :src="appIcon" alt="" draggable="false" />
      <span class="brand-name" data-tauri-drag-region>{{ APP_NAME }}</span>
    </div>
    <div v-if="OS_PLATFORM !== 'macos'" class="window-actions">
      <button class="chrome-btn" :title="$t('最小化')" @click="windowAction('min')">
        <FluentIcon name="minimize" :size="14" />
      </button>
      <button class="chrome-btn" :title="$t('最大化')" @click="windowAction('max')">
        <FluentIcon name="maximize" :size="13" />
      </button>
      <button class="chrome-btn close" :title="$t('关闭')" @click="windowAction('close')">
        <FluentIcon name="close" :size="14" />
      </button>
    </div>
  </header>
</template>

<style scoped lang="scss">
.titlebar {
  height: 46px;
  flex: none;
  display: flex;
  align-items: center;
  padding: 0 4px 0 16px;
  gap: 12px;
  user-select: none;
}

// macOS 左侧有红绿灯，品牌区起点与灯组间距略收紧。
.titlebar:has(.traffic-lights) { padding-left: 12px; }

.brand { display: flex; align-items: center; gap: 9px; }
.brand-icon { width: 22px; height: 22px; flex: none; display: block; user-select: none; }
.brand-name { font-size: 13px; font-weight: 600; letter-spacing: 0.2px; }
.window-actions { margin-left: auto; display: flex; align-items: center; }
.chrome-btn {
  width: 42px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  color: var(--text-2);

  &:hover { background: var(--hover); }
  &.close:hover { background: #c42b1c; color: white; }
}

// macOS 红绿灯：默认纯色圆点，悬停灯组时显示操作符号（贴合系统行为）。
.traffic-lights {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-right: 2px;

  .tl {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    padding: 0;

    span {
      font-size: 9px;
      line-height: 1;
      font-weight: 700;
      opacity: 0;
      transition: opacity 0.12s ease;
    }
  }

  &:hover .tl span { opacity: 0.55; }

  .close { background: #ff5f57; border: 0.5px solid rgba(0, 0, 0, 0.12); }
  .min { background: #febc2e; border: 0.5px solid rgba(0, 0, 0, 0.12); }
  .max { background: #28c840; border: 0.5px solid rgba(0, 0, 0, 0.12); }

  .close:hover span { color: #7d0e08; }
  .min:hover span { color: #8a5a00; }
  .max:hover span { color: #0b5c1a; }
}
</style>
