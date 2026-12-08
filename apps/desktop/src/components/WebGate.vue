<script setup lang="ts">
import { onMounted, ref } from 'vue';
import appIcon from '../assets/app-icon.png';
import {
  webAuthnCapability, webAuthnLogin, webLogin, webSetup, type WebSession,
} from '../bridge';
import { t } from '../i18n';
import { APP_NAME } from '../constants';
import FluentIcon from './FluentIcon.vue';

const props = defineProps<{ session: WebSession }>();
const emit = defineEmits<{ (e: 'done'): void }>();

// 登录页绝不预填用户名：会话端点不再返回用户名，账户名只能由用户自己输入。
const username = ref('');
const password = ref('');
const confirmPassword = ref('');
const busy = ref(false);
const passkeyBusy = ref(false);
const error = ref('');
/** 是否可显示通行密钥登录：浏览器支持 + 已注册 + 安全上下文可用。 */
const canPasskey = ref(false);

const passwordHint = () => t('至少 6 位，且不能全是数字');

onMounted(async () => {
  // 首次设置阶段不显示通行密钥；浏览器 API 缺失或 HTTP+IP 场景也隐藏。
  if (props.session.firstRun) return;
  if (!('PublicKeyCredential' in window) || !window.isSecureContext) return;
  try {
    const cap = await webAuthnCapability();
    canPasskey.value = cap.usable && cap.registered > 0;
  } catch {
    canPasskey.value = false;
  }
});

function validate(): string {
  if (!username.value.trim()) return t('用户名不能为空');
  if (password.value.length < 6) return t('密码{hint}', { hint: passwordHint() });
  if (/^\d+$/.test(password.value)) return t('密码不能全是数字');
  if (props.session.firstRun && password.value !== confirmPassword.value) return t('两次输入的密码不一致');
  return '';
}

async function submit() {
  const msg = validate();
  if (msg) {
    error.value = msg;
    return;
  }
  busy.value = true;
  error.value = '';
  try {
    if (props.session.firstRun) {
      await webSetup(username.value.trim(), password.value);
    } else {
      await webLogin(username.value.trim(), password.value);
    }
    emit('done');
  } catch (e) {
    error.value = String(e);
  } finally {
    busy.value = false;
  }
}

/** 通行密钥错误不直接暴露浏览器/Rust 的原始异常，避免把权限细节和信息量泄露给用户。 */
function passkeyErrorMessage(e: unknown): string {
  const name = (e as { name?: string } | null)?.name;
  if (name === 'NotAllowedError') return t('通行密钥登录已取消或未获授权，请重试或使用密码登录');
  return t('通行密钥登录失败，请重试或使用密码登录');
}

async function loginWithPasskey() {
  passkeyBusy.value = true;
  error.value = '';
  try {
    await webAuthnLogin();
    emit('done');
  } catch (e) {
    error.value = passkeyErrorMessage(e);
  } finally {
    passkeyBusy.value = false;
  }
}
</script>

<template>
  <div class="gate">
    <div class="gate-brand">
      <img class="gate-brand-icon" :src="appIcon" alt="" draggable="false" />
      <strong>{{ APP_NAME }}</strong>
    </div>
    <div class="gate-card card">
      <div class="gate-icon"><FluentIcon name="people" :size="28" /></div>
      <h1>{{ session.firstRun ? $t('设置 Web 远程账户') : $t('登录 Web 远程') }}</h1>
      <p class="muted">
        {{ session.firstRun
          ? $t('首次访问请设置用户名和密码，之后在手机或浏览器中用同一账户登录。')
          : $t('请输入远程用户名和密码以继续。') }}
      </p>
      <form @submit.prevent="submit">
        <label>
          <span>{{ $t('用户名') }}</span>
          <input v-model="username" type="text" autocomplete="username" :placeholder="$t('请输入用户名')" />
        </label>
        <label>
          <span>{{ $t('密码') }}</span>
          <input v-model="password" type="password" autocomplete="current-password" :placeholder="$t('请输入密码')" />
        </label>
        <label v-if="session.firstRun">
          <span>{{ $t('确认密码') }}</span>
          <input v-model="confirmPassword" type="password" autocomplete="new-password" :placeholder="$t('再次输入密码')" />
        </label>
        <div v-if="error" class="gate-error">{{ error }}</div>
        <button class="gate-submit" type="submit" :disabled="busy">
          {{ busy ? $t('请稍候…') : (session.firstRun ? $t('创建并进入') : $t('登录')) }}
        </button>
        <template v-if="canPasskey && !session.firstRun">
          <div class="gate-divider">{{ $t('或') }}</div>
          <button class="gate-passkey" type="button" :disabled="passkeyBusy || busy" @click="loginWithPasskey">
            <FluentIcon name="people" :size="17" />
            {{ passkeyBusy ? $t('正在验证…') : $t('使用通行密钥登录') }}
          </button>
        </template>
      </form>
    </div>
  </div>
</template>

<style scoped lang="scss">
.gate {
  // 移动浏览器的 100vh 常把地址栏/底部工具栏算进去，导致视觉重心偏下。
  // 100dvh 是实际可见视口高度，能保证卡片真正水平垂直居中。
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 20px;
  background: var(--bg);
}
.gate-brand {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;

  strong { font-weight: 600; letter-spacing: 0.2px; }
}
.gate-brand-icon {
  width: 26px;
  height: 26px;
  display: block;
  border-radius: 7px;
}
.gate-card {
  width: min(420px, 100%);
  padding: 30px 28px 28px;
  text-align: center;
}
.gate-icon {
  width: 52px;
  height: 52px;
  margin: 0 auto 14px;
  border-radius: 15px;
  display: grid;
  place-items: center;
  color: var(--accent-on);
  background: linear-gradient(145deg, var(--accent-hover), var(--accent));
}
h1 { margin: 0 0 8px; font-size: 20px; }
p { margin: 0 0 22px; font-size: 12.5px; line-height: 1.6; }
form { display: flex; flex-direction: column; gap: 14px; text-align: left; }
label { display: flex; flex-direction: column; gap: 6px; font-size: 12px; font-weight: 600; }
input {
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--stroke-strong);
  border-radius: 8px;
  background: var(--field);
  color: var(--text);
  font-size: 14px;

  &:focus { outline: 2px solid var(--accent); outline-offset: 1px; }
}
.gate-error { color: var(--error); font-size: 12px; }
.gate-submit {
  height: 40px;
  margin-top: 4px;
  border-radius: 8px;
  border: 0;
  background: var(--accent);
  color: var(--accent-on);
  font-weight: 600;
  cursor: pointer;

  &:disabled { opacity: 0.6; cursor: default; }
}
.gate-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 2px 0;
  color: var(--muted);
  font-size: 11px;

  &::before, &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--stroke);
  }
}
.gate-passkey {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 8px;
  border: 1px solid var(--stroke-strong);
  background: var(--field);
  color: var(--text);
  font-weight: 600;
  cursor: pointer;

  &:hover { background: var(--hover); }
  &:disabled { opacity: 0.6; cursor: default; }
}
</style>
