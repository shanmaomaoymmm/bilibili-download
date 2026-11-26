<script setup lang="ts">
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { loginDialogOpen, qr, closeLoginDialog, refreshQr } = useAppState();
</script>

<template>
  <transition name="login-fade">
    <div v-if="loginDialogOpen" class="login-overlay" @click.self="closeLoginDialog">
      <div class="card login-dialog">
        <div class="dialog-head">
          <h2 class="section-title">扫码登录 B 站</h2>
          <fluent-button class="dialog-close" size="small" appearance="subtle" icon-only title="关闭" @click="closeLoginDialog">
            <FluentIcon name="close" :size="14" />
          </fluent-button>
        </div>

        <div class="qr-wrap">
          <img v-if="qr.image" :src="qr.image" alt="登录二维码" />
          <div v-else class="qr-placeholder"><FluentIcon name="mica" :size="46" /></div>
        </div>

        <p class="qr-message" :class="{ 'is-error': qr.status === 'failed' || qr.status === 'expired' }">
          {{ qr.message }}
        </p>
        <p class="section-sub">使用手机 B 站 App 扫描二维码，并在手机上确认登录。</p>

        <div class="dialog-actions">
          <fluent-button size="small" @click="refreshQr">刷新二维码</fluent-button>
          <fluent-button size="small" appearance="primary" @click="closeLoginDialog">完成</fluent-button>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped lang="scss">
.login-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(3px);
}

.login-dialog {
  width: 340px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dialog-head { display: flex; align-items: center; justify-content: space-between; }
.qr-wrap {
  width: 240px;
  height: 240px;
  margin: 4px auto 0;
  border-radius: 12px;
  background: #fff;
  display: grid;
  place-items: center;
  box-shadow: inset 0 0 0 1px var(--stroke);

  img { width: 100%; height: 100%; display: block; }
}
.qr-placeholder { color: var(--text-3); }
.qr-message {
  margin: 0;
  text-align: center;
  font-size: 12.5px;

  &.is-error { color: var(--error); }
}
.dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }

.login-fade-enter-active, .login-fade-leave-active { transition: opacity 0.18s ease; }
.login-fade-enter-from, .login-fade-leave-to { opacity: 0; }
</style>
