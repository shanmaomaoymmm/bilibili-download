import { common } from '@kit.AbilityKit';
import { webview } from '@kit.ArkWeb';
import { TauriBridge } from '../service/TauriBridge';
import { NativeBridge } from '../service/NativeBridge';
import { DebugConfig } from '../service/DebugConfig';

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
  @State private debugExpanded: boolean = false;
  @State private debugText: string = '';

  aboutToAppear(): void {
    // CDP 只由构建模式/打包参数决定：release 包默认不暴露调试端口。
    if (DebugConfig.webDebugging) {
      try {
        webview.WebviewController.setWebDebuggingAccess(true);
        DebugConfig.log('ArkWeb CDP/WebView 调试已开启');
      } catch (error) {
        DebugConfig.warn('开启 WebView 调试失败: ' + JSON.stringify(error));
      }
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
      if (DebugConfig.panel) {
        Column() {
          if (this.debugExpanded) {
            Text(this.debugText)
              .fontSize(11)
              .fontColor('#CFE8FF')
              .lineHeight(16)
              .padding({ left: 10, right: 10, bottom: 6 })
              .textAlign(TextAlign.Start);
          }
          Text(this.debugExpanded ? '收起调试' : '调试信息')
            .fontSize(11)
            .fontColor('#FFFFFF')
            .padding({ left: 10, right: 10, top: 4, bottom: 4 })
            .onClick(() => {
              this.debugExpanded = !this.debugExpanded;
              if (this.debugExpanded) {
                this.debugText = this.nativeBridge !== null
                  ? this.nativeBridge.debugInfo()
                  : '原生桥尚未就绪';
              }
            });
        }
        .backgroundColor('#CC202830')
        .borderRadius(8)
        .position({ x: 12, y: 72 });
      }
    }
    .width('100%')
    .height('100%');
  }
}
