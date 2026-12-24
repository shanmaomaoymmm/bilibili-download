/*
 * compat-close.exe -- WiX immediate custom action helper.
 *
 * Closes only processes whose executable lives under the compat install
 * directory. This avoids closing the user's unrelated Chrome/Chromium
 * browsers while still releasing every file held by Supermium, bili-desktop
 * and bili-dl before Windows Installer validates files in use.
 *
 * No CRT: built with /NODEFAULTLIB and a custom entry point.
 */
#include <windows.h>
#include <tlhelp32.h>
#include <psapi.h>

static char g_install_dir[MAX_PATH];
static DWORD g_target_pid = 0;

static void zero_mem(void *p, size_t n) {
    volatile unsigned char *b = (volatile unsigned char *)p;
    while (n--) *b++ = 0;
}


static void copy_arg(char *dst, size_t cap) {
    char *p = GetCommandLineA();
    size_t n = 0;
    if (*p == '"') {
        p++;
        while (*p && *p != '"') p++;
        if (*p) p++;
    } else {
        while (*p && *p != ' ' && *p != '\t') p++;
    }
    while (*p == ' ' || *p == '\t') p++;
    if (*p == '"') {
        p++;
        while (*p && *p != '"' && n + 1 < cap) dst[n++] = *p++;
    } else {
        while (*p && *p != ' ' && *p != '\t' && n + 1 < cap) dst[n++] = *p++;
    }
    dst[n] = '\0';
}

static void ensure_trailing_slash(char *path) {
    size_t n = 0;
    while (path[n]) n++;
    if (n > 0 && path[n - 1] != '\\') {
        path[n] = '\\';
        path[n + 1] = '\0';
    }
}

static int same_target(const char *name) {
    return lstrcmpiA(name, "bili-desktop.exe") == 0
        || lstrcmpiA(name, "bili-dl.exe") == 0
        || lstrcmpiA(name, "chrome.exe") == 0;
}

static int under_install_dir(const char *path) {
    char a[MAX_PATH];
    char b[MAX_PATH];
    size_t i = 0;
    size_t n;
    for (i = 0; i + 1 < MAX_PATH && path[i]; i++) a[i] = path[i];
    a[i] = '\0';
    n = i;
    for (i = 0; i + 1 < MAX_PATH && g_install_dir[i]; i++) b[i] = g_install_dir[i];
    b[i] = '\0';
    CharLowerBuffA(a, (DWORD)n);
    CharLowerBuffA(b, (DWORD)i);
    for (n = 0; b[n]; n++) {
        if (a[n] != b[n]) return 0;
    }
    return 1;
}

static BOOL CALLBACK close_window(HWND hwnd, LPARAM lparam) {
    DWORD pid = 0;
    (void)lparam;
    GetWindowThreadProcessId(hwnd, &pid);
    if (pid == g_target_pid) PostMessageA(hwnd, WM_CLOSE, 0, 0);
    return TRUE;
}

static void close_windows_of(DWORD pid) {
    g_target_pid = pid;
    EnumWindows(close_window, 0);
}

static int process_snapshot(void) {
    HANDLE snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    PROCESSENTRY32 pe;
    int closed = 0;
    if (snap == INVALID_HANDLE_VALUE) return 0;
    zero_mem(&pe, sizeof(pe));
    pe.dwSize = sizeof(pe);
    if (!Process32First(snap, &pe)) {
        CloseHandle(snap);
        return 0;
    }
    do {
        HANDLE proc;
        char path[MAX_PATH];
        zero_mem(path, sizeof(path));
        if (!same_target(pe.szExeFile)) continue;
        proc = OpenProcess(PROCESS_TERMINATE | PROCESS_QUERY_INFORMATION | PROCESS_VM_READ,
                           FALSE, pe.th32ProcessID);
        if (!proc) continue;
        if (GetModuleFileNameExA(proc, NULL, path, MAX_PATH) > 0 && under_install_dir(path)) {
            close_windows_of(pe.th32ProcessID);
            Sleep(1500);
            if (TerminateProcess(proc, 0)) closed = 1;
        }
        CloseHandle(proc);
    } while (Process32Next(snap, &pe));
    CloseHandle(snap);
    return closed;
}

void compat_close_main(void) {
    copy_arg(g_install_dir, sizeof(g_install_dir));
    ensure_trailing_slash(g_install_dir);
    process_snapshot();
    ExitProcess(0);
}
