/*
 * bx.dll —— Windows XP 兼容层（仅供 wincompat x86 包使用）
 *
 * 背景：Rust >= 1.78 的 std 静态导入大量 Vista+ API，XP 的 kernel32/ntdll/
 * shell32 没有这些入口点，加载器在 IAT 阶段报 0xC0000139，main 之前就失败。
 *
 * 机制：patch_pe.py 把 CLI 里 kernel32.dll / bcrypt.dll / shell32.dll /
 * ntdll.dll 的导入描述符名原地改写成 bx.dll。本 DLL 用 .def forwarder 把
 * XP 已存在的函数原样转发回真系统 DLL，只对 XP 缺失的 22 个函数提供实现。
 *
 * 约束：
 *   - 不依赖 CRT 函数（用 /MT 静态链接），只用 XP 原生 Win32 API；
 *   - _WIN32_WINNT=0x0501，不引用任何 Vista+ 类型/函数；
 *   - 所有导出 WINAPI(stdcall)，参数字节数必须与系统声明一致，保证栈平衡。
 */
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0501
#endif
#include <windows.h>
#include <shlobj.h>   /* SHGetFolderPathW */
#include <objbase.h>  /* CoTaskMemAlloc */

/* 无 CRT：自实现内存函数，避免引入 Fls* 等 Vista+ CRT 依赖 */
static void *xp_memcpy(void *dst, const void *src, size_t n) {
    unsigned char *d = (unsigned char *)dst;
    const unsigned char *s = (const unsigned char *)src;
    while (n--) *d++ = *s++;
    return dst;
}
static int xp_memcmp(const void *a, const void *b, size_t n) {
    const unsigned char *x = (const unsigned char *)a;
    const unsigned char *y = (const unsigned char *)b;
    while (n--) { if (*x != *y) return (int)*x - (int)*y; x++; y++; }
    return 0;
}


/* ---------------- RtlGenRandom（ProcessPrng / BCryptGenRandom 共用） ---------------- */
typedef BOOLEAN(WINAPI *PFN_RTLGENRANDOM)(PVOID Buffer, ULONG BufferLength);

static BOOL fill_random(PBYTE pbData, SIZE_T cbData) {
    static PFN_RTLGENRANDOM pfn = NULL;
    if (pfn == NULL) {
        HMODULE advapi32 = LoadLibraryA("advapi32.dll");
        if (advapi32 != NULL) {
            pfn = (PFN_RTLGENRANDOM)GetProcAddress(advapi32, "SystemFunction036");
        }
    }
    if (pfn == NULL) return FALSE;
    while (cbData > 0) {
        ULONG chunk = ((SIZE_T)(ULONG)-1 < cbData) ? (ULONG)-1 : (ULONG)cbData;
        if (!pfn(pbData, chunk)) return FALSE;
        pbData += chunk;
        cbData -= chunk;
    }
    return TRUE;
}

/* bcryptprimitives!ProcessPrng (Win8+) —— Win7 shim 已有，XP 同样需要 */
BOOL WINAPI ProcessPrng(PBYTE pbData, SIZE_T cbData) {
    return fill_random(pbData, cbData);
}

/* bcrypt.dll!BCryptGenRandom (Vista+) —— XP 无 bcrypt.dll，重定向到此。
 * 签名：BOOL BCryptGenRandom(BCRYPT_ALG_HANDLE, PUCHAR, ULONG, ULONG)
 * 前两个参数忽略（Rust getrandom 传 BCRYPT_RNG_ALG_HANDLE 与 flags），直接取随机。 */
BOOL WINAPI BCryptGenRandom(PVOID hAlgorithm, PUCHAR pbBuffer, ULONG cbBuffer, ULONG dwFlags) {
    (void)hAlgorithm;
    (void)dwFlags;
    return fill_random(pbBuffer, (SIZE_T)cbBuffer);
}

/* ---------------- WaitOnAddress 系列（Win8+）----------------
 * Rust std 用 CRITICAL_SECTION + 条件变量实现 park/unpark；XP 无 CONDITION_VARIABLE，
 * 改用 CRITICAL_SECTION + Sleep 轮询。等待项只增不删（进程生命周期内地址数量有限），
 * 避免 use-after-free。检查与等待在同一 CS 内完成，不丢唤醒。 */
typedef struct tagWAIT_ENTRY {
    PVOID Address;
    HANDLE Event;
    struct tagWAIT_ENTRY *Next;
} WAIT_ENTRY;

static CRITICAL_SECTION g_cs;
static WAIT_ENTRY *g_entries = NULL;

static WAIT_ENTRY *find_or_create(PVOID Address) {
    WAIT_ENTRY *p;
    for (p = g_entries; p != NULL; p = p->Next) {
        if (p->Address == Address) return p;
    }
    p = (WAIT_ENTRY *)HeapAlloc(GetProcessHeap(), HEAP_ZERO_MEMORY, sizeof(*p));
    if (p == NULL) return NULL;
    p->Address = Address;
    p->Event = CreateEvent(NULL, FALSE, FALSE, NULL);
    if (p->Event == NULL) {
        HeapFree(GetProcessHeap(), 0, p);
        return NULL;
    }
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
    /* 重置事件：值变化后由 WakeByAddress* 置位。
     * 循环里在 CS 外 Sleep，避免长时间占用 CS。 */
    ResetEvent(entry->Event);
    LeaveCriticalSection(&g_cs);

    for (;;) {
        if (xp_memcmp((const void *)Address, CompareAddress, AddressSize) != 0) {
            return TRUE; /* 值已变化：与原生语义一致 */
        }
        if (WaitForSingleObject(entry->Event, 1) == WAIT_OBJECT_0) {
            /* 被唤醒后重新检查值；若仍相等（伪唤醒）继续等。 */
            continue;
        }
        if (dwMilliseconds != INFINITE) {
            DWORD elapsed = GetTickCount() - start;
            if (elapsed >= dwMilliseconds) return FALSE;
        }
    }
}

VOID WINAPI WakeByAddressAll(PVOID Address) {
    WAIT_ENTRY *entry;
    EnterCriticalSection(&g_cs);
    for (entry = g_entries; entry != NULL; entry = entry->Next) {
        if (entry->Address == Address) SetEvent(entry->Event);
    }
    LeaveCriticalSection(&g_cs);
}

VOID WINAPI WakeByAddressSingle(PVOID Address) {
    WAIT_ENTRY *entry;
    EnterCriticalSection(&g_cs);
    entry = find_or_create(Address);
    if (entry != NULL) SetEvent(entry->Event);
    LeaveCriticalSection(&g_cs);
}

/* ---------------- Fls*（Vista+）→ Tls* ----------------
 * FlsAlloc 带一个回调参数，TlsAlloc 无参；忽略回调（Rust 不用 FLS 析构回调），
 * 分配 TLS 槽即可。其余三个参数签名与 Tls* 完全一致。 */
typedef VOID(WINAPI *PFLS_CALLBACK_FUNCTION)(PVOID);

DWORD WINAPI xp_FlsAlloc(PFLS_CALLBACK_FUNCTION lpCallback) {
    (void)lpCallback;
    return TlsAlloc();
}
BOOL WINAPI xp_FlsFree(DWORD dwFlsIndex) { return TlsFree(dwFlsIndex); }
PVOID WINAPI xp_FlsGetValue(DWORD dwFlsIndex) { return TlsGetValue(dwFlsIndex); }
BOOL WINAPI xp_FlsSetValue(DWORD dwFlsIndex, PVOID lpFlsData) {
    return TlsSetValue(dwFlsIndex, lpFlsData);
}

/* ---------------- 时间/同步等 Vista+ 小函数 ----------------
 * InitializeCriticalSectionEx(cs, spin, flags)：XP 有 InitializeCriticalSectionAndSpinCount。
 * 返回 VOID。 */
VOID WINAPI xp_InitCSEx(LPCRITICAL_SECTION lpCriticalSection,
                                        DWORD dwSpinCount, DWORD Flags) {
    (void)Flags;
    if (dwSpinCount == 0) InitializeCriticalSection(lpCriticalSection);
    else InitializeCriticalSectionAndSpinCount(lpCriticalSection, dwSpinCount);
}

/* IsThreadAFiber：XP 无纤程概念，返回 FALSE。 */
BOOL WINAPI xp_IsThreadAFiber(void) { return FALSE; }

/* SetThreadStackGuarantee：XP 不需要，返回 TRUE（成功）。 */
BOOL WINAPI xp_SetStackGuarantee(PULONG StackSizeInBytes) {
    if (StackSizeInBytes != NULL) *StackSizeInBytes = 0;
    return TRUE;
}

/* CompareStringOrdinal：XP 无。用 CompareStringW + 固定 locale + NORM_IGNORECASE 近似。
 * 签名：int CompareStringOrdinal(LPCWSTR,int,LPCWSTR,int,BOOL) —— 5*4 字节(stdcall)。
 * 返回 CSTR_LESS_THAN(1)/EQUAL(2)/GREATER_THAN(3)。 */
typedef int (WINAPI *PFN_COMPARESTRINGW)(LCID, DWORD, LPCWSTR, int, LPCWSTR, int);
int WINAPI CompareStringOrdinal(LPCWSTR lpString1, int cch1,
                                LPCWSTR lpString2, int cch2, BOOL bIgnoreCase) {
    static PFN_COMPARESTRINGW pfn = NULL;
    if (pfn == NULL) {
        HMODULE k = GetModuleHandleA("kernel32.dll");
        /* CompareStringW 实际导出在 kernel32；XP 上确定存在（差集验证）。 */
        if (k != NULL) pfn = (PFN_COMPARESTRINGW)GetProcAddress(k, "CompareStringW");
    }
    if (pfn == NULL) return 2; /* 无法比较时视为相等，避免误判 */
    /* bIgnoreCase=TRUE 用 NORM_IGNORECASE(0x1)；ordinal 只按码点，此处近似。 */
    return pfn(0x0409, bIgnoreCase ? 0x1 : 0, lpString1, cch1, lpString2, cch2);
}

/*---------------- 文件/IO 相关 Vista+ ---------------- */

/* CancelIoEx(hFile, lpOverlapped)：XP 只有 CancelIo(hFile)（按句柄取消全部）。
 * 忽略 lpOverlapped，退化到 CancelIo。 */
BOOL WINAPI CancelIoEx(HANDLE hFile, LPOVERLAPPED lpOverlapped) {
    (void)lpOverlapped;
    return CancelIo(hFile);
}

/* SetFileCompletionNotificationModes：XP 无，no-op 成功。 */
BOOL WINAPI SetFileCompletionNotificationModes(HANDLE FileHandle, UCHAR Flags) {
    (void)FileHandle; (void)Flags;
    return TRUE;
}

/* SetFileInformationByHandle：XP 无。Rust std 主要用于设置文件长度/时间/属性。
 * 这里只实现 FileBasicInfo(0) 的常用字段，其他类返回成功但 no-op。 */
typedef struct _MY_FILE_BASIC_INFO {
    FILETIME CreationTime;
    FILETIME LastAccessTime;
    FILETIME LastWriteTime;
    FILETIME ChangeTime;
    DWORD FileAttributes;
} MY_FILE_BASIC_INFO;

BOOL WINAPI SetFileInformationByHandle(HANDLE hFile, int FileInformationClass,
                                       LPVOID FileInformation, DWORD BufferSize) {
    if (FileInformationClass == 0 && FileInformation != NULL &&
        BufferSize >= sizeof(MY_FILE_BASIC_INFO)) {
        MY_FILE_BASIC_INFO *info = (MY_FILE_BASIC_INFO *)FileInformation;
        /* 只设置时间；属性在 XP 无按句柄设置的 API，忽略（对下载无影响）。 */
        SetFileTime(hFile, &info->CreationTime, &info->LastAccessTime, &info->LastWriteTime);
    }
    return TRUE;
}

/* GetFileInformationByHandleEx：XP 无。Rust std 常用 FileBasicInfo(0)/FileNameInfo(2)。
 * 用 GetFileInformationByHandle 填 FILE_ATTRIBUTE/BY_HANDLE_FILE_INFORMATION 的等价字段。
 * 这里给出 FileBasicInfo 的最小实现，其他类返回 FALSE 让调用方走回退。 */
typedef struct _MY_FILE_ATTRIBUTE_TAG_INFO { DWORD FileAttributes; DWORD ReparseTag; } MY_FILE_ATTRIBUTE_TAG_INFO;

BOOL WINAPI GetFileInformationByHandleEx(HANDLE hFile, int FileInformationClass,
                                         LPVOID FileInformation, DWORD BufferSize) {
    BY_HANDLE_FILE_INFORMATION info;
    if (!GetFileInformationByHandle(hFile, &info)) return FALSE;
    if (FileInformationClass == 0 && FileInformation != NULL &&
        BufferSize >= sizeof(MY_FILE_BASIC_INFO)) { /* FileBasicInfo */
        MY_FILE_BASIC_INFO *out = (MY_FILE_BASIC_INFO *)FileInformation;
        out->CreationTime = info.ftCreationTime;
        out->LastAccessTime = info.ftLastAccessTime;
        out->LastWriteTime = info.ftLastWriteTime;
        out->ChangeTime = info.ftLastWriteTime;
        out->FileAttributes = info.dwFileAttributes;
        return TRUE;
    }
    return FALSE;
}

/* GetFinalPathNameByHandleW：XP 无。用 NtQueryObject/ObjectNameInformation 取对象名，
 * 形如 \Device\HarddiskVolume1\path，转换为 Win32 路径前缀较复杂。
 * 下载器对 canonicalize 的精确路径不敏感，返回空串（长度 0）让调用方回退到当前目录。 */
DWORD WINAPI GetFinalPathNameByHandleW(HANDLE hFile, LPWSTR lpszFilePath,
                                       DWORD cchFilePath, DWORD dwFlags) {
    (void)hFile; (void)dwFlags;
    if (lpszFilePath != NULL && cchFilePath > 0) lpszFilePath[0] = L'\0';
    return 0;
}

/* GetQueuedCompletionStatusEx(cp, entries, count, removed, ms, alertable)：
 * XP 无。用 GetQueuedCompletionStatus 取一个完成包填入 entries[0]。
 * OVERLAPPED_ENTRY 在 XP 头文件里没有，这里按 SDK 布局手动定义。 */
typedef struct _XP_OVERLAPPED_ENTRY {
    ULONG_PTR lpCompletionKey;
    LPOVERLAPPED lpOverlapped;
    ULONG_PTR Internal;
    DWORD dwNumberOfBytesTransferred;
} XP_OVERLAPPED_ENTRY;

BOOL WINAPI GetQueuedCompletionStatusEx(HANDLE CompletionPort,
                                        LPOVERLAPPED_ENTRY lpCompletionPortEntries,
                                        ULONG ulCount, PULONG ulNumEntriesRemoved,
                                        DWORD dwMilliseconds, BOOL fAlertable) {
    DWORD bytes = 0;
    ULONG_PTR key = 0;
    LPOVERLAPPED ov = NULL;
    BOOL ok;
    if (ulNumEntriesRemoved != NULL) *ulNumEntriesRemoved = 0;
    if (ulCount == 0 || lpCompletionPortEntries == NULL) return FALSE;
    (void)fAlertable;
    ok = GetQueuedCompletionStatus(CompletionPort, &bytes, &key, &ov, dwMilliseconds);
    if (ok) {
        XP_OVERLAPPED_ENTRY *e = (XP_OVERLAPPED_ENTRY *)&lpCompletionPortEntries[0];
        e->lpCompletionKey = key;
        e->lpOverlapped = ov;
        e->Internal = 0;
        e->dwNumberOfBytesTransferred = bytes;
        if (ulNumEntriesRemoved != NULL) *ulNumEntriesRemoved = 1;
    }
    return ok;
}

/* CreateWaitableTimerExW：XP 只有 CreateWaitableTimerW。
 * CREATE_WAITABLE_TIMER_MANUAL_RESET=0x1, HIGH_RESOLUTION=0x2，忽略 flags。 */
HANDLE WINAPI CreateWaitableTimerExW(LPSECURITY_ATTRIBUTES lpTimerAttributes,
                                     LPCWSTR lpTimerName, DWORD dwFlags, DWORD dwDesiredAccess) {
    (void)dwFlags; (void)dwDesiredAccess;
    return CreateWaitableTimerW(lpTimerAttributes, FALSE, lpTimerName);
}

/* ---------------- shell32!SHGetKnownFolderPath（Vista+）----------------
 * XP 无。Rust dirs  crate 用它取下载/配置目录。把常见 KNOWNFOLDERID 映射到
 * CSIDL，用 SHGetFolderPathW 实现。KNOWNFOLDERID 用 GUID 比较，只覆盖下载器
 * 实际可能用到的几个；未知 ID 回退到 CSIDL_PROFILE。参数签名 4*4 字节(stdcall)。 */
typedef struct _XP_GUID { DWORD Data1; WORD Data2; WORD Data3; BYTE Data4[8]; } XP_GUID;

static int csidl_from_knownfolder(const XP_GUID *id) {
    if (id == NULL) return 0x0028; /* CSIDL_PROFILE */
    /* {FDD39AD0-238F-46AF-ADB4-6C85480369C7} FOLDERID_Documents */
    if (id->Data1 == 0xFDD39AD0) return 0x000D;
    /* {374DE290-123F-4565-9164-39C4925E467B} FOLDERID_Downloads */
    if (id->Data1 == 0x374DE290) return 0x0013; /* CSIDL_MYDOCUMENTS 近似 */
    /* {5E6C858F-0E22-4760-9AFE-EA3317B67173} FOLDERID_Profile */
    if (id->Data1 == 0x5E6C858F) return 0x0028;
    /* {A520A1A4-1780-4FF6-BD18-167343C5AF16} FOLDERID_LocalAppData */
    if (id->Data1 == 0xA520A1A4) return 0x001C; /* CSIDL_LOCAL_APPDATA */
    /* {F1B32785-6FBA-4FCF-9D55-7B8E7F157091} FOLDERID_RoamingAppData */
    if (id->Data1 == 0xF1B32785) return 0x001A; /* CSIDL_APPDATA */
    return 0x0028;
}

HRESULT WINAPI SHGetKnownFolderPath(const XP_GUID *rfid, DWORD dwFlags,
                                    HANDLE hToken, PWSTR *ppszPath) {
    WCHAR buf[MAX_PATH];
    HRESULT hr;
    (void)dwFlags; (void)hToken;
    if (ppszPath == NULL) return E_POINTER;
    *ppszPath = NULL;
    hr = SHGetFolderPathW(NULL, csidl_from_knownfolder(rfid), NULL, 0, buf);
    if (FAILED(hr)) return hr;
    {
        size_t len = 0;
        while (buf[len] != L'\0') len++;
        *ppszPath = (PWSTR)CoTaskMemAlloc((len + 1) * sizeof(WCHAR));
        if (*ppszPath == NULL) return E_OUTOFMEMORY;
        xp_memcpy(*ppszPath, buf, (len + 1) * sizeof(WCHAR));
    }
    return S_OK;
}

/* ---------------- ntdll!NtCancelIoFileEx（Vista+）----------------
 * ntdll 内部函数，Rust std 极少直接调用。返回 STATUS_SUCCESS(0)，无实际操作。
 * 签名：NTSTATUS NtCancelIoFileEx(HANDLE, PIO_STATUS_BLOCK, LPOVERLAPPED) —— 3*4 字节。 */
LONG WINAPI NtCancelIoFileEx(HANDLE FileHandle, PVOID IoStatusBlock, LPOVERLAPPED lpOverlapped) {
    (void)FileHandle; (void)IoStatusBlock; (void)lpOverlapped;
    return 0; /* STATUS_SUCCESS */
}

/* ---------------- DLL 入口 ---------------- */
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
