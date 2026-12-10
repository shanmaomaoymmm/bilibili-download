@echo off
setlocal enabledelayedexpansion
rem Build Win7 compatibility shim DLL. Usage: build-shim.bat <outdir> [x64|x86]
rem Keep this file ASCII-only: cmd.exe decodes it with the system ANSI codepage.
set "OUTDIR=%~1"
set "ARCH=%~2"
if "%OUTDIR%"=="" set "OUTDIR=."
if "%ARCH%"=="" set "ARCH=x64"

rem Locate Visual Studio (vswhere first, common directories as fallback)
set "VSPATH="
rem If INCLUDE is already prepared by the caller, skip vcvars entirely.
rem This avoids vcvars64.bat calling reg.exe, which may be blocked by policy.
if not "%INCLUDE%"=="" goto have_env
set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
if exist "%VSWHERE%" (
  for /f "usebackq tokens=*" %%i in (`"%VSWHERE%" -latest -products * -property installationPath`) do set "VSPATH=%%i"
)
if "%VSPATH%"=="" (
  for %%y in (2022 2019) do (
    for %%e in (Community Professional Enterprise BuildTools) do (
      if exist "%ProgramFiles%\Microsoft Visual Studio\%%y\%%e\VC\Auxiliary\Build\vcvars64.bat" (
        set "VSPATH=%ProgramFiles%\Microsoft Visual Studio\%%y\%%e"
      )
    )
  )
)
if "%VSPATH%"=="" (
  echo [shim] Visual Studio not found and INCLUDE not prepared; cannot build shim DLL 1>&2
  exit /b 1
)

if /i "%ARCH%"=="x86" (
  set "VCVARS=%VSPATH%\VC\Auxiliary\Build\vcvars32.bat"
) else (
  set "VCVARS=%VSPATH%\VC\Auxiliary\Build\vcvars64.bat"
)
if not exist "%VCVARS%" (
  echo [shim] vcvars not found: %VCVARS% 1>&2
  exit /b 1
)

call "%VCVARS%" >nul
if errorlevel 1 (
  echo [shim] vcvars initialization failed 1>&2
  exit /b 1
)
:have_env

if not exist "%OUTDIR%" mkdir "%OUTDIR%"
pushd "%~dp0"
echo [shim] Building %ARCH% bili_compat.dll -^> %OUTDIR%
cl /nologo /LD /O2 /MT /D_WIN32_WINNT=0x0600 bili_compat.c /link /DEF:bili_compat.def /OUT:"%OUTDIR%\bili_compat.dll"
set "RC=%ERRORLEVEL%"
if "%RC%"=="0" (
  echo [shim] Building diag-launch.exe -^> %OUTDIR%
  cl /nologo /O2 /MT diag-launch.c /link /OUT:"%OUTDIR%\diag-launch.exe"
  set "RC=%ERRORLEVEL%"
)
popd
if not "%RC%"=="0" (
  echo [shim] cl build failed, exit code %RC% 1>&2
  exit /b %RC%
)
echo [shim] Done: %OUTDIR%\bili_compat.dll, %OUTDIR%\diag-launch.exe
exit /b 0
