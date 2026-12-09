<script setup lang="ts">
import { computed } from 'vue';
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { loginDialogOpen, qr, closeLoginDialog, refreshQr, openModal, closeModal } = useAppState();

/** 二维码已失效 / 获取失败：置灰并用文案盖住，避免用户继续扫无效码。 */
const qrInvalid = computed(() => qr.value.status === 'expired' || qr.value.status === 'failed');
</script>

<template>
  <transition name="login-fade" @before-enter="openModal" @leave="closeModal">
    <div v-if="loginDialogOpen" class="login-overlay" @click.self="closeLoginDialog">
      <div class="card login-dialog">
        <div class="dialog-head">
          <h2 class="section-title">{{ $t('扫码登录Bilibili') }}</h2>
          <fluent-button class="dialog-close" size="small" appearance="subtle" icon-only :title="$t('关闭')" @click="closeLoginDialog">
            <FluentIcon name="close" :size="14" />
          </fluent-button>
        </div>

        <div class="qr-wrap" :class="{ 'is-invalid': qrInvalid }">
          <img v-if="qr.image" :src="qr.image" :alt="$t('登录二维码')" />
          <div v-else class="qr-placeholder"><FluentIcon name="mica" :size="46" /></div>
          <div v-if="qrInvalid" class="qr-invalid-mask">
            <span>{{ qr.status === 'expired' ? $t('二维码失效') : $t('二维码获取失败') }}</span>
          </div>
        </div>

        <p class="qr-message" :class="{ 'is-error': qr.status === 'failed' || qr.status === 'expired' }">
          {{ qr.message }}
        </p>
        <p class="section-sub">{{ $t('使用手机Bilibili App 扫描二维码，并在手机上确认登录。') }}</p>

        <div class="dialog-actions">
          <fluent-button @click="refreshQr">{{ $t('刷新二维码') }}</fluent-button>
          <fluent-button appearance="primary" @click="closeLoginDialog">{{ $t('关闭') }}</fluent-button>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped lang="scss">
.login-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.42);
  // 模糊改由 App.vue 给应用主体加 filter，避免 WebView 对部分图层模糊失效。
}

.login-dialog {
  width: 340px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  // 弹窗是焦点层，用更实的浅色表面，避免半透明卡片压在暗遮罩上发灰。
  background: var(--card-strong);
}

.dialog-head { display: flex; align-items: center; justify-content: space-between; }
.qr-wrap {
  position: relative;
  width: 240px;
  height: 240px;
  margin: 4px auto 0;
  border-radius: 12px;
  background: #fff;
  display: grid;
  place-items: center;
  box-shadow: inset 0 0 0 1px var(--stroke);

  img { width: 100%; height: 100%; display: block; }
  &.is-invalid > img,
  &.is-invalid > .qr-placeholder { filter: grayscale(1) contrast(0.5); opacity: 0.32; }
}
.qr-placeholder { color: var(--text-3); }
.qr-invalid-mask {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;

  span {
    padding: 6px 14px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.92);
    font-size: 15px;
    font-weight: 600;
    color: var(--text);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
  }
}
.qr-message {
  margin: 0;
  text-align: center;
  font-size: 12.5px;

  &.is-error { color: var(--error); }
}
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 6px;

  fluent-button {
    // 两个按钮统一 6px 圆角（Fluent primary 默认是 6px，secondary small 默认 2px）。
    --borderRadiusSmall: 6px;
    --borderRadiusMedium: 6px;
    --borderRadiusLarge: 6px;
    min-width: 108px;
    height: 36px;
  }
}

.login-fade-enter-active, .login-fade-leave-active { transition: opacity 0.18s ease; }
.login-fade-enter-from, .login-fade-leave-to { opacity: 0; }
</style>
