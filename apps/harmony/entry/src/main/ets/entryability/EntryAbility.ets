import { AbilityConstant, ConfigurationConstant, UIAbility, Want } from '@kit.AbilityKit';
import { BusinessError, deviceInfo } from '@kit.BasicServicesKit';
import { hilog } from '@kit.PerformanceAnalysisKit';
import { window } from '@kit.ArkUI';

const DOMAIN = 0x0000;

export default class EntryAbility extends UIAbility {
  onCreate(want: Want, launchParam: AbilityConstant.LaunchParam): void {
    this.context.getApplicationContext().setColorMode(ConfigurationConstant.ColorMode.COLOR_MODE_NOT_SET);
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onCreate');
  }

  onDestroy(): void {
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onDestroy');
  }

  onWindowStageCreate(windowStage: window.WindowStage): void {
    // Main window is created, set main page for this ability
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onWindowStageCreate');

    windowStage.loadContent('pages/Index', (err) => {
      if (err.code) {
        hilog.error(DOMAIN, 'testTag', 'Failed to load the content. Cause: %{public}s', JSON.stringify(err));
        return;
      }
      hilog.info(DOMAIN, 'testTag', 'Succeeded in loading the content.');

      // 鸿蒙电脑（自由窗口）与 Windows 桌面端一致：隐藏系统标题栏与三键，
      // 由前端自绘 46vp 标题栏；窗口操作经 JS 桥调用这里的 windowClass。
      const type: string = deviceInfo.deviceType;
      if (type === '2in1' || type === '2in1_foldable' || type === 'pc_all') {
        windowStage.getMainWindow((winErr: BusinessError, mainWindow: window.Window) => {
          if (winErr.code) {
            hilog.warn(DOMAIN, 'testTag', 'Get main window failed: %{public}s', JSON.stringify(winErr));
            return;
          }
          AppStorage.setOrCreate('harmonyWindow', mainWindow);
          try {
            mainWindow.setWindowDecorVisible(false);
            mainWindow.setWindowDecorHeight(46);
            mainWindow.setWindowTitleButtonVisible(false, false, false);
            hilog.info(DOMAIN, 'testTag', 'Custom title bar enabled for 2in1.');
          } catch (e) {
            hilog.warn(DOMAIN, 'testTag', 'Set window decor failed: %{public}s', JSON.stringify(e));
          }
        });
      }
    });
  }

  onWindowStageDestroy(): void {
    // Main window is destroyed, release UI related resources
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onWindowStageDestroy');
  }

  onForeground(): void {
    // Ability has brought to foreground
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onForeground');
  }

  onBackground(): void {
    // Ability has back to background
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onBackground');
  }
}