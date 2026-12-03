<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IS_WEB, invoke, webAuthnCapability, webAuthnRegister, type WebAuthnCredential,
} from '../bridge';
import {
  ACCENT_MODE_OPTIONS,
  ACCENT_PALETTE,
  DIR_TEMPLATE_HINT,
  NAMING_TEMPLATE_HINT,
  QUALITY_OPTIONS,
  THEME_OPTIONS,
} from '../constants';
import { useAppState } from '../composables/useAppState';
import { useImageCache } from '../composables/useImageCache';
import { projectLicense, thirdPartyDocs, type LicenseDoc } from '../licenses';
import type { AccentMode, ThemeMode } from '../types';
import CodecSort from './CodecSort.vue';
import FluentIcon from './FluentIcon.vue';
import FluentInput from './FluentInput.vue';
import FluentSelect from './FluentSelect.vue';

const {
  downloadDir, namingTemplate, multiPageDirTemplate, collectionDirTemplate,
  quality, codecOrder, concurrency, cacheMB, maxCacheMB, cacheInvalid,
  themeMode, accentMode, customAccent, recentAccents, effectiveAccent, supportsAccent,
  user, openUserSpace, logout, openLoginDialog,
  changeDownloadDir, notify, openModal, closeModal,
  setThemeMode, setAccentMode, chooseAccent,
  webRemote, webRemotePort, webRemoteUsername, webRemotePassword, webRemotePasswordConfirm, webRemoteHasPassword,
  saveWebRemote, resetWebRemote, toggleWebRemote,
} = useAppState();

// 头像走本地缓存，避免 Win7 内置 WebView2 109 直接请求 B 站 CDN 时加载失败。
const { imageSrc } = useImageCache();
const avatarSrc = computed(() => (user.value.isLogin && user.value.face ? imageSrc(user.value.face) : ''));

// ---- Web 远程开关与账户重置确认 ----
const resetStage = ref<'' | 'confirm' | 'done'>('');
const resetBusy = ref(false);

/** 勾选即启动/停止远程服务，立即生效；与「保存远程设置」解耦。 */
function onRemoteToggle(e: Event) {
  toggleWebRemote((e.target as HTMLInputElement).checked);
}

function onSaveRemote() {
  if (!webRemoteUsername.value.trim()) {
    resetStage.value = 'confirm';
    return;
  }
  void saveWebRemote();
}

async function confirmReset() {
  resetBusy.value = true;
  const ok = await resetWebRemote();
  resetBusy.value = false;
  if (!ok) return;
  if (!IS_WEB) {
    await refreshPasskeys();
    resetStage.value = 'done';
  } else {
    // Web 会话已清空：确认后回到首次设置门禁。
    resetStage.value = '';
    window.location.reload();
  }
}


// ---- WebAuthn 通行密钥管理（Web 与 Tauri 均可撤销，注册仅限浏览器安全上下文）----
const passkeyCredentials = ref<WebAuthnCredential[]>([]);
/** 通行密钥列表默认折叠，点击标题区才展开。 */
const passkeyExpanded = ref(false);
const passkeyUsable = ref(false);
const passkeyReason = ref('');
const passkeyBusy = ref(false);
const passkeyError = ref('');

async function refreshPasskeys() {
  try {
    const result = await invoke<{ credentials: WebAuthnCredential[] }>('webauthn_list');
    passkeyCredentials.value = result.credentials ?? [];
  } catch {
    passkeyCredentials.value = [];
  }
}

onMounted(async () => {
  await refreshPasskeys();
  if (IS_WEB) {
    const cap = await webAuthnCapability();
    passkeyUsable.value = cap.usable && 'PublicKeyCredential' in window && window.isSecureContext;
    passkeyReason.value = cap.reason;
  }
});

/** 通行密钥添加时间：后端 createdAt 是 Unix 秒，转成浏览器本地时间。 */
function passkeyAddedAt(ts: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return '未知';
  const d = new Date(ts * 1000);
  if (Number.isNaN(d.getTime())) return '未知';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** 与登录页一致：通行密钥操作只给用户可读的简短提示，不回显浏览器或后端原始异常。 */
function passkeyActionError(action: 'register' | 'revoke', e: unknown): string {
  const name = (e as { name?: string } | null)?.name;
  if (action === 'register') {
    return name === 'NotAllowedError'
      ? '添加通行密钥已取消或未获授权，请重试'
      : '添加通行密钥失败，请检查浏览器权限后重试';
  }
  return '撤销通行密钥失败，请重试';
}

async function registerPasskey() {
  passkeyBusy.value = true;
  passkeyError.value = '';
  try {
    await webAuthnRegister();
    await refreshPasskeys();
  } catch (e) {
    passkeyError.value = passkeyActionError('register', e);
  } finally {
    passkeyBusy.value = false;
  }
}

async function revokePasskey(id: string) {
  passkeyBusy.value = true;
  passkeyError.value = '';
  try {
    await invoke('webauthn_revoke', { id });
    await refreshPasskeys();
  } catch (e) {
    passkeyError.value = passkeyActionError('revoke', e);
  } finally {
    passkeyBusy.value = false;
  }
}

const colorPicker = ref<HTMLInputElement | null>(null);
/**
 * 主题色来源下拉仅支持系统强调色的平台保留（Windows / macOS / GNOME 系）；
 * Web、鸿蒙与其它 Linux 参照 Web 策略：固定手动并常驻色板。
 */
const accentOptions = computed(() => (supportsAccent.value ? ACCENT_MODE_OPTIONS : []));
/** 固定手动：无来源下拉，色板常驻（Web / 鸿蒙 / 非 GNOME Linux）。 */
const accentFixedManual = computed(() => IS_WEB || !supportsAccent.value);

function onThemeMode(v: string | number) { setThemeMode(v as ThemeMode); }
function onAccentMode(v: string | number) { setAccentMode(v as AccentMode); }

/** 浅色块上的对勾改用深色，避免白勾在亮黄/亮绿上看不清。 */
function isLight(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

/** 色板选中态：Web 固定手动模式，不再依赖 accentMode。 */
function isAccentSelected(hex: string) {
  return IS_WEB ? customAccent.value === hex : accentMode.value === 'custom' && customAccent.value === hex;
}

/** 「查看颜色」用浏览器原生取色器，选完即时应用并保存（Web 存本地，桌面端写盘）。 */
function openColorPicker() { colorPicker.value?.click(); }
function onColorInput(e: Event) { chooseAccent((e.target as HTMLInputElement).value); }

// ---- 开源许可查看器 ----
// 整块默认折叠；展开后点击任意项目在独立弹窗里查看全文。
const licenseExpanded = ref(false);
const licenseDocs: LicenseDoc[] = [projectLicense, ...thirdPartyDocs];
const licenseDialog = ref<LicenseDoc | null>(null);
function showLicense(doc: LicenseDoc) {
  licenseDialog.value = doc;
}
</script>

<template>
  <section class="page settings-page">
    <div class="page-head">
      <div>
        <h1>设置</h1>
        <p class="section-sub">{{ IS_WEB ? '外观主题与主题色保存在当前浏览器本地存储，其余选项与远程主机共用 data/config.json。' : '这些选项与命令行共用同一份 data/config.json，修改后自动保存。' }}</p>
      </div>
    </div>

    <!-- 整页一个大卡片，滚动发生在卡片内部；卡片自身阴影不受滚动容器裁切。 -->
    <div class="card settings-shell">
      <div class="settings-scroll">
        <!-- 两列独立排布：右侧主题色面板展开只撑高右列，不会把左下的「文件名格式」分区一起往下推。 -->
        <div class="settings-columns">
          <div class="settings-column">
            <!-- 用户卡片：展示当前 B 站登录态，提供查看个人空间 / 退出登录。 -->
            <div class="settings-section subtle-card user-card">
              <h2 class="section-title">账号</h2>
              <div class="user-profile">
                <div class="user-avatar">
                  <img v-if="user.isLogin && user.face" :src="avatarSrc" alt="头像" referrerpolicy="no-referrer" />
                  <FluentIcon v-else name="people" :size="24" />
                </div>
                <div class="user-text">
                  <strong>{{ user.isLogin ? (user.uname || '已登录') : (user.hasCredentials ? '登录已失效' : '未登录') }}</strong>
                  <div class="tiny muted">{{ user.isLogin ? '已登录 B 站，可下载高清与会员内容' : (user.hasCredentials ? '凭据已过期或被踢下线，请重新扫码登录' : '扫码登录可解锁高清与会员内容') }}</div>
                </div>
              </div>
              <div class="user-actions">
                <template v-if="user.isLogin">
                  <fluent-button appearance="outline" @click="openUserSpace">
                    <FluentIcon slot="start" name="link" :size="15" /> 查看个人空间
                  </fluent-button>
                  <fluent-button class="logout-button" appearance="outline" @click="logout">
                    <FluentIcon slot="start" name="people" :size="15" /> 退出登录
                  </fluent-button>
                </template>
                <fluent-button v-else appearance="primary" @click="openLoginDialog">
                  <FluentIcon slot="start" name="people" :size="15" /> {{ user.hasCredentials ? '重新登录' : '扫码登录' }}
                </fluent-button>
              </div>
            </div>

            <div class="settings-section subtle-card">
              <h2 class="section-title">下载</h2>
              <div class="setting-row" :class="{ column: IS_WEB }">
                <div>
                  <strong>下载目录</strong>
                  <div class="tiny muted">{{ IS_WEB ? '远程主机上的绝对路径，输入后自动保存' : '点击选择成品 MP4 的保存位置' }}</div>
                </div>
                <FluentInput v-if="IS_WEB" v-model="downloadDir" class="path-input" type="text" />
                <button v-else class="path-field" title="点击更改下载目录" @click="changeDownloadDir">
                  <FluentIcon name="folder" :size="15" />
                  <span class="path-text">{{ downloadDir }}</span>
                  <FluentIcon name="chevron" :size="13" />
                </button>
              </div>
              <div class="setting-row">
                <div><strong>默认清晰度</strong><div class="tiny muted">缺档时自动升一级，帧率取最高</div></div>
                <div class="setting-field">
                  <FluentSelect v-model="quality" :options="QUALITY_OPTIONS" />
                </div>
              </div>
              <div class="setting-row">
                <div><strong>编码优先级</strong><div class="tiny muted">从左到右尝试，AVC 始终兜底</div></div>
                <div class="setting-field"><CodecSort v-model="codecOrder" /></div>
              </div>
              <div class="setting-row">
                <div><strong>并发数</strong><div class="tiny muted">同时下载的分 P 数量</div></div>
                <div class="setting-field short"><FluentInput v-model="concurrency" type="number" :min="1" :max="32" /></div>
              </div>
            </div>

            <div class="settings-section subtle-card">
              <h2 class="section-title">文件名格式</h2>
              <div class="setting-row column">
                <div><strong>成品文件名</strong><div class="tiny muted">可用变量：{{ NAMING_TEMPLATE_HINT }}</div></div>
                <div class="setting-field wide"><FluentInput v-model="namingTemplate" type="text" /></div>
              </div>
              <div class="setting-row column">
                <div><strong>多 P 视频文件夹</strong><div class="tiny muted">可用变量：{{ DIR_TEMPLATE_HINT }}</div></div>
                <div class="setting-field wide"><FluentInput v-model="multiPageDirTemplate" type="text" /></div>
              </div>
              <div class="setting-row column">
                <div><strong>合集 / UP 主文件夹</strong><div class="tiny muted">可用变量：{{ DIR_TEMPLATE_HINT }}</div></div>
                <div class="setting-field wide"><FluentInput v-model="collectionDirTemplate" type="text" /></div>
              </div>
              <div class="tip subtle-card">
                <FluentIcon name="info" :size="18" />
                <span class="tiny muted">留空将恢复默认。文件名无需手写 .mp4；非法字符会被自动替换，过长自动截断。修改后自动保存，仅对新下载生效。</span>
              </div>
            </div>
          </div>

          <div class="settings-column">
            <div class="settings-section subtle-card">
              <h2 class="section-title">性能与外观</h2>
              <div class="setting-row">
                <div><strong>内存下载缓存</strong></div>
                <div class="setting-field short">
                  <FluentInput v-model="cacheMB" type="number" :min="0" :max="maxCacheMB" />
                  <div v-if="cacheInvalid" class="invalid-text">数值无效</div>
                </div>
              </div>
              <div class="setting-row">
                <div><strong>外观主题</strong></div>
                <div class="setting-field">
                  <FluentSelect :model-value="themeMode" :options="THEME_OPTIONS" @update:model-value="onThemeMode" />
                </div>
              </div>

              <div v-if="accentFixedManual" class="setting-row accent-row">
                <div>
                  <strong>主题色</strong>
                  <div class="tiny muted">
                    {{ IS_WEB
                      ? '从下方色板选择，或用「查看颜色」自定义；仅保存在当前浏览器'
                      : '当前平台无法读取系统主题色，从下方色板选择或用「查看颜色」自定义' }}
                  </div>
                </div>
                <div class="setting-field current-accent">
                  <span class="accent-dot" :style="{ background: effectiveAccent }"></span>
                  {{ effectiveAccent.toUpperCase() }}
                </div>
              </div>
              <div v-else-if="!accentFixedManual" class="setting-row accent-row" :class="{ collapsed: accentMode !== 'custom' }">
                <div><strong>主题色</strong></div>
                <div class="setting-field">
                  <FluentSelect :model-value="accentMode" :options="accentOptions" @update:model-value="onAccentMode" />
                </div>
              </div>

              <!-- 固定手动平台（Web/鸿蒙/非 GNOME Linux）色板常驻；支持的平台仅在选「手动」时展开。 -->
              <Transition name="accent-collapse">
                <div v-if="accentFixedManual || accentMode === 'custom'" class="accent-picker">
                  <div class="accent-picker-inner">
                    <div class="accent-picker-content">
                      <div v-if="recentAccents.length" class="color-group">
                        <div class="group-label">最近使用的颜色</div>
                        <div class="color-grid recent">
                          <button
                            v-for="c in recentAccents"
                            :key="c"
                            class="color-swatch"
                            :class="{ selected: isAccentSelected(c), 'dark-check': isLight(c) }"
                            :style="{ background: c }"
                            :title="c"
                            @click="chooseAccent(c)"
                          >
                            <FluentIcon v-if="isAccentSelected(c)" name="check" :size="14" />
                          </button>
                        </div>
                      </div>
                      <div class="color-group">
                        <div class="color-grid">
                          <button
                            v-for="c in ACCENT_PALETTE"
                            :key="c"
                            class="color-swatch"
                            :class="{ selected: isAccentSelected(c), 'dark-check': isLight(c) }"
                            :style="{ background: c }"
                            :title="c"
                            @click="chooseAccent(c)"
                          >
                            <FluentIcon v-if="isAccentSelected(c)" name="check" :size="14" />
                          </button>
                        </div>
                      </div>
                      <div class="custom-row">
                        <div><strong>自定义颜色</strong><div class="tiny muted">当前 {{ effectiveAccent.toUpperCase() }}</div></div>
                        <fluent-button class="color-button" appearance="outline" @click="openColorPicker">查看颜色</fluent-button>
                        <input ref="colorPicker" class="native-color" type="color" :value="customAccent" @input="onColorInput" />
                      </div>
                    </div>
                  </div>
                </div>
              </Transition>

              <div class="divider"></div>
              <div class="tip subtle-card">
                <FluentIcon name="info" :size="18" />
                <span class="tiny muted">缓存只在进程内复用相同 CDN 流；写盘采用双缓冲流式写入，不会等缓存占满才落盘。</span>
              </div>
            </div>
            <div class="settings-section subtle-card">
              <h2 class="section-title">Web 远程</h2>
              <div v-if="!IS_WEB" class="setting-row remote-toggle-row">
                <div><strong>开启 Web 远程</strong><div class="tiny muted">勾选后立即在本机后台启动或停止远程服务</div></div>
                <label class="remote-toggle" title="勾选立即开启">
                  <input v-model="webRemote" type="checkbox" @change="onRemoteToggle" />
                </label>
              </div>
              <div class="setting-row column">
                <div>
                  <strong>远程用户名</strong>
                  <div class="tiny muted">
                    {{ IS_WEB ? '首次访问设置的账户名；留空并保存将重置远程账户' : '手机浏览器访问时使用的账户名；留空并保存将删除登录用户与全部通行密钥' }}
                  </div>
                </div>
                <div class="setting-field wide">
                  <FluentInput v-model="webRemoteUsername" type="text" autocomplete="username" />
                </div>
              </div>
              <div class="setting-row column">
                <div>
                  <strong>远程密码</strong>
                  <div class="tiny muted">{{ webRemoteHasPassword ? '留空表示不修改当前密码' : '至少 6 位，且不能全是数字' }}</div>
                </div>
                <div class="setting-field wide">
                  <FluentInput v-model="webRemotePassword" type="password" autocomplete="new-password" placeholder="留空不修改" />
                </div>
              </div>
              <div v-if="webRemotePassword" class="setting-row column">
                <div>
                  <strong>确认远程密码</strong>
                  <div class="tiny muted">再次输入新密码以确认</div>
                </div>
                <div class="setting-field wide">
                  <FluentInput v-model="webRemotePasswordConfirm" type="password" autocomplete="new-password" placeholder="再次输入新密码" />
                </div>
              </div>
              <div v-if="!IS_WEB" class="setting-row">
                <div><strong>端口</strong><div class="tiny muted">默认 2636，手机访问需用同一局域网 IP</div></div>
                <div class="setting-field short"><FluentInput v-model="webRemotePort" type="number" :min="1" :max="65535" /></div>
              </div>
              <div class="setting-row remote-save-row">
                <span class="tiny muted">{{ IS_WEB ? '修改后立即对下次登录生效' : '仅保存账户与端口，不影响远程开关' }}</span>
                <fluent-button appearance="primary" @click="onSaveRemote">保存远程设置</fluent-button>
              </div>

              <div class="passkey-block">
                <div
                  class="passkey-head"
                  role="button"
                  tabindex="0"
                  :aria-expanded="passkeyExpanded"
                  @click="passkeyExpanded = !passkeyExpanded"
                  @keydown.enter.prevent="passkeyExpanded = !passkeyExpanded"
                  @keydown.space.prevent="passkeyExpanded = !passkeyExpanded"
                >
                  <div class="passkey-head-text">
                    <strong>通行密钥（WebAuthn）</strong>
                    <div class="tiny muted">
                      {{ IS_WEB
                        ? '无密码登录；浏览器需 localhost 或 HTTPS 域名'
                        : '可在此撤销已注册的登录令牌' }}
                    </div>
                  </div>
                  <span class="passkey-chevron" :class="{ expanded: passkeyExpanded }" aria-hidden="true">
                    <FluentIcon name="chevron" :size="16" />
                  </span>
                </div>
                <div v-if="IS_WEB && !passkeyUsable" class="tiny muted passkey-tip">
                  {{ passkeyReason || '当前环境不支持通行密钥' }}
                </div>
                <div v-if="passkeyError" class="tiny passkey-error">{{ passkeyError }}</div>
                <Transition name="accent-collapse">
                  <div v-if="passkeyExpanded" class="passkey-details">
                    <div v-if="passkeyCredentials.length" class="passkey-list">
                      <div v-for="c in passkeyCredentials" :key="c.id" class="passkey-row">
                        <span class="passkey-id" :title="c.id">{{ c.id.slice(0, 18) }}…</span>
                        <span class="tiny muted passkey-label">{{ c.label }}</span>
                        <span class="tiny muted passkey-time">添加时间：{{ passkeyAddedAt(c.createdAt) }}</span>
                        <fluent-button class="passkey-revoke" appearance="secondary" :disabled="passkeyBusy" @click="revokePasskey(c.id)">
                          撤销
                        </fluent-button>
                      </div>
                    </div>
                    <div v-else class="tiny muted passkey-empty">尚未注册通行密钥</div>
                    <fluent-button
                      v-if="IS_WEB && passkeyUsable"
                      class="passkey-register"
                      appearance="secondary"
                      :disabled="passkeyBusy"
                      @click="registerPasskey"
                    >
                      {{ passkeyBusy ? '添加中…' : '添加通行密钥' }}
                    </fluent-button>
                  </div>
                </Transition>
              </div>
            </div>

            <!-- 开源许可：整块默认折叠，与通行密钥一致；点击标题展开列表。 -->
            <div class="settings-section subtle-card license-card">
              <div
                class="license-head"
                role="button"
                tabindex="0"
                :aria-expanded="licenseExpanded"
                @click="licenseExpanded = !licenseExpanded"
                @keydown.enter.prevent="licenseExpanded = !licenseExpanded"
                @keydown.space.prevent="licenseExpanded = !licenseExpanded"
              >
                <strong class="section-title">开源许可</strong>
                <span class="license-chevron" :class="{ expanded: licenseExpanded }" aria-hidden="true">
                  <FluentIcon name="chevron" :size="16" />
                </span>
              </div>
              <Transition name="accent-collapse">
                <div v-if="licenseExpanded" class="license-details">
                  <div class="license-list">
                    <button
                      v-for="doc in licenseDocs"
                      :key="doc.id"
                      type="button"
                      class="license-row"
                      :title="`查看 ${doc.title}`"
                      @click="showLicense(doc)"
                    >
                      <span class="license-row-text">
                        <strong>{{ doc.title }}</strong>
                        <span class="tiny muted">{{ doc.subtitle }}</span>
                      </span>
                      <FluentIcon name="chevron" :size="16" />
                    </button>
                  </div>
                </div>
              </Transition>
            </div>

          </div>
        </div>
      </div>
    </div>

    <transition name="reset-fade" @before-enter="openModal" @after-leave="closeModal">
      <div v-if="resetStage" class="reset-overlay" @click.self="resetStage = ''">
        <div class="card reset-dialog">
          <div class="dialog-head">
            <strong>{{ resetStage === 'done' ? '重置完成' : '重置 Web 远程账户？' }}</strong>
            <button class="dialog-close" title="关闭" @click="resetStage = ''">
              <FluentIcon name="close" :size="16" />
            </button>
          </div>
          <template v-if="resetStage === 'confirm'">
            <p class="confirm-text">
              将删除 Web 登录用户和全部通行密钥，远程服务一并停止；下次访问时需重新设置用户名和密码。此操作不可撤销。
            </p>
            <div class="dialog-actions">
              <fluent-button :disabled="resetBusy" @click="resetStage = ''">取消</fluent-button>
              <fluent-button appearance="primary" :disabled="resetBusy" @click="confirmReset">
                {{ resetBusy ? '重置中…' : '确认重置' }}
              </fluent-button>
            </div>
          </template>
          <template v-else>
            <p class="confirm-text">已删除 Web 登录用户与全部通行密钥，恢复到未设置用户名密码状态。</p>
            <div class="dialog-actions">
              <fluent-button appearance="primary" @click="resetStage = ''">知道了</fluent-button>
            </div>
          </template>
        </div>
      </div>
    </transition>

    <!-- 开源许可全文：与二维码登录弹窗一样 Teleport 到 body，
         避免被 .body 的 modal-open blur 一起糊掉。 -->
    <Teleport to="body">
      <transition name="login-fade" @before-enter="openModal" @leave="closeModal">
        <div v-if="licenseDialog" class="license-overlay" @click.self="licenseDialog = null">
          <div class="card license-dialog" role="dialog" aria-modal="true" :aria-label="licenseDialog.title">
            <div class="dialog-head">
              <strong>{{ licenseDialog.title }}</strong>
              <button class="dialog-close" title="关闭" @click="licenseDialog = null">
                <FluentIcon name="close" :size="16" />
              </button>
            </div>
            <div class="tiny muted license-dialog-sub">{{ licenseDialog.subtitle }}</div>
            <pre class="license-text">{{ licenseDialog.text }}</pre>
          </div>
        </div>
      </transition>
    </Teleport>
  </section>
</template>

<style scoped lang="scss">
// 设置页固定高度：页头不动，整页一个大卡片占满剩余空间，滚动发生在卡片内部。
// 大卡片自身阴影不参与滚动裁切，内部分区用无阴影的 subtle-card，彻底避开阴影被裁的问题。
.settings-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;

  .page-head { flex: none; }
}
.settings-shell {
  flex: 1;
  min-height: 0;
  // 底部不留额外 margin：与左侧导航栏底部对齐（同属 .body 的 flex 子项）。
  margin: 0 4px;
  display: flex;
  overflow: hidden; // 裁切内部滚动内容到圆角内，不影响卡片自身阴影
}
.settings-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 20px 24px 32px;
}

// 两列独立 flex：右列展开不影响左列高度，避免「文件名格式」分区被下压。
.settings-columns {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.settings-column {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.settings-section {
  // 大卡片内保持亮面，提示块用 --card-weak 形成层次；无阴影，滚动裁切不影响观感。
  background: var(--card);
  padding: 16px 18px;

  h2 { margin-bottom: 6px; }
}
// 账号卡片：头像 + 昵称 + 两个操作按钮（查看个人空间 / 退出登录）。
.user-profile {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0 12px;
}
.user-avatar {
  width: 46px;
  height: 46px;
  flex: none;
  border-radius: 12px;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: linear-gradient(145deg, var(--accent-hover), var(--accent));
  color: var(--accent-on);

  img { width: 100%; height: 100%; object-fit: cover; display: block; }
}
.user-text {
  flex: 1;
  min-width: 0;

  strong { display: block; font-size: 14px; }
  .tiny { margin-top: 2px; }
}
.user-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;

  fluent-button { --borderRadiusMedium: 8px; }
}
// 退出登录是危险操作：文字与描边统一用错误色，和普通次级按钮区分。
.logout-button {
  color: var(--error);
  --neutralForegroundRest: var(--error);
  --neutralForegroundHover: var(--error);
  --neutralForegroundActive: var(--error);
  --neutralStrokeRest: var(--error);
  --neutralStrokeHover: var(--error);
  --neutralStrokeActive: var(--error);
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 9px 0;
  border-bottom: 1px solid var(--stroke);

  &:last-child { border-bottom: 0; }
  strong { font-size: 13px; font-weight: 600; }
}
.setting-field {
  width: 230px;
  flex: none;

  &.short { width: 110px; }
}
.invalid-text {
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--error);
}
.path-input {
  width: 230px;
  flex: none;
}
.remote-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  cursor: pointer;

  input {
    width: 16px;
    height: 16px;
    accent-color: var(--accent);
  }
}
.remote-save-row {
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  // 分隔线交由下方 passkey-block 的 border-top 统一绘制，避免出现两条。
  border-bottom: 0;
}
.passkey-block {
  // 上方横线是上一行的 border-bottom，下方横线是这里的 border-top；
  // 两者都紧贴保存行内容，使其在两条线的垂直中心。
  margin-top: 0;
  padding-top: 0;
  border-top: 1px solid var(--stroke);
}
.passkey-tip { margin: 2px 0 6px; }
.passkey-error { margin: 6px 0; color: var(--error); }
.passkey-list { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.passkey-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 8px;
  background: var(--hover);
  font-size: 12px;

  .passkey-id {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    // 凭据 ID 是随机串，但这里不是代码场景；沿用正文 Segoe UI Variable Text，
    // 与「添加时间」「撤销」保持一致，避免等宽字体在 Fluent 界面里显得突兀。
  }
}
.passkey-time { flex: none; white-space: nowrap; }
.passkey-empty { margin-top: 8px; }
// 标题整块可点击展开/折叠列表；添加通行密钥按钮放在列表底部，仅 Web 端可见。
.passkey-head {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 14px 0 2px;
  border-radius: 8px;
  outline: none;

  &:hover .passkey-head-text strong { color: var(--accent); }
  &:focus-visible { box-shadow: 0 0 0 2px var(--accent); }
}
.passkey-head-text { flex: 1; min-width: 0; }
.passkey-register {
  // 作为 grid 子项默认会被拉伸成整行宽；这里收缩为按钮自身宽度，避免变成贴底的大色块。
  justify-self: start;
  align-self: start;
  margin: 10px 0 6px;
  min-width: 132px;
  --borderRadiusMedium: 8px;
}
.passkey-chevron {
  flex: none;
  display: inline-flex;
  color: var(--text-2);
  transition: transform 160ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1));

  &.expanded { transform: rotate(90deg); }
}
.passkey-details {
  display: grid;
  grid-template-rows: 1fr;
  overflow: hidden;
}
.path-field {
  width: 230px;
  height: 34px;
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid var(--stroke-strong);
  border-radius: 8px;
  background: var(--field);
  color: var(--text);
  text-align: left;
  transition: border-color 0.15s ease, background 0.15s ease;

  &:hover { border-color: var(--accent); background: var(--hover); }
  &:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  .path-text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
}

.accent-row {
  // 覆盖 .setting-row 的下边框：展开后紧接选色面板，折叠后紧接提示卡片，
  // 两种状态下这根线都是多余的（与其他分区最后一行「无下边框」保持一致）。
  border-bottom: 0;
  padding-bottom: 6px;
  transition: padding-bottom 200ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1));
}
.accent-row.collapsed { padding-bottom: 9px; }
.current-accent {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-2);
  font-variant-numeric: tabular-nums;
}
.accent-dot {
  width: 16px;
  height: 16px;
  flex: none;
  border-radius: 5px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  box-shadow: 0 0 0 2px var(--card);
}

/* 手动选色面板：用 grid 行高从 0fr → 1fr 做真实的高度折叠，不写死 max-height。 */
.accent-picker {
  display: grid;
  grid-template-rows: 1fr;
  overflow: hidden;
  transform-origin: top;
}
.accent-picker-inner { min-height: 0; overflow: hidden; }
// 左右留 6px：选中色块的 outline 向外扩 4px，避免被 picker 的 overflow:hidden 切掉。
.accent-picker-content { padding: 4px 6px 12px; }
.accent-collapse-enter-active,
.accent-collapse-leave-active {
  transition: grid-template-rows 200ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1)),
    opacity 160ms ease,
    transform 200ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1));
}
.accent-collapse-enter-from,
.accent-collapse-leave-to { grid-template-rows: 0fr; opacity: 0; transform: translateY(-4px); }
.accent-collapse-enter-to,
.accent-collapse-leave-from { grid-template-rows: 1fr; opacity: 1; transform: translateY(0); }
.color-group + .color-group { margin-top: 10px; }
.group-label { font-size: 12px; font-weight: 600; color: var(--text-2); margin-bottom: 6px; }
.color-grid {
  display: grid;
  grid-template-columns: repeat(9, 28px);
  gap: 5px;

  &.recent { grid-template-columns: repeat(9, 28px); }
}
.color-swatch {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  display: grid;
  place-items: center;
  color: #fff;
  transition: transform 0.12s ease, box-shadow 0.12s ease;

  :deep(svg) { filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.45)); }
  &.dark-check {
    color: #1b1b1b;
    :deep(svg) { filter: drop-shadow(0 1px 1px rgba(255, 255, 255, 0.5)); }
  }
  &:hover { transform: translateY(-1px); box-shadow: 0 3px 8px rgba(0, 0, 0, 0.18); }
  &.selected { box-shadow: 0 0 0 2px var(--card-strong), 0 0 0 4px var(--accent); }
  &:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
}
.custom-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--stroke);

  strong { font-size: 13px; font-weight: 600; }
}
.color-button {
  width: 230px;
  flex: none;
  --borderRadiusMedium: 8px;
}
.native-color {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.tip { margin-top: 10px; padding: 10px; display: flex; gap: 10px; align-items: flex-start; }

@media (prefers-reduced-motion: reduce) {
  .accent-row { transition: none; }
  .accent-collapse-enter-active,
  .accent-collapse-leave-active { transition: none; }
}

@media (max-width: 900px) {
  .settings-columns { flex-direction: column; }
  .settings-column { width: 100%; }
}

@media (max-width: 720px) {
  .settings-page { height: auto; min-height: 0; }
  .settings-shell { margin: 0; overflow: visible; }
  .settings-scroll { overflow: visible; padding: 14px 12px 24px; }
  .settings-section { padding: 14px; }
  .setting-row,
  .setting-row.column {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .setting-field,
  .setting-field.short,
  .setting-field.wide,
  .path-input,
  .path-field {
    width: 100%;
  }
  .color-grid { grid-template-columns: repeat(auto-fill, 28px); }
  // 自定义颜色：左侧文字固定一列，按钮按内容宽度，不要把「自定义颜色」挤成竖排。
  .custom-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    strong { white-space: nowrap; }
  }
  .color-button { width: auto; min-width: 112px; }
  .remote-save-row { align-items: stretch; }
  // 通行密钥：ID / 标签 / 时间竖排左侧，撤销按钮右侧跨行居中，手机端不叠压。
  .passkey-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 6px 10px;
  }
  .passkey-id, .passkey-label, .passkey-time { grid-column: 1; }
  .passkey-revoke { grid-column: 2; grid-row: 1 / span 3; align-self: center; }
}

// 账户重置确认/完成弹框
.reset-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(0, 0, 0, 0.42);
}
.reset-dialog {
  width: min(420px, 100%);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--card-strong);
}
.dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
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

  fluent-button { --borderRadiusMedium: 6px; }
}
.reset-fade-enter-active,
.reset-fade-leave-active { transition: opacity 0.18s ease; }
.reset-fade-enter-from,
.reset-fade-leave-to { opacity: 0; }

// ---- 开源许可 ----
// 整块折叠：与通行密钥一致，标题区可点击/键盘操作，箭头展开时旋转 90°。
.license-head {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  border-radius: 8px;
  outline: none;

  .section-title { margin: 0; }
  &:hover .section-title { color: var(--accent); }
  &:focus-visible { box-shadow: 0 0 0 2px var(--accent); }
}
.license-chevron {
  flex: none;
  display: inline-flex;
  color: var(--text-2);
  transition: transform 160ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1));

  &.expanded { transform: rotate(90deg); }
}
.license-details {
  display: grid;
  grid-template-rows: 1fr;
  overflow: hidden;
}
.license-list {
  margin-top: 8px;
  border-top: 1px solid var(--stroke);
}
.license-row {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 6px;
  border-bottom: 1px solid var(--stroke);
  border-radius: 6px;
  text-align: left;
  color: var(--text);

  &:last-child { border-bottom: none; }
  &:hover { background: var(--hover); }
  > svg { flex: none; color: var(--text-2); }
}
.license-row-text {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
// 与二维码登录弹窗一致：遮罩本身不做 backdrop-filter，
// 背景模糊由 App.vue 给 .body 加 filter 实现；弹窗 Teleport 到 body 后不受影响。
.license-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.42);
}
.login-fade-enter-active,
.login-fade-leave-active { transition: opacity 0.18s ease; }
.login-fade-enter-from,
.login-fade-leave-to { opacity: 0; }

.license-dialog {
  width: min(760px, 100%);
  max-height: calc(100vh - 80px);
  padding: 18px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--card-strong);
}
.license-dialog-sub { margin: -4px 0 0; }
.license-text {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 14px;
  overflow: auto;
  border: 1px solid var(--stroke);
  border-radius: 8px;
  background: var(--card-weak);
  font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  user-select: text;
}
</style>
