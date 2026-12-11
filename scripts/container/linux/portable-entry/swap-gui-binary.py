#!/usr/bin/env python3
"""用新编译的 GUI 二进制替换 test 包里的 bili-desktop.bin，并重算 SHA256SUMS。

用法（仓库根目录）：
    python scripts/container/linux/portable-entry/swap-gui-binary.py <new-bili-desktop-path>

保持包内其他成员（含入口脚本、硬链接 linkname、权限位）完全不变，只改 GUI 二进制
的内容与 size。这样逐字替换且保留 tar header 属性，避免 Windows 上重打包丢权限。
"""
import hashlib
import io
import os
import sys
import tarfile

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
RELEASES = os.path.join(ROOT_DIR, 'releases')
TEST_TAR = os.path.join(RELEASES, 'bili-dl_0.1.0_test_linux_x64_portable.tar.gz')
TMP_TAR = TEST_TAR + '.new'
SUMS = os.path.join(RELEASES, 'SHA256SUMS')
MEMBER = 'bili-dl/bili-desktop.bin'


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def main():
    if len(sys.argv) != 2:
        print('usage: swap-gui-binary.py <new-bili-desktop-path>', file=sys.stderr)
        sys.exit(2)
    new_bin = open(sys.argv[1], 'rb').read()
    print(f'new binary size={len(new_bin)} sha256={hashlib.sha256(new_bin).hexdigest()}')

    replaced = False
    with tarfile.open(TEST_TAR, 'r:gz') as src, tarfile.open(TMP_TAR, 'w:gz') as dst:
        for m in src.getmembers():
            if m.name == MEMBER:
                out = m
                out.size = len(new_bin)
                dst.addfile(out, io.BytesIO(new_bin))
                replaced = True
                print(f'replaced {MEMBER}: mode={oct(m.mode)}')
            elif m.isfile():
                dst.addfile(m, io.BytesIO(src.extractfile(m).read()))
            else:
                dst.addfile(m, None)
    if not replaced:
        print(f'ERROR: {MEMBER} not found in test tar', file=sys.stderr)
        os.remove(TMP_TAR)
        sys.exit(1)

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
    print(f'test tar sha256={digest}')


if __name__ == '__main__':
    main()
