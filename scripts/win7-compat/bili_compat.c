/*
 * bili_compat.dll —— Win7 运行期兼容层（仅供 Win7 测试包使用）
 *
 * 背景：Rust >= 1.78 的 std 在 Windows 目标上会静态导入若干 Win8+ API，
 * Win7 加载器在解析 IAT 阶段就失败，业务代码根本没有机会执行。本 DLL 配合
 * patch_pe.py 的导入表改写，把这些函数重定向到 Win7 上可用的等价实现。
 *
 * 导出：
 *   ProcessPrng                 Rust std 随机数源（原 bcryptprimitives.dll）
 *   WaitOnAddress               Rust std 线程 park（原 api-ms-win-core-synch-l1-2-0.dll）
 *   WakeByAddressAll/Single     同上
 *   RoOriginateErrorW           WinRT 错误 API 的 no-op stub（Tauri/wry 会导入）
 *
 * 注意：时间函数 GetSystemTimePreciseAsFileTime 由 patch_pe.py 直接改名到
 * GetSystemTimeAsFileTime（Win7 自带，签名相同），不经过本 DLL。
 *
 * 本文件不依赖 CRT 函数（只用 Win32 API），以 /MT 静态链接即可在纯净 Win7 上运行。
 */
#define WIN32_LEAN_AND_MEAN
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0600
#endif
#include <windows.h>
#include <string.h>

/* ---------- ProcessPrng ---------- */
typedef BOOLEAN(WINAPI *PFN_RTLGENRANDOM)(PVOID Buffer, ULONG BufferLength);

BOOL WINAPI ProcessPrng(PBYTE pbData, SIZE_T cbData) {
    static PFN_RTLGENRANDOM pfn = NULL;
    if (pfn == NULL) {
        HMODULE advapi32 = LoadLibraryW(L"advapi32.dll");
        if (advapi32 != NULL) {
            pfn = (PFN_RTLGENRANDOM)GetProcAddress(advapi32, "SystemFunction036");
        }
    }
    if (pfn == NULL) return FALSE;

    /* RtlGenRandom 的长度参数是 ULONG；分块处理 SIZE_T。 */
    while (cbData > 0) {
        ULONG chunk = (SIZE_T)(ULONG)-1 < cbData ? (ULONG)-1 : (ULONG)cbData;
        if (!pfn(pbData, chunk)) return FALSE;
        pbData += chunk;
        cbData -= chunk;
    }
    return TRUE;
}

/* ---------- WaitOnAddress 系列 ----------
 * Win7 没有 WaitOnAddress，用 CRITICAL_SECTION + CONDITION_VARIABLE 模拟。
 * 每个被等待的地址对应一个 CONDITION_VARIABLE；等待项只增不删（进程生命周期内
 * park 地址数量有限），避免 use-after-free。检查与 Sleep 在同一 CS 内完成，
 * 不会被 Waker 丢失唤醒。
 */
typedef struct tagWAIT_ENTRY {
    PVOID Address;
    CONDITION_VARIABLE Cv;
    struct tagWAIT_ENTRY *Next;
} WAIT_ENTRY;

static CRITICAL_SECTION g_cs;
static WAIT_ENTRY *g_entries = NULL;

static WAIT_ENTRY *find_entry(PVOID Address) {
    WAIT_ENTRY *p;
    for (p = g_entries; p != NULL; p = p->Next) {
        if (p->Address == Address) return p;
    }
    return NULL;
}

static WAIT_ENTRY *find_or_create(PVOID Address) {
    WAIT_ENTRY *p = find_entry(Address);
    if (p != NULL) return p;
    p = (WAIT_ENTRY *)HeapAlloc(GetProcessHeap(), HEAP_ZERO_MEMORY, sizeof(*p));
    if (p == NULL) return NULL;
    p->Address = Address;
    InitializeConditionVariable(&p->Cv);
    p->Next = g_entries;
    g_entries = p;
    return p;
}

BOOL WINAPI WaitOnAddress(volatile VOID *Address, PVOID CompareAddress,
                          SIZE_T AddressSize, DWORD dwMilliseconds) {
    DWORD start = GetTickCount();
    WAIT_ENTRY *entry;

    EnterCriticalSection(&g_cs);
    entry = find_or_create((PVOID)Address);
    if (entry == NULL) {
        LeaveCriticalSection(&g_cs);
        return FALSE;
    }

    for (;;) {
        DWORD remain;
        if (memcmp((const void *)Address, CompareAddress, AddressSize) != 0) {
            break; /* 值已变化：与原生 WaitOnAddress 语义一致，返回成功 */
        }
        if (dwMilliseconds == INFINITE) {
            remain = INFINITE;
        } else {
            DWORD elapsed = GetTickCount() - start;
            remain = (elapsed >= dwMilliseconds) ? 0 : (dwMilliseconds - elapsed);
        }
        if (!SleepConditionVariableCS(&entry->Cv, &g_cs, remain)) {
            LeaveCriticalSection(&g_cs);
            return FALSE; /* 超时 */
        }
    }
    LeaveCriticalSection(&g_cs);
    return TRUE;
}

VOID WINAPI WakeByAddressAll(PVOID Address) {
    WAIT_ENTRY *entry;
    EnterCriticalSection(&g_cs);
    entry = find_entry(Address);
    if (entry != NULL) WakeAllConditionVariable(&entry->Cv);
    LeaveCriticalSection(&g_cs);
}

VOID WINAPI WakeByAddressSingle(PVOID Address) {
    WAIT_ENTRY *entry;
    EnterCriticalSection(&g_cs);
    entry = find_entry(Address);
    if (entry != NULL) WakeConditionVariable(&entry->Cv);
    LeaveCriticalSection(&g_cs);
}

/* ---------- RoOriginateErrorW no-op ----------
 * 仅用于让 Tauri/wry 的 IAT 在 Win7 上解析成功；下载器不依赖 WinRT 错误对象。
 */
BOOL WINAPI RoOriginateErrorW(HRESULT error, UINT cchError, PCWSTR wzError) {
    (void)error;
    (void)cchError;
    (void)wzError;
    return FALSE;
}

/* ---------- DLL 入口 ---------- */
BOOL WINAPI DllMain(HINSTANCE hinst, DWORD reason, LPVOID reserved) {
    (void)reserved;
    if (reason == DLL_PROCESS_ATTACH) {
        DisableThreadLibraryCalls(hinst);
        InitializeCriticalSection(&g_cs);
    } else if (reason == DLL_PROCESS_DETACH) {
        DeleteCriticalSection(&g_cs);
    }
    return TRUE;
}
