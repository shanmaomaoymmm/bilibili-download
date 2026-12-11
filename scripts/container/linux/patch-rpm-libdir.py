#!/usr/bin/env python3
"""原位改写 RPM 内的资源目录名，保持包名/版本/ARCH等元数据不变。

Tauri 用 productName 同时推导 deb/rpm 包名与 /usr/lib 下的资源目录名。
rpmbuild 在 x86_64 构建容器里无法生成 i386/aarch64 等架构包，因此不走解包重打包，
而是直接改写 RPM 主头的字符串数组与 cpio 文件名，再同步重算主头/payload 摘要。

用法：python3 patch-rpm-libdir.py <package.rpm>
"""
import gzip
import hashlib
import os
import struct
import sys

OLD = b'Bilibili Downloader'
NEW = b'bilidler'

TAG_REGION = 63
TAG_SHA1HEADER = 269
TAG_SHA256HEADER = 273
TAG_PAYLOADDIGEST = 5092
TYPE_SIZES = {0: 0, 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: None, 7: 1, 8: None, 9: None}


def parse_header(buf, pos):
    if buf[pos:pos + 3] != b'\x8e\xad\xe8':
        raise ValueError(f'RPM 头 magic 无效: {pos}')
    nindex, hsize = struct.unpack('>II', buf[pos + 8:pos + 16])
    index_start = pos + 16
    store_start = index_start + nindex * 16
    end = store_start + hsize
    entries = []
    for i in range(nindex):
        tag, typ, off, count = struct.unpack('>IIII', buf[index_start + i * 16: index_start + (i + 1) * 16])
        entries.append([tag, typ, off, count])
    return {'pos': pos, 'end': end, 'store_start': store_start, 'entries': entries}


def read_value(store, typ, off, count):
    if typ in (6, 8, 9):
        pos = off
        result = []
        for _ in range(max(count, 1)):
            end = store.index(b'\0', pos)
            result.append(bytes(store[pos:end]))
            pos = end + 1
        return result if typ != 6 else result[0]
    size = TYPE_SIZES[typ] * count
    return bytes(store[off:off + size])


def encode_value(typ, value):
    if typ == 6:
        return value + b'\0'
    if typ in (8, 9):
        return b''.join(v + b'\0' for v in value)
    return value


def rebuild_header(buf, hdr, replacements):
    """按原顺序重建主头 store，并修正 HEADERIMMUTABLE 区域偏移。"""
    store = bytearray(buf[hdr['store_start']:hdr['end']])
    entries = hdr['entries']
    values = [read_value(store, typ, off, count) for _tag, typ, off, count in entries]
    for idx, (tag, typ, _off, _count) in enumerate(entries):
        if tag in replacements and typ in (6, 8, 9):
            # 指定标签直接替换成新值；其余字符串数组统一改目录名。
            replacement = replacements[tag]
            if typ == 6:
                values[idx] = replacement if isinstance(replacement, bytes) else values[idx].replace(OLD, NEW)
            else:
                values[idx] = [replacement] if isinstance(replacement, bytes) else [v.replace(OLD, NEW) for v in values[idx]]
        elif typ in (6, 8, 9):
            if typ == 6:
                values[idx] = values[idx].replace(OLD, NEW)
            else:
                values[idx] = [v.replace(OLD, NEW) for v in values[idx]]

    new_store = bytearray()
    new_entries = []
    region_index = next((i for i, e in enumerate(entries) if e[0] == TAG_REGION), None)
    for idx, (tag, typ, _off, count) in enumerate(entries):
        if idx == region_index:
            # 区域标签的值固定放在 store 末尾，索引项里的 offset 指向该值。
            new_entries.append([tag, typ, 0, count])
            continue
        align = {3: 2, 4: 4, 5: 8}.get(typ, 1)
        while len(new_store) % align:
            new_store.append(0)
        new_entries.append([tag, typ, len(new_store), count])
        new_store.extend(encode_value(typ, values[idx]))

    if region_index is not None:
        # 值里的负偏移表示区域索引项占用的字节数（rpm 约定）。
        region_size = (len(new_entries) - region_index) * 16
        region_off = (-region_size) & 0xffffffff
        tag, typ, _off, count = new_entries[region_index]
        new_entries[region_index] = [tag, typ, len(new_store), count]
        new_store.extend(struct.pack('>IIII', tag, typ, region_off, count))

    out = bytearray()
    out.extend(buf[hdr['pos']:hdr['pos'] + 8])
    out.extend(struct.pack('>II', len(new_entries), len(new_store)))
    for tag, typ, off, count in new_entries:
        out.extend(struct.pack('>IIII', tag, typ, off, count))
    out.extend(new_store)
    return bytes(out)


def patch_cpio_names(data):
    """重建 cpio newc 条目，改文件名并同步 namesize，内容原样复制。"""
    out = bytearray()
    pos = 0
    patched = 0
    while pos + 110 <= len(data):
        if data[pos:pos + 6] not in (b'070701', b'070702'):
            break
        header = bytearray(data[pos:pos + 110])
        fields = [int(header[6 + i * 8:14 + i * 8], 16) for i in range(13)]
        filesize, namesize = fields[6], fields[11]
        name_start = pos + 110
        name_end = name_start + namesize
        name = bytes(data[name_start:name_end]).replace(OLD, NEW)
        if name != data[name_start:name_end]:
            patched += 1
            header[94:102] = f'{len(name):08X}'.encode('ascii')
        data_start = name_end + ((4 - ((110 + namesize) % 4)) % 4)
        content = data[data_start:data_start + filesize]

        out.extend(header)
        out.extend(name)
        out.extend(b'\0' * ((4 - ((110 + len(name)) % 4)) % 4))
        out.extend(content)
        out.extend(b'\0' * ((4 - (filesize % 4)) % 4))

        pos = data_start + filesize + ((4 - (filesize % 4)) % 4)
        if name.rstrip(b'\0') == b'TRAILER!!!':
            break
    if pos < len(data):
        # cpio 尾部可能有归档器额外填充，原样保留。
        out.extend(data[pos:])
    return bytes(out), patched


def main():
    path = os.path.abspath(sys.argv[1])
    with open(path, 'rb') as f:
        buf = bytearray(f.read())

    sig = parse_header(buf, 96)
    main_hdr = parse_header(buf, sig['end'])

    # 先处理 payload：解压 -> 改 cpio 文件名 -> 重压缩 -> 计算新摘要。
    payload_start = main_hdr['end']
    raw_payload = bytes(buf[payload_start:])
    gzipped = raw_payload[:2] == b'\x1f\x8b'
    payload = gzip.decompress(raw_payload) if gzipped else raw_payload
    new_payload, name_hits = patch_cpio_names(payload)
    new_raw_payload = gzip.compress(new_payload, compresslevel=6, mtime=0) if gzipped else new_payload
    payload_digest = hashlib.sha256(new_raw_payload).hexdigest().encode('ascii')

    if name_hits == 0 and OLD not in bytes(buf[main_hdr['store_start']:main_hdr['end']]):
        print('[patch-rpm] 未发现旧目录，跳过')
        return

    replacements = {TAG_PAYLOADDIGEST: payload_digest}
    new_header = rebuild_header(buf, main_hdr, replacements)
    buf[main_hdr['pos']:main_hdr['end']] = new_header
    payload_start = main_hdr['pos'] + len(new_header)
    buf[payload_start:] = new_raw_payload

    # 主头重建后重算签名头中的主头摘要（摘要字符串长度固定，原位覆盖即可）。
    sig = parse_header(buf, 96)
    header_bytes = bytes(buf[main_hdr['pos']:payload_start])
    for tag, digest in (
        (TAG_SHA1HEADER, hashlib.sha1(header_bytes).hexdigest().encode('ascii')),
        (TAG_SHA256HEADER, hashlib.sha256(header_bytes).hexdigest().encode('ascii')),
    ):
        entries = sig['entries']
        entry = next((e for e in entries if e[0] == tag), None)
        if entry is None:
            raise ValueError(f'签名头缺少摘要标签 {tag}')
        start = sig['store_start'] + entry[2]
        end = buf.index(b'\0', start)
        if end - start != len(digest):
            raise ValueError(f'摘要标签 {tag} 长度异常')
        buf[start:end] = digest

    with open(path, 'wb') as f:
        f.write(buf)
    print(f'[patch-rpm] cpio {name_hits} 处文件名已改为 bilidler，摘要已重算')


if __name__ == '__main__':
    main()
