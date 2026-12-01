import { hilog } from '@kit.PerformanceAnalysisKit';
import BuildProfile from 'BuildProfile';

const DOMAIN = 0x0000;
const TAG = 'BiliDL-Debug';

// 以下两个常量由 scripts/package-harmony.mjs 在 --web-debug / --debug-panel 时
// 临时替换，构建结束后恢复。debug 构建模式由 BuildProfile.DEBUG 自动开启，
// release 构建默认关闭，避免调试入口进入正式包。
const FORCE_WEB_DEBUG: boolean = false;
const FORCE_PANEL: boolean = false;

/**
 * 鸿蒙端统一调试开关。
 * - debug 构建：CDP/WebView 调试与页面内调试面板默认开启。
 * - release 构建：默认全部关闭；需要临时排查时打包脚本加 --web-debug / --debug-panel。
 */
export class DebugConfig {
  static readonly enabled: boolean = BuildProfile.DEBUG || FORCE_WEB_DEBUG || FORCE_PANEL;
  static readonly webDebugging: boolean = BuildProfile.DEBUG || FORCE_WEB_DEBUG;
  static readonly panel: boolean = BuildProfile.DEBUG || FORCE_PANEL;
  static readonly buildMode: string = BuildProfile.BUILD_MODE_NAME;

  static log(message: string): void {
    if (DebugConfig.enabled) {
      hilog.info(DOMAIN, TAG, '%{public}s', message);
    }
  }

  static warn(message: string): void {
    if (DebugConfig.enabled) {
      hilog.warn(DOMAIN, TAG, '%{public}s', message);
    }
  }
}
