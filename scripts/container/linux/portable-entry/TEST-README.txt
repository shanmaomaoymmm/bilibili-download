==========================================================
测试包 (TEST BUILD) - Linux x64 便携版
版本: 0.1.0    用途: 银河麒麟 V10 SP1 启动验证
==========================================================

【入口】只有两个，直接点、直接执行都不会报错：
  ./bili-desktop           图形界面
  ./bili-dl --help         命令行

真正的 ELF 已改名为 bili-desktop.bin / bili-dl.bin，
这两个入口脚本会自动使用包内动态加载器启动，
老系统（glibc < 2.34，如银河麒麟 V10 的 2.31）也能正常用。
请不要直接运行 .bin 文件。

【桌面快捷方式】
  ./install-desktop-shortcut.sh
    生成 ~/.local/share/applications/bili-dl.desktop，
    若存在 ~/Desktop 还会放一个桌面图标，指向 ./bili-desktop。
  ./uninstall-desktop-shortcut.sh
    移除上面创建的快捷方式。

【老系统说明】
  银河麒麟 V10 SP1（glibc 2.31）直接运行裸 ELF 会报
  GLIBC_2.35 not found。入口脚本会自动使用包内
  lib/ld-linux-x86-64.so.2 + --library-path ./lib，
  并在首次运行时把 WebKit 辅助进程包装为走包内加载器。

【验证命令】
  cd bili-dl_0.1.0_linux_x64
  ./bili-dl --version         预期: bili-dl 0.1.0
  ./bili-desktop              预期: 标题 Bilibili Downloader 的窗口

【无 3D 加速环境】
  VMware 未开启 3D 时会看到 libEGL / MESA-LOADER / VMware 警告，
  属正常降级，不影响窗口显示与功能。
==========================================================
