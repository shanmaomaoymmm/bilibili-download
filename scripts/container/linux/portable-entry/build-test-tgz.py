#!/usr/bin/env python3
"""从正式便携包生成带安全入口的 x64 test 包。

用法（仓库根目录）：
    python scripts/container/linux/portable-entry/build-test-tgz.py

做的事：
- 把正式包里的 bili-desktop / bili-dl ELF 改名为 *.bin
- 去掉旧的 run-portable.sh 入口
- 放入 portable-entry/ 里的新入口脚本、桌面快捷方式脚本、TEST-README 与应用图标
- 覆盖 releases/ 下的 test 包并同步 SHA256SUMS
"""
import copy
import hashlib
import io
import os
import tarfile
import time

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
RELEASES = os.path.join(ROOT_DIR, 'releases')
ENTRY_DIR = os.path.dirname(os.path.abspath(__file__))
VERSION = '0.1.0'
ARCH = 'x64'
# 正式包内的顶层目录带版本号；test 包改成不带版本号的固定名，
# 这样升级时解压到同一位置即可覆盖，已安装的桌面快捷方式路径也不会失效。
SRC_ROOT = f'bili-dl_{VERSION}_linux_{ARCH}'
PKG_ROOT = 'bili-dl'

SRC_TAR = os.path.join(RELEASES, f'bili-dl_{VERSION}_linux_{ARCH}_portable.tar.gz')
TEST_TAR = os.path.join(RELEASES, f'bili-dl_{VERSION}_test_linux_{ARCH}_portable.tar.gz')
TMP_TAR = TEST_TAR + '.new'
SUMS = os.path.join(RELEASES, 'SHA256SUMS')

ENTRY_SCRIPTS = [
    'bili-desktop',
    'bili-dl',
    'portable-launch.sh',
    'install-desktop-shortcut.sh',
    'uninstall-desktop-shortcut.sh',
]
ICON_SRC = os.path.join(ROOT_DIR, 'apps', 'desktop', 'src-tauri', 'icons', '128x128.png')


def read(path):
    with open(path, 'rb') as f:
        return f.read()


def add_file(dst, name, data, mode):
    info = tarfile.TarInfo(name)
    info.size = len(data)
    info.mode = mode
    info.mtime = int(time.time())
    info.uid = info.gid = 0
    info.uname = info.gname = 'root'
    dst.addfile(info, io.BytesIO(data))


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def main():
    scripts = {n: read(os.path.join(ENTRY_DIR, n)) for n in ENTRY_SCRIPTS}
    readme = read(os.path.join(ENTRY_DIR, 'TEST-README.txt'))
    icon = read(ICON_SRC)

    def remap(path):
        if path == SRC_ROOT:
            return PKG_ROOT
        if path.startswith(SRC_ROOT + '/'):
            return PKG_ROOT + path[len(SRC_ROOT):]
        return path

    def rename_member(m, new_name):
        """复制 TarInfo 并改写名字；硬链接还要同步改写 linkname，否则解压失败。"""
        out = copy.copy(m)
        out.name = new_name
        if out.islnk():
            out.linkname = remap(out.linkname)
        return out

    with tarfile.open(SRC_TAR, 'r:gz') as src, tarfile.open(TMP_TAR, 'w:gz') as dst:
        for m in src.getmembers():
            # 把带版本号的顶层目录统一改写为固定名 bili-dl
            name = remap(m.name)

            out = m
            data = None
            if name == f'{PKG_ROOT}/bili-desktop':
                out = rename_member(m, f'{PKG_ROOT}/bili-desktop.bin')
            elif name == f'{PKG_ROOT}/bili-dl':
                out = rename_member(m, f'{PKG_ROOT}/bili-dl.bin')
            elif name == f'{PKG_ROOT}/run-portable.sh':
                # 旧入口不再保留
                continue
            elif name != m.name:
                out = rename_member(m, name)

            if m.isfile():
                data = src.extractfile(m).read()
                if out is not m:
                    out.size = len(data)
                dst.addfile(out, io.BytesIO(data))
            else:
                dst.addfile(out, None)

        for n in ENTRY_SCRIPTS:
            add_file(dst, f'{PKG_ROOT}/{n}', scripts[n], 0o755)
        add_file(dst, f'{PKG_ROOT}/share/icons/hicolor/128x128/apps/bili-desktop.png', icon, 0o644)
        add_file(dst, f'{PKG_ROOT}/TEST-README.txt', readme, 0o644)

    os.replace(TMP_TAR, TEST_TAR)

    digest = sha256(TEST_TAR)
    with open(SUMS, 'r', encoding='utf-8', newline='') as f:
        lines = f.readlines()
    base = os.path.basename(TEST_TAR)
    with open(SUMS, 'w', encoding='utf-8', newline='') as f:
        for line in lines:
            if line.rstrip('\n').endswith(' *' + base):
                f.write(f'{digest} *{base}\n')
            else:
                f.write(line)
    print(f'sha256={digest}')


if __name__ == '__main__':
    main()
