@echo off
title Win7 GUI Diagnostic
cd /d "%~dp0"

echo ============================================
echo  Win7 GUI Diagnostic
echo ============================================
echo.

echo [1/4] System info
ver
echo.

echo [2/4] UCRT check - KB2999226
if exist C:\Windows\System32\ucrtbase.dll (
  echo   [OK] ucrtbase.dll found
) else (
  echo   [MISSING] ucrtbase.dll - KB2999226 required
)
if exist C:\Windows\System32\api-ms-win-crt-runtime-l1-1-0.dll (
  echo   [OK] api-ms-win-crt-runtime-l1-1-0.dll found
) else (
  echo   [MISSING] api-ms-win-crt-runtime-l1-1-0.dll - KB2999226 required
)
echo.

echo [3/4] Launch GUI with exit code capture
echo   If the app window appears and stays open, GUI works.
echo.
diag-launch.exe bili-desktop.exe
echo   [diag] diag-launch returned.
echo.

echo   === Child stdout/stderr captured ===
if exist diag-child-output.txt (
  type diag-child-output.txt
) else (
  echo   [no output file]
)
echo   ====================================
echo.

echo [4/4] Recent application error events
powershell -NoProfile -Command "Get-WinEvent -FilterHashtable @{LogName='Application'; Level=2} -MaxEvents 5 -ErrorAction SilentlyContinue | Format-List TimeCreated,ProviderName,Message"
echo.
echo ============================================
echo  Done. Please screenshot this whole window.
echo ============================================
pause
