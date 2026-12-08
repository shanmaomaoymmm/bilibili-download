<script setup lang="ts">
/**
 * Win7 兼容版在 Win10/Win11 上首次运行时的一次性升级提示。
 *
 * 是否弹出由 Rust 命令 upgrade_notice_status 决定：仅 win7-compat feature
 * 编译出的兼容版、且系统为 Win10+、且 data 下无标记文件时 show=true。
 * 通用版不带该 feature，命令恒返回 show=false，前端不会弹窗。
 *
 * Teleport 到 body：与二维码登录/许可弹窗一致，避免被 App.vue 的
 * `.body { filter: blur(4px) }` 连弹窗一起糊掉。
 */
import { onMounted, ref } from 'vue';
import { invoke } from '../bridge';
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { openModal, closeModal } = useAppState();

interface UpgradeNotice {
  show: boolean;
  url: string;
}

const visible = ref(false);
const url = ref('');

async function dismiss() {
  visible.value = false;
  try {
    await invoke('dismiss_upgrade_notice');
  } catch {
    // 标记写入失败不影响本次使用（下次可能再提示一次，可接受）。
  }
}

async function openDownload() {
  await dismiss();
  if (url.value) {
    try {
      await invoke('open_download_page', { url: url.value });
    } catch {
      // 浏览器打开失败时静默：下载地址可能是未替换的占位值。
    }
  }
}

onMounted(async () => {
  try {
    const status = await invoke<UpgradeNotice>('upgrade_notice_status');
    if (status?.show) {
      url.value = status.url || '';
      visible.value = true;
    }
  } catch {
    // 命令不可用（Web / 鸿蒙 / 旧版运行时）时不提示。
  }
});
</script>

<template>
  <Teleport to="body">
    <transition name="login-fade" @before-enter="openModal" @leave="closeModal">
      <div v-if="visible" class="upgrade-overlay" @click.self="dismiss">
        <div class="card upgrade-dialog" role="dialog" aria-modal="true" :aria-label="$t('推荐通用版')">
          <div class="dialog-head">
            <h2 class="section-title">{{ $t('推荐切换到通用版') }}</h2>
            <fluent-button class="dialog-close" size="small" appearance="subtle" icon-only :title="$t('关闭')" @click="dismiss">
              <FluentIcon name="close" :size="14" />
            </fluent-button>
          </div>

          <p class="upgrade-message">{{ $t('你当前使用的是') }}<strong>{{ $t('Windows 7 兼容版') }}</strong>{{ $t('，为了兼容旧系统，它关闭了透明窗口效果并使用内置旧版 WebView2 运行时。') }}<br />{{ $t('你正在 Windows 10/11 上运行，') }}<strong>{{ $t('通用版') }}</strong>{{ $t('能提供更好的外观与性能，建议改用它。') }}</p>
          <p class="upgrade-hint">{{ $t('此提示只会出现一次，可在设置或下载页继续使用当前版本。') }}</p>

          <div class="dialog-actions">
            <fluent-button @click="dismiss">{{ $t('暂不更换') }}</fluent-button>
            <fluent-button appearance="primary" @click="openDownload">{{ $t('前往下载通用版') }}</fluent-button>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<style scoped lang="scss">
.upgrade-overlay {
  position: fixed;
  inset: 0;
  z-index: 110;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.42);
}

.upgrade-dialog {
  width: 420px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: var(--card-strong);
}

.dialog-head { display: flex; align-items: center; justify-content: space-between; }
.upgrade-message { margin: 0; font-size: 13px; line-height: 1.6; color: var(--text); }
.upgrade-hint { margin: 0; font-size: 12px; line-height: 1.5; color: var(--text-2); }
.dialog-actions { display: flex; justify-content: flex-end; gap: 10px; }
</style>
