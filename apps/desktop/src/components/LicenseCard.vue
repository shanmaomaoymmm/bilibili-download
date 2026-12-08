<script setup lang="ts">
import { ref } from 'vue';
import { projectLicense, thirdPartyDocs, type LicenseDoc } from '../licenses';
import { useAppState } from '../composables/useAppState';
import FluentIcon from './FluentIcon.vue';

const { openModal, closeModal } = useAppState();

// 整块默认折叠；展开后点击任意项目在独立弹窗里查看全文。
const licenseExpanded = ref(false);
const licenseDocs: LicenseDoc[] = [projectLicense, ...thirdPartyDocs];
const licenseDialog = ref<LicenseDoc | null>(null);
function showLicense(doc: LicenseDoc) {
  licenseDialog.value = doc;
}
</script>

<template>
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
      <strong class="section-title">{{ $t('开源许可') }}</strong>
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
            :title="$t('查看 {title}', { title: doc.title })"
            @click="showLicense(doc)"
          >
            <span class="license-row-text">
              <strong>{{ $t(doc.title) }}</strong>
              <span class="tiny muted">{{ $t(doc.subtitle) }}</span>
            </span>
            <FluentIcon name="chevron" :size="16" />
          </button>
        </div>
      </div>
    </Transition>

    <!-- 开源许可全文：与二维码登录弹窗一样 Teleport 到 body，
         避免被 .body 的 modal-open blur 一起糊掉。 -->
    <Teleport to="body">
      <transition name="login-fade" @before-enter="openModal" @leave="closeModal">
        <div v-if="licenseDialog" class="license-overlay" @click.self="licenseDialog = null">
          <div class="card license-dialog" role="dialog" aria-modal="true" :aria-label="licenseDialog.title">
            <div class="dialog-head">
              <strong>{{ licenseDialog.title }}</strong>
              <button class="dialog-close" :title="$t('关闭')" @click="licenseDialog = null">
                <FluentIcon name="close" :size="16" />
              </button>
            </div>
            <div class="tiny muted license-dialog-sub">{{ licenseDialog.subtitle }}</div>
            <pre class="license-text">{{ licenseDialog.text }}</pre>
          </div>
        </div>
      </transition>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
// 开源许可整块折叠：与通行密钥一致，标题区可点击/键盘操作，箭头展开时旋转 90°。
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
