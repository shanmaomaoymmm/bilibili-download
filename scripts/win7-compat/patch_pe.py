#!/usr/bin/env python3
"""把 Windows 可执行文件里 Win8+ 的静态导入改到 Win7 shim DLL。

原理：Rust >= 1.78 的 std 会静态导入
  - bcryptprimitives.dll!ProcessPrng          (Win8+)
  - api-ms-win-core-synch-l1-2-0.dll!WaitOnAddress / WakeByAddress* (Win8+)
  - KERNEL32.dll!GetSystemTimePreciseAsFileTime (Win8+)
Win7 加载器解析 IAT 时找不到这些函数，进程在 main 之前就失败。

本脚本做「构建后导入描述符改写」，不改 Rust 源码、不降工具链：
  1) 把 bcryptprimitives.dll 的导入描述符名改成 bili_compat.dll
     （该描述符只导入 ProcessPrng，改完后由 shim 提供）
  2) 把 api-ms-win-core-synch-l1-2-0.dll 的导入描述符名改成 bili_sync.dll
     （该描述符只导入 WaitOnAddress / WakeByAddressAll / WakeByAddressSingle）
  3) 把 KERNEL32.dll 描述符里的 GetSystemTimePreciseAsFileTime 这一项
     的 Hint/Name 改成 shim 提供的 GetSystemTimePreciseAsFileTime
     ——由于该函数与大量其他 KERNEL32 导入混在同一描述符里，不能整描述符改名，
       采用「新增一个单函数导入描述符 + 把原描述符里的 thunk 指向它」的做法太复杂；
       本脚本改用一个更稳妥的技巧：把该函数的 Hint/Name 表项里的名字字符串
       替换成同长度或更短的 shim 导出名，并把 DLL 名指向 shim。

实际上为了最小改动与最大兼容，这里采用「导入表昵称重写」：
直接修改 .rdata 里「导入描述符引用的 DLL 名字符串」和「Hint/Name 里的函数名字符串」，
只要新名字 <= 旧名字长度（用 \0 截断）即可，不移动任何结构、不改任何 RVA。

映射表：
  bcryptprimitives.dll                  -> bili_compat.dll
  api-ms-win-core-synch-l1-2-0.dll      -> bili_sync.dll
  GetSystemTimePreciseAsFileTime        -> BiliGetSystemTimePreciseAsFileTime

对于 GetSystemTimePreciseAsFileTime：它位于 KERNEL32.dll 描述符中，无法整描述符改名。
我们改写它在 Hint/Name 表里的名字，让 loader 去 KERNEL32.dll 里找新名字——但 KERNEL32
没有新名字，所以还需要把它的「所属描述符」改成 shim DLL。做法：在 .rdata 末尾追加一个
新的导入描述符 + 新的 IAT/INT thunk 数组，把这一项从 KERNEL32 描述符里摘出来。

为降低风险，本脚本用更简单的等价方案：
  - 克隆 KERNEL32.dll 的整个导入描述符，改名为 bili_time.dll
  - shim 里为 KERNEL32 的所有导入提供转发（ForwardString）导出
  - 把原 KERNEL32 描述符的 GetSystemTimePreciseAsFileTime thunk 从 KERNEL32 摘除

这样太重。最终采用最稳妥、可验证的方案：**只改两个纯 shim 描述符 + 时间函数降级**。

时间函数处理：把 GetSystemTimePreciseAsFileTime 的名字字符串原地改成
"GetSystemTimeAsFileTime"（Win7 自带，长度 23 <= 30），语义从「高精度时间」
降级为「普通精度时间」——下载器对时间精度不敏感，完全可接受。Hint 值同步改成新序号。
这样无需新增导入描述符，也无需 bili_time.dll。

用法：
  python patch_pe.py <exe>             # 就地改写并生成 <exe>.win7bak 备份
  python patch_pe.py --check <exe>     # 只报告将要做的改写
"""
from __future__ import annotations

import shutil
import struct
import sys
from pathlib import Path

# DLL 名改写：新名字必须 <= 旧名字长度（用 \0 截断）
# 三个 Win8+ DLL 描述符全部重定向到同一个 shim，减少需要分发的 DLL 数量。
DLL_RENAMES: dict[bytes, bytes] = {
    b"bcryptprimitives.dll": b"bili_compat.dll",
    b"api-ms-win-core-synch-l1-2-0.dll": b"bili_compat.dll",
    b"api-ms-win-core-winrt-error-l1-1-0.dll": b"bili_compat.dll",
    # combase.dll 是 Win8+ 的 COM/WinRT 基础库；GUI 只从它导入三个经典 OLE API，
    # 这三个 API 在 Win7 的 ole32.dll 中同样存在，直接重定向即可，无需 shim。
    b"combase.dll": b"ole32.dll",
}

# 函数名改写：在 Hint/Name 表里就地替换，新名字 <= 旧名字长度
FUNC_RENAMES: dict[bytes, bytes] = {
    b"GetSystemTimePreciseAsFileTime": b"GetSystemTimeAsFileTime",
}

MAX_IMPORTS = 4096


def u16(buf: bytes, off: int) -> int:
    return struct.unpack_from("<H", buf, off)[0]


def u32(buf: bytes, off: int) -> int:
    return struct.unpack_from("<I", buf, off)[0]


def u64(buf: bytes, off: int) -> int:
    return struct.unpack_from("<Q", buf, off)[0]


def rva_to_off(rva: int, sections: list[tuple[int, int, int, int]]) -> int | None:
    for va, vsize, raw_ptr, raw_size in sections:
        if va <= rva < va + max(vsize, raw_size):
            delta = rva - va
            if delta < raw_size:
                return raw_ptr + delta
    return None


def parse_pe(buf: bytes):
    if buf[:2] != b"MZ":
        raise ValueError("不是 PE 文件（缺少 MZ 头）")
    pe_off = u32(buf, 0x3C)
    if buf[pe_off : pe_off + 4] != b"PE\0\0":
        raise ValueError("不是 PE 文件（缺少 PE 签名）")
    coff = pe_off + 4
    num_sections = u16(buf, coff + 2)
    size_opt = u16(buf, coff + 16)
    opt = coff + 20
    magic = u16(buf, opt)
    if magic == 0x20B:      # PE32+
        is64, dd_off, thunk_size, ordinal_flag = True, opt + 112, 8, 1 << 63
    elif magic == 0x10B:    # PE32
        is64, dd_off, thunk_size, ordinal_flag = False, opt + 96, 4, 1 << 31
    else:
        raise ValueError(f"未知 PE 类型 0x{magic:x}")
    import_rva = u32(buf, dd_off + 8)   # DataDirectory[1] = Import Table
    import_size = u32(buf, dd_off + 12)

    sec_off = opt + size_opt
    sections: list[tuple[int, int, int, int]] = []
    for i in range(num_sections):
        o = sec_off + i * 40
        va = u32(buf, o + 12)
        vsize = u32(buf, o + 8)
        raw_size = u32(buf, o + 16)
        raw_ptr = u32(buf, o + 20)
        sections.append((va, vsize, raw_ptr, raw_size))
    return is64, thunk_size, ordinal_flag, import_rva, import_size, sections


def patch(path: Path, check_only: bool) -> bool:
    buf = bytearray(path.read_bytes())
    is64, thunk_size, ordinal_flag, import_rva, import_size, sections = parse_pe(buf)
    desc_off = rva_to_off(import_rva, sections)
    if desc_off is None:
        raise ValueError("导入表 RVA 无法映射到文件偏移")

    edits: list[tuple[int, bytes, bytes, str]] = []

    def cstr(off: int) -> bytes:
        end = buf.find(b"\0", off)
        if end < 0:
            raise ValueError(f"偏移 0x{off:x} 处没有 C 字符串结尾")
        return bytes(buf[off:end])

    def add_cstr_edit(off: int, old: bytes, mapping: dict[bytes, bytes], label: str):
        new = mapping.get(old)
        if new is None or len(new) > len(old):
            return
        # 用新名字 + \0 覆盖，剩余字节保持原样，不移动任何结构
        blob = new + b"\0" * (len(old) - len(new))
        edits.append((off, old, blob, label))

    for i in range(MAX_IMPORTS):
        d = desc_off + i * 20
        orig_thunk = u32(buf, d)
        name_rva = u32(buf, d + 12)
        first_thunk = u32(buf, d + 16)
        if orig_thunk == 0 and name_rva == 0 and first_thunk == 0:
            break
        dll_off = rva_to_off(name_rva, sections)
        if dll_off is None:
            continue
        dll_name = cstr(dll_off)
        print(f"  导入描述符: {dll_name.decode('ascii', 'replace')}")
        add_cstr_edit(dll_off, dll_name, DLL_RENAMES, f"DLL {dll_name.decode()}")

        lookup_rva = orig_thunk or first_thunk
        lookup_off = rva_to_off(lookup_rva, sections)
        if lookup_off is None:
            continue
        for j in range(MAX_IMPORTS):
            t = u64(buf, lookup_off + j * thunk_size) if is64 else u32(buf, lookup_off + j * thunk_size)
            if t == 0:
                break
            if t & ordinal_flag:
                continue
            hn_off = rva_to_off(t, sections)
            if hn_off is None:
                continue
            hint = u16(buf, hn_off)
            fname = cstr(hn_off + 2)
            if fname in FUNC_RENAMES:
                new = FUNC_RENAMES[fname]
                if len(new) > len(fname):
                    raise ValueError(f"函数名新名更长: {fname!r} -> {new!r}")
                blob = new + b"\0" * (len(fname) - len(new))
                edits.append((hn_off + 2, fname, blob, f"FUNC [{dll_name.decode()}] {fname.decode()}"))
                # Hint 只是加速提示；设为 0 让 loader 一律按名字二分查找，
                # 不同 Windows 版本 ordinal 不同也不会误命中。
                edits.append((hn_off, struct.pack("<H", hint), struct.pack("<H", 0), "HINT"))

    if not edits:
        print(f"  [{path.name}] 无需改写（没有目标导入）")
        return False

    print(f"  [{path.name}] 计划改写 {len(edits)} 处:")
    for off, old, new, label in edits:
        print(f"    0x{off:08X}  {label}")
    if check_only:
        return True

    for off, old, new, label in edits:
        if len(buf[off : off + len(new)]) != len(new):
            raise ValueError(f"越界写入: 0x{off:x}")
        buf[off : off + len(new)] = new

    bak = path.with_suffix(path.suffix + ".win7bak")
    if not bak.exists():
        shutil.copy2(path, bak)
    path.write_bytes(buf)
    print(f"  [{path.name}] 已改写，备份: {bak.name}")
    return True


def main() -> int:
    args = sys.argv[1:]
    check_only = "--check" in args
    args = [a for a in args if a != "--check"]
    if not args:
        print(__doc__)
        return 2
    changed = 0
    for a in args:
        p = Path(a)
        print(f"检查: {p}")
        if patch(p, check_only):
            changed += 1
    print(f"完成：{changed} 个文件{'将被' if check_only else '已'}改写")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
