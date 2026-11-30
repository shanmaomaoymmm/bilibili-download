import { common } from '@kit.AbilityKit';
import { webview } from '@kit.ArkWeb';
import { TauriBridge } from '../service/TauriBridge';
import { NativeBridge } from '../service/NativeBridge';

/**
 * 鸿蒙端直接运行桌面端 Vite 产物（rawfile/www）。
 * 通过 Tauri 兼容脚本 + 本地原生桥接，让同一份 Vue 界面调用本地实现，
 * 不依赖 PC 上的 Web 远程服务。
 */
@Entry
@Component
struct Index {
  private controller: webview.WebviewController = new webview.WebviewController();
  private nativeBridge: NativeBridge | null = null;
  @State private ready: boolean = false;
  @State private initError: string = '';

  aboutToAppear(): void {
    try {
      // 调试期打开 ArkWeb DevTools/CDP；发布版本应关闭或改为构建开关。
      webview.WebviewController.setWebDebuggingAccess(true);
    } catch (error) {
      console.error('[web-debug] ' + JSON.stringify(error));
    }

    const context = getContext(this) as common.UIAbilityContext;
    const backend: TauriBridge = new TauriBridge(context, this.controller);
    this.nativeBridge = new NativeBridge(backend);
    this.ready = true;
  }

  build() {
    Column() {
      if (this.ready) {
        Web({
          src: $rawfile('www/index.html'),
          controller: this.controller,
        })
          .width('100%')
          .height('100%')
          .javaScriptAccess(true)
          .domStorageAccess(true)
          .databaseAccess(true)
          .fileAccess(true)
          .imageAccess(true)
          .mixedMode(MixedMode.All)
          .zoomAccess(false)
          .javaScriptProxy({
            object: this.nativeBridge,
            name: '__BiliNative',
            methodList: ['invoke'],
            asyncMethodList: ['invokeAsync'],
            controller: this.controller,
          })
          .onErrorReceive((event) => {
            if (event && event.error) {
              this.initError = `页面加载失败：${event.error.getErrorInfo()}`;
            }
          });
      }
      if (this.initError.length > 0) {
        Text(this.initError)
          .fontSize(14)
          .fontColor('#B00020')
          .padding(16);
      }
    }
    .width('100%')
    .height('100%');
  }
}
