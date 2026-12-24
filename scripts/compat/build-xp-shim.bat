@echo off
setlocal enabledelayedexpansion
rem Build Windows XP compatibility shim (bx.dll, x86). Usage: build-xp-shim.bat <outdir>
rem Keep this file ASCII-only: cmd.exe decodes it with the system ANSI codepage.
set "OUTDIR=%~1"
if "%OUTDIR%"=="" set "OUTDIR=."

rem Locate Visual Studio (vswhere first, common directories as fallback)
set "VSPATH="
if not "%INCLUDE%"=="" goto have_env
set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
if exist "%VSWHERE%" (
  for /f "usebackq tokens=*" %%i in (`"%VSWHERE%" -latest -products * -property installationPath`) do set "VSPATH=%%i"
)
if "%VSPATH%"=="" (
  for %%y in (2022 2019) do (
    for %%e in (Community Professional Enterprise BuildTools) do (
      if exist "%ProgramFiles(x86)%\Microsoft Visual Studio\%%y\%%e\VC\Auxiliary\Build\vcvars32.bat" (
        set "VSPATH=%ProgramFiles(x86)%\Microsoft Visual Studio\%%y\%%e"
      )
    )
  )
)
if "%VSPATH%"=="" (
  echo [xp-shim] Visual Studio not found and INCLUDE not prepared; cannot build 1>&2
  exit /b 1
)
set "VCVARS=%VSPATH%\VC\Auxiliary\Build\vcvars32.bat"
if not exist "%VCVARS%" (
  echo [xp-shim] vcvars32 not found: %VCVARS% 1>&2
  exit /b 1
)
call "%VCVARS%" >nul
if errorlevel 1 (
  echo [xp-shim] vcvars32 init failed 1>&2
  exit /b 1
)
:have_env

if not exist "%OUTDIR%" mkdir "%OUTDIR%"
pushd "%~dp0"
echo [xp-shim] Building x86 bx.dll -^> %OUTDIR%
rem No CRT: static MSVC CRT imports Fls*/InitializeCriticalSectionEx, which XP lacks.
rem /ENTRY:DllMain + /NODEFAULTLIB keeps bx.dll's own import table XP-clean.
cl /nologo /LD /O1 /GS- /source-charset:utf-8 /D_WIN32_WINNT=0x0501 bili_xp.c /link /DEF:bx.def /NODEFAULTLIB /ENTRY:DllMain kernel32.lib ntdll.lib shell32.lib ole32.lib /OUT:"%OUTDIR%\bx.dll"
set "RC=%ERRORLEVEL%"
popd
if not "%RC%"=="0" (
  echo [xp-shim] cl build failed, exit code %RC% 1>&2
  exit /b %RC%
)
echo [xp-shim] Done: %OUTDIR%\bx.dll
exit /b 0
