/**
 * 官方 Fluent UI System Icons 映射（@fluentui/svg-icons）。
 *
 * 包内实际文件命名为 `<name>_<size>_<style>.svg`，这里按需静态导入，
 * 统一使用 20px regular；实心语义（app/play/stop）用 filled。
 * 手写拟物图标已弃用，组件只负责按名字取 SVG 并按 size 缩放。
 */
import appSvg from '@fluentui/svg-icons/icons/arrow_download_20_filled.svg?raw';
import downloadSvg from '@fluentui/svg-icons/icons/arrow_download_20_regular.svg?raw';
import queueSvg from '@fluentui/svg-icons/icons/list_20_regular.svg?raw';
import settingsSvg from '@fluentui/svg-icons/icons/settings_20_regular.svg?raw';
import filmSvg from '@fluentui/svg-icons/icons/filmstrip_20_regular.svg?raw';
import imageSvg from '@fluentui/svg-icons/icons/image_20_regular.svg?raw';
import peopleSvg from '@fluentui/svg-icons/icons/people_20_regular.svg?raw';
import collectionSvg from '@fluentui/svg-icons/icons/stack_20_regular.svg?raw';
import seriesSvg from '@fluentui/svg-icons/icons/video_clip_multiple_20_regular.svg?raw';
import micaSvg from '@fluentui/svg-icons/icons/qr_code_20_regular.svg?raw';
import linkSvg from '@fluentui/svg-icons/icons/link_20_regular.svg?raw';
import searchSvg from '@fluentui/svg-icons/icons/search_20_regular.svg?raw';
import playSvg from '@fluentui/svg-icons/icons/play_20_filled.svg?raw';
import stopSvg from '@fluentui/svg-icons/icons/stop_20_filled.svg?raw';
import checkSvg from '@fluentui/svg-icons/icons/checkmark_20_regular.svg?raw';
import chevronSvg from '@fluentui/svg-icons/icons/chevron_right_20_regular.svg?raw';
import backSvg from '@fluentui/svg-icons/icons/arrow_left_20_regular.svg?raw';
import closeSvg from '@fluentui/svg-icons/icons/dismiss_20_regular.svg?raw';
import minimizeSvg from '@fluentui/svg-icons/icons/subtract_20_regular.svg?raw';
import maximizeSvg from '@fluentui/svg-icons/icons/maximize_20_regular.svg?raw';
import folderSvg from '@fluentui/svg-icons/icons/folder_20_regular.svg?raw';
import refreshSvg from '@fluentui/svg-icons/icons/arrow_clockwise_20_regular.svg?raw';
import infoSvg from '@fluentui/svg-icons/icons/info_20_regular.svg?raw';
import dragSvg from '@fluentui/svg-icons/icons/drag_20_regular.svg?raw';
import pauseSvg from '@fluentui/svg-icons/icons/pause_20_regular.svg?raw';
import deleteSvg from '@fluentui/svg-icons/icons/delete_20_regular.svg?raw';
import redoSvg from '@fluentui/svg-icons/icons/arrow_redo_20_regular.svg?raw';
import signOutSvg from '@fluentui/svg-icons/icons/sign_out_20_regular.svg?raw';

/** 项目内图标名 → 官方 SVG 字符串。 */
export const FLUENT_ICONS: Record<string, string> = {
  app: appSvg,
  download: downloadSvg,
  queue: queueSvg,
  settings: settingsSvg,
  film: filmSvg,
  image: imageSvg,
  people: peopleSvg,
  collection: collectionSvg,
  series: seriesSvg,
  mica: micaSvg,
  link: linkSvg,
  search: searchSvg,
  play: playSvg,
  stop: stopSvg,
  check: checkSvg,
  chevron: chevronSvg,
  back: backSvg,
  close: closeSvg,
  minimize: minimizeSvg,
  maximize: maximizeSvg,
  folder: folderSvg,
  refresh: refreshSvg,
  info: infoSvg,
  drag: dragSvg,
  pause: pauseSvg,
  delete: deleteSvg,
  redo: redoSvg,
  signout: signOutSvg,
};

/** 取官方图标 SVG；未知名回退到 info，避免出现空白图标。 */
export function fluentIconSvg(name: string): string {
  return FLUENT_ICONS[name] ?? FLUENT_ICONS.info;
}
