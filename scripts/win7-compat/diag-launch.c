/* Win7 GUI diagnostic launcher: start target exe, wait, capture stdout/stderr to file.
 * ASCII-only output for GBK console compatibility on Windows 7.
 * Build: MSVC /MT static, output diag-launch.exe, place in test package root.
 *
 * Usage: diag-launch.exe <exe path> [args...]
 * Writes child stdout+stderr to diag-child-output.txt in the current directory.
 * Essential for windows_subsystem=windows GUI apps: panic messages go to stderr
 * which has no console, so redirecting to a file is the only way to see them.
 */
#define _WIN32_WINNT 0x0600
#include <windows.h>
#include <stdio.h>
#include <stdlib.h>

int wmain(int argc, wchar_t **argv) {
    if (argc < 2) {
        printf("Usage: diag-launch.exe <exe path> [args...]\n");
        return 2;
    }

    /* Build command line with quoted args */
    size_t total = 2;
    for (int i = 1; i < argc; i++) {
        total += wcslen(argv[i]) + 3;
    }
    wchar_t *cmd = (wchar_t *)calloc(total + 1, sizeof(wchar_t));
    if (!cmd) return 3;
    cmd[0] = L'\0';
    for (int i = 1; i < argc; i++) {
        if (i > 1) wcscat_s(cmd, total + 1, L" ");
        wcscat_s(cmd, total + 1, L"\"");
        wcscat_s(cmd, total + 1, argv[i]);
        wcscat_s(cmd, total + 1, L"\"");
    }

    /* Output file for child stdout/stderr */
    HANDLE hOut = CreateFileW(
        L"diag-child-output.txt",
        GENERIC_WRITE,
        FILE_SHARE_READ,
        NULL,
        CREATE_ALWAYS,
        FILE_ATTRIBUTE_NORMAL,
        NULL
    );
    if (hOut == INVALID_HANDLE_VALUE) {
        printf("[diag] CreateFileW(diag-child-output.txt) FAILED, GetLastError=%lu\n",
               (unsigned long)GetLastError());
        free(cmd);
        return 5;
    }

    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    ZeroMemory(&pi, sizeof(pi));
    si.cb = sizeof(si);
    si.dwFlags |= STARTF_USESTDHANDLES;
    si.hStdOutput = hOut;
    si.hStdError = hOut;
    si.hStdInput = GetStdHandle(STD_INPUT_HANDLE);

    DWORD t0 = GetTickCount();
    wprintf(L"[diag] Starting: %s\n", cmd);
    printf("[diag] Child stdout/stderr -> diag-child-output.txt\n");
    fflush(stdout);
    /* bInheritHandles=TRUE so the child inherits hOut */
    BOOL ok = CreateProcessW(
        NULL, cmd, NULL, NULL, TRUE, 0, NULL, NULL, &si, &pi
    );
    if (!ok) {
        printf("[diag] CreateProcessW FAILED, GetLastError=%lu\n", (unsigned long)GetLastError());
        CloseHandle(hOut);
        free(cmd);
        return 4;
    }
    printf("[diag] Child PID=%lu, waiting for exit...\n", (unsigned long)pi.dwProcessId);
    fflush(stdout);
    WaitForSingleObject(pi.hProcess, INFINITE);
    DWORD code = 0;
    GetExitCodeProcess(pi.hProcess, &code);
    DWORD elapsed = GetTickCount() - t0;
    printf("[diag] Exit code = 0x%08lX (%lu), elapsed = %lu ms\n",
           (unsigned long)code, (unsigned long)code, (unsigned long)elapsed);

    if (code == 0xC0000005) printf("[diag] Hint: ACCESS_VIOLATION (crash)\n");
    else if (code == 0xC000000D) printf("[diag] Hint: INVALID_PARAMETER (DLL init failure)\n");
    else if (code == 0xC0000135) printf("[diag] Hint: DLL_NOT_FOUND\n");
    else if (code == 0xC000007B) printf("[diag] Hint: INVALID_IMAGE_FORMAT (32/64-bit DLL mix)\n");
    else if (code == 0xC0000409) printf("[diag] Hint: STACK_BUFFER_OVERRUN / __fastfail\n");
    else if (code == 101) printf("[diag] Hint: Rust panic (see diag-child-output.txt)\n");
    else if (code == 0) printf("[diag] Hint: clean exit (window may have closed immediately)\n");
    fflush(stdout);

    CloseHandle(pi.hThread);
    CloseHandle(pi.hProcess);
    CloseHandle(hOut);
    free(cmd);
    return 0;
}
