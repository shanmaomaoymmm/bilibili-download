<script setup lang="ts">
import { ref } from 'vue';
import { webLogin, webSetup, type WebSession } from '../bridge';
import FluentIcon from './FluentIcon.vue';

const props = defineProps<{ session: WebSession }>();
const emit = defineEmits<{ (e: 'done'): void }>();

const username = ref(props.session.username === 'admin' ? '' : props.session.username);
const password = ref('');
const confirmPassword = ref('');
const busy = ref(false);
const error = ref('');

const PASSWORD_HINT = '至少 6 位，且不能全是数字';

function validate(): string {
  if (!username.value.trim()) return '用户名不能为空';
  if (password.value.length < 6) return `密码${PASSWORD_HINT}`;
  if (/^\d+$/.test(password.value)) return '密码不能全是数字';
  if (props.session.firstRun && password.value !== confirmPassword.value) return '两次输入的密码不一致';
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
</script>

<template>
  <div class="gate">
    <div class="gate-card card">
      <div class="gate-icon"><FluentIcon name="people" :size="28" /></div>
      <h1>{{ session.firstRun ? '设置 Web 远程账户' : '登录 Web 远程' }}</h1>
      <p class="muted">
        {{ session.firstRun
          ? '首次访问请设置用户名和密码，之后在手机或浏览器中用同一账户登录。'
          : '请输入远程用户名和密码以继续。' }}
      </p>
      <form @submit.prevent="submit">
        <label>
          <span>用户名</span>
          <input v-model="username" type="text" autocomplete="username" placeholder="admin" />
        </label>
        <label>
          <span>密码</span>
          <input v-model="password" type="password" autocomplete="current-password" :placeholder="PASSWORD_HINT" />
        </label>
        <label v-if="session.firstRun">
          <span>确认密码</span>
          <input v-model="confirmPassword" type="password" autocomplete="new-password" placeholder="再次输入密码" />
        </label>
        <div v-if="error" class="gate-error">{{ error }}</div>
        <button class="gate-submit" type="submit" :disabled="busy">
          {{ busy ? '请稍候…' : (session.firstRun ? '创建并进入' : '登录') }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped lang="scss">
.gate {
  // 移动浏览器的 100vh 常把地址栏/底部工具栏算进去，导致视觉重心偏下。
  // 100dvh 是实际可见视口高度，能保证卡片真正水平垂直居中。
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 20px;
  background: var(--bg);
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
</style>
