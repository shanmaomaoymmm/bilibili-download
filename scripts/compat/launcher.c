/*
 * bili-desktop.exe -- Windows compat launcher (XP / Vista / Win7).
 *
 * Flow:
 *   1. Start bili-dl.exe --serve-local --port 0 --port-file <temp> hidden.
 *   2. Poll the port file for the OS-assigned loopback port.
 *   3. Start Supermium\chrome.exe --app=http://127.0.0.1:<port>/
 *   4. When the browser exits, terminate the CLI and remove the port file.
 *
 * No CRT: static MSVC CRT imports APIs missing on XP (Fls family and
 * InitializeCriticalSectionEx). This file only uses Win32 APIs and is built with
 * /NODEFAULTLIB /ENTRY:compat_main /GS-. Keep this file ASCII-only.
 */
#include <windows.h>

/** Chromium 窗口自带约 8px 外阴影，嵌入时移到可视区外，避免黑边。 */
#define CHROME_BORDER 8
/** 浏览器自绘标题栏的隐藏偏移。
 *  必须 <= CHROME_BORDER+CAP_PAD(=10)，否则会把 Chromium 自绘标题栏重新露出来。
 *  真正的可见留白由 compat-bridge.js 注入的正文 padding-top 提供，
 *  这样标题栏下方是原生窗口背景 + 页面内边距，而不是浏览器自绘标题栏。 */
#define TOP_GAP 8
#define CAP_PAD 2

/* Supermium 的 --app 窗口由 Chromium 自绘标题栏；用标准 Win32 窗口作外壳，
   把浏览器窗口作为子窗口上移隐藏其标题栏，让系统 WM 真正绘制标题栏与按钮。 */
static HWND g_child = NULL;
static HWND g_frame = NULL;
static DWORD g_browser_pid = 0;
static char g_frame_class[] = "BiliCompatFrame";
static char g_frame_title[] = "Bilibili Downloader";

/* Unicode escapes keep this source ASCII-only. */
static const wchar_t *g_compat_notice =
    L"\u5F53\u524D\u8FD0\u884C\u7684\u662F\u517C\u5BB9\u7248\uFF08\u9762\u5411 Windows XP / Vista / 7\uFF09\u3002\n"
    L"\u68C0\u6D4B\u5230\u4F60\u4F7F\u7528\u7684\u662F Windows 10 \u6216\u66F4\u9AD8\u7248\u672C\uFF0C\u5EFA\u8BAE\u6539\u7528\u901A\u7528\u7248\u4EE5\u83B7\u5F97\u5B8C\u6574\u4F53\u9A8C\u3002";
static const wchar_t *g_compat_notice_title =
    L"Bilibili Downloader \u517C\u5BB9\u7248\u63D0\u793A";

static void xp_zero(void *p, size_t n) {
    volatile unsigned char *b = (volatile unsigned char *)p;
    while (n--) *b++ = 0;
}

static size_t xp_len(const char *s) {
    size_t n = 0;
    while (s[n] != '\0') n++;
    return n;
}

static void xp_copy(char *dst, const char *src) {
    size_t i = 0;
    while (src[i] != '\0') { dst[i] = src[i]; i++; }
    dst[i] = '\0';
}

static void xp_cat(char *dst, const char *src) {
    size_t n = xp_len(dst);
    xp_copy(dst + n, src);
}

static void xp_ch(char *dst, size_t i, char c) {
    dst[i] = c;
    dst[i + 1] = '\0';
}

static void xp_append_uint(char *dst, unsigned long v) {
    char tmp[16];
    size_t n = 0;
    size_t i;
    if (v == 0) { xp_cat(dst, "0"); return; }
    while (v > 0 && n < sizeof(tmp)) { tmp[n++] = (char)('0' + (v % 10)); v /= 10; }
    i = n;
    while (i > 0) xp_ch(dst, xp_len(dst), tmp[--i]);
}

static void make_path(char *dst, const char *dir, const char *name) {
    size_t n;
    xp_copy(dst, dir);
    n = xp_len(dst);
    if (n > 0 && dst[n - 1] != '\\') xp_ch(dst, n, '\\');
    xp_cat(dst, name);
}

static void quote_path(char *dst, const char *path) {
    xp_cat(dst, "\"");
    xp_cat(dst, path);
    xp_cat(dst, "\"");
}

static void fail(const char *msg) {
    MessageBoxA(NULL, msg, "Bilibili Downloader", MB_ICONERROR | MB_OK);
    ExitProcess(1);
}

static void get_app_dir(char *out, size_t cap) {
    DWORD n = GetModuleFileNameA(NULL, out, (DWORD)cap);
    DWORD i;
    if (n == 0 || n >= cap) fail("Cannot locate bili-desktop.exe path.");
    for (i = n; i > 0; i--) {
        if (out[i - 1] == '\\') { out[i - 1] = '\0'; return; }
    }
    fail("Cannot determine application directory.");
}

static unsigned long read_port(const char *path) {
    HANDLE h = CreateFileA(path, GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE,
                           NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    char buf[32];
    DWORD read = 0;
    unsigned long value = 0;
    DWORD i;
    if (h == INVALID_HANDLE_VALUE) return 0;
    xp_zero(buf, sizeof(buf));
    if (!ReadFile(h, buf, (DWORD)sizeof(buf) - 1, &read, NULL)) read = 0;
    CloseHandle(h);
    for (i = 0; i < read; i++) {
        char c = buf[i];
        if (c >= '0' && c <= '9') value = value * 10 + (unsigned long)(c - '0');
        else if (value > 0) break;
    }
    return value;
}

static int process_alive(HANDLE h) {
    DWORD code = 0;
    if (!GetExitCodeProcess(h, &code)) return 1;
    return code == STILL_ACTIVE;
}

static int xp_equal(const char *a, const char *b) {
    while (*a && *b) {
        if (*a != *b) return 0;
        a++;
        b++;
    }
    return *a == *b;
}

static int caption_height(void) {
    int h = GetSystemMetrics(SM_CYCAPTION) + 2 * GetSystemMetrics(SM_CYFRAME);
    return h > 20 ? h : 20;
}

/** XP 上给本机 URL 加标记，前端桥据此只在大字使用黑体。 */
static int is_xp(void) {
    static OSVERSIONINFOA vi;
    xp_zero(&vi, sizeof(vi));
    vi.dwOSVersionInfoSize = sizeof(vi);
    if (!GetVersionExA(&vi)) return 0;
    return vi.dwMajorVersion == 5 && vi.dwMinorVersion >= 1;
}

/** RtlGetVersion ignores compatibility manifests, so Win10+ is detected reliably
 *  even though this launcher is patched to PE 5.1 for XP. */
static int is_win10_or_newer(void) {
    typedef struct {
        ULONG dwOSVersionInfoSize;
        ULONG dwMajorVersion;
        ULONG dwMinorVersion;
        ULONG dwBuildNumber;
        ULONG dwPlatformId;
        WCHAR szCSDVersion[128];
    } RTL_OSVERSIONINFOW_LOCAL;
    typedef LONG (WINAPI *RTL_GET_VERSION_PTR)(RTL_OSVERSIONINFOW_LOCAL *);
    static RTL_OSVERSIONINFOW_LOCAL vi;
    HMODULE ntdll;
    RTL_GET_VERSION_PTR rtl_get_version;
    ntdll = GetModuleHandleA("ntdll.dll");
    if (!ntdll) return 0;
    rtl_get_version = (RTL_GET_VERSION_PTR)GetProcAddress(ntdll, "RtlGetVersion");
    if (!rtl_get_version) return 0;
    xp_zero(&vi, sizeof(vi));
    vi.dwOSVersionInfoSize = sizeof(vi);
    if (rtl_get_version(&vi) != 0) return 0;
    return vi.dwMajorVersion >= 10 || (vi.dwMajorVersion == 6 && vi.dwMinorVersion >= 4);
}

static BOOL CALLBACK find_browser_window(HWND hwnd, LPARAM lparam) {
    static char cls[128];
    DWORD pid = 0;
    (void)lparam;
    if (!IsWindowVisible(hwnd)) return TRUE;
    GetWindowThreadProcessId(hwnd, &pid);
    if (pid != g_browser_pid) return TRUE;
    cls[0] = 0;
    GetClassNameA(hwnd, cls, (int)sizeof(cls));
    if (!xp_equal(cls, "Chrome_WidgetWin_1")) return TRUE;
    g_child = hwnd;
    return FALSE;
}

static void position_child(int w, int h) {
    int cap = caption_height();
    if (!g_child || !IsWindow(g_child)) return;
    SetWindowPos(g_child, NULL, -CHROME_BORDER,
                 -(cap + CHROME_BORDER + CAP_PAD) + TOP_GAP,
                 w + 2 * CHROME_BORDER,
                 h + cap + 2 * CHROME_BORDER + CAP_PAD - TOP_GAP,
                 SWP_NOZORDER | SWP_NOACTIVATE);
}

static void set_frame_icon(HWND frame) {
    static char path[MAX_PATH] = { 0 };
    DWORD n = GetModuleFileNameA(NULL, path, (DWORD)sizeof(path));
    HICON icon;
    DWORD i;
    if (n == 0 || n >= sizeof(path)) return;
    for (i = n; i > 0; i--) {
        if (path[i - 1] == '\\') { path[i - 1] = '\0'; break; }
    }
    xp_cat(path, "\\app.ico");
    icon = (HICON)LoadImageA(NULL, path, IMAGE_ICON, 0, 0, LR_LOADFROMFILE);
    if (!icon) return;
    SendMessageA(frame, WM_SETICON, ICON_SMALL, (LPARAM)icon);
    SendMessageA(frame, WM_SETICON, ICON_BIG, (LPARAM)icon);
}

static LRESULT CALLBACK frame_proc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
    case WM_SIZE:
        position_child(LOWORD(lp), HIWORD(lp));
        return 0;
    case WM_CLOSE:
        if (g_child && IsWindow(g_child)) PostMessageA(g_child, WM_CLOSE, 0, 0);
        DestroyWindow(hwnd);
        return 0;
    case WM_DESTROY:
        PostQuitMessage(0);
        return 0;
    default:
        return DefWindowProcA(hwnd, msg, wp, lp);
    }
}

static void create_native_frame(void) {
    static WNDCLASSA wc;
    static RECT rc;
    static RECT cr;
    DWORD waited = 0;
    long style;

    g_child = NULL;
    while (waited < 15000) {
        EnumWindows(find_browser_window, 0);
        if (g_child) break;
        Sleep(100);
        waited += 100;
    }
    if (!g_child) fail("Supermium app window was not found.");

    xp_zero(&wc, sizeof(wc));
    wc.lpfnWndProc = frame_proc;
    wc.hInstance = GetModuleHandleA(NULL);
    wc.lpszClassName = g_frame_class;
    wc.hbrBackground = (HBRUSH)(COLOR_WINDOW + 1);
    if (!RegisterClassA(&wc)) fail("Cannot register native window class.");

    GetWindowRect(g_child, &rc);
    g_frame = CreateWindowExA(WS_EX_APPWINDOW, g_frame_class, g_frame_title,
                              WS_OVERLAPPEDWINDOW,
                              rc.left, rc.top, rc.right - rc.left, rc.bottom - rc.top,
                              NULL, NULL, wc.hInstance, NULL);
    if (!g_frame) fail("Cannot create native application window.");
    set_frame_icon(g_frame);

    style = GetWindowLongA(g_child, GWL_STYLE);
    style &= ~(WS_POPUP | WS_CAPTION | WS_THICKFRAME | WS_BORDER | WS_DLGFRAME |
               WS_SYSMENU | WS_MINIMIZEBOX | WS_MAXIMIZEBOX);
    style |= WS_CHILD | WS_VISIBLE | WS_CLIPSIBLINGS | WS_CLIPCHILDREN;
    SetWindowLongA(g_child, GWL_STYLE, style);
    style = GetWindowLongA(g_child, GWL_EXSTYLE);
    style &= ~(WS_EX_CLIENTEDGE | WS_EX_WINDOWEDGE | WS_EX_DLGMODALFRAME);
    SetWindowLongA(g_child, GWL_EXSTYLE, style);
    SetParent(g_child, g_frame);

    GetClientRect(g_frame, &cr);
    position_child(cr.right, cr.bottom);
    ShowWindow(g_frame, SW_SHOW);
    UpdateWindow(g_frame);
    SetForegroundWindow(g_frame);
}

/* Large buffers are static: /NODEFAULTLIB builds have no __chkstk helper. */
static char appdir[MAX_PATH];
static char cli[MAX_PATH];
static char browser[MAX_PATH];
static char userdata[MAX_PATH];
static char tempdir[MAX_PATH];
static char portfile[MAX_PATH];
static char cmd[4096];
static char url[80];

void compat_main(void) {
    DWORD temp_len;
    STARTUPINFOA si;
    PROCESS_INFORMATION cli_pi;
    PROCESS_INFORMATION browser_pi;
    static MSG msg;
    unsigned long port = 0;
    DWORD waited = 0;

    if (is_win10_or_newer()) {
        MessageBoxW(NULL, g_compat_notice, g_compat_notice_title,
                    MB_ICONINFORMATION | MB_OK);
    }

    get_app_dir(appdir, sizeof(appdir));
    make_path(cli, appdir, "bili-dl.exe");
    make_path(browser, appdir, "Supermium\\chrome.exe");
    make_path(userdata, appdir, "user-data");

    if (GetFileAttributesA(cli) == INVALID_FILE_ATTRIBUTES) {
        fail("bili-dl.exe not found. Please keep all files in the same folder.");
    }
    if (GetFileAttributesA(browser) == INVALID_FILE_ATTRIBUTES) {
        fail("Supermium\\chrome.exe not found. Please restore the Supermium folder.");
    }

    temp_len = GetTempPathA((DWORD)sizeof(tempdir), tempdir);
    if (temp_len == 0 || temp_len >= sizeof(tempdir)) fail("Cannot obtain temp directory.");
    xp_zero(portfile, sizeof(portfile));
    xp_copy(portfile, tempdir);
    {
        size_t n = xp_len(portfile);
        if (n > 0 && portfile[n - 1] != '\\') xp_ch(portfile, n, '\\');
    }
    xp_cat(portfile, "bili-compat-");
    xp_append_uint(portfile, (unsigned long)GetCurrentProcessId());
    xp_cat(portfile, ".port");
    DeleteFileA(portfile);

    xp_zero(&si, sizeof(si));
    si.cb = sizeof(si);
    si.dwFlags = STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;

    xp_zero(&cli_pi, sizeof(cli_pi));
    xp_zero(cmd, sizeof(cmd));
    quote_path(cmd, cli);
    xp_cat(cmd, " --serve-local --port 0 --port-file ");
    quote_path(cmd, portfile);
    if (!CreateProcessA(cli, cmd, NULL, NULL, FALSE, CREATE_NO_WINDOW,
                        NULL, appdir, &si, &cli_pi)) {
        fail("Failed to start bili-dl.exe local service.");
    }

    while (waited < 30000) {
        port = read_port(portfile);
        if (port > 0 && port <= 65535) break;
        if (!process_alive(cli_pi.hProcess)) {
            TerminateProcess(cli_pi.hProcess, 1);
            CloseHandle(cli_pi.hThread);
            CloseHandle(cli_pi.hProcess);
            fail("bili-dl.exe exited before the local service was ready.");
        }
        Sleep(100);
        waited += 100;
    }
    if (port == 0 || port > 65535) {
        TerminateProcess(cli_pi.hProcess, 1);
        CloseHandle(cli_pi.hThread);
        CloseHandle(cli_pi.hProcess);
        fail("Timed out waiting for the local service port.");
    }

    xp_zero(url, sizeof(url));
    xp_cat(url, "http://127.0.0.1:");
    xp_append_uint(url, port);
    xp_cat(url, "/");
    if (is_xp()) xp_cat(url, "?bili-xp=1");

    xp_zero(&browser_pi, sizeof(browser_pi));
    xp_zero(cmd, sizeof(cmd));
    quote_path(cmd, browser);
    xp_cat(cmd, " --app=");
    quote_path(cmd, url);
    xp_cat(cmd, " --user-data-dir=");
    quote_path(cmd, userdata);
    xp_cat(cmd, " --no-first-run --no-default-browser-check --no-sandbox --disable-gpu --window-size=1280,800");

    xp_zero(&si, sizeof(si));
    si.cb = sizeof(si);
    if (!CreateProcessA(browser, cmd, NULL, NULL, FALSE, 0,
                        NULL, appdir, &si, &browser_pi)) {
        TerminateProcess(cli_pi.hProcess, 1);
        CloseHandle(cli_pi.hThread);
        CloseHandle(cli_pi.hProcess);
        fail("Failed to start Supermium browser.");
    }

    g_browser_pid = browser_pi.dwProcessId;
    create_native_frame();

    for (;;) {
        while (PeekMessageA(&msg, NULL, 0, 0, PM_REMOVE)) {
            if (msg.message == WM_QUIT) break;
            TranslateMessage(&msg);
            DispatchMessageA(&msg);
        }
        if (msg.message == WM_QUIT) break;
        if (!process_alive(browser_pi.hProcess) || !IsWindow(g_frame)) break;
        Sleep(10);
    }

    if (g_frame && IsWindow(g_frame)) DestroyWindow(g_frame);
    if (process_alive(browser_pi.hProcess)) {
        TerminateProcess(browser_pi.hProcess, 0);
    }
    TerminateProcess(cli_pi.hProcess, 0);
    CloseHandle(browser_pi.hThread);
    CloseHandle(browser_pi.hProcess);
    CloseHandle(cli_pi.hThread);
    CloseHandle(cli_pi.hProcess);
    DeleteFileA(portfile);
    ExitProcess(0);
}
