@echo off
setlocal enabledelayedexpansion
rem 编译 Win7 兼容 shim DLL。用法: build-shim.bat <输出目录> [x64|x86]
set "OUTDIR=%~1"
set "ARCH=%~2"
if "%OUTDIR%"=="" set "OUTDIR=."
if "%ARCH%"=="" set "ARCH=x64"

rem 定位 VS 安装路径（vswhere 优先，常见目录兜底）
set "VSPATH="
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
  echo [shim] 找不到 Visual Studio，无法编译 shim DLL >&2
  exit /b 1
)

if /i "%ARCH%"=="x86" (
  set "VCVARS=%VSPATH%\VC\Auxiliary\Build\vcvars32.bat"
) else (
  set "VCVARS=%VSPATH%\VC\Auxiliary\Build\vcvars64.bat"
)
if not exist "%VCVARS%" (
  echo [shim] 找不到 %VCVARS% >&2
  exit /b 1
)

call "%VCVARS%" >nul
if errorlevel 1 (
  echo [shim] vcvars 初始化失败 >&2
  exit /b 1
)

if not exist "%OUTDIR%" mkdir "%OUTDIR%"
pushd "%~dp0"
echo [shim] 编译 %ARCH% bili_compat.dll -^> %OUTDIR%
cl /nologo /LD /O2 /MT /D_WIN32_WINNT=0x0600 bili_compat.c /link /DEF:bili_compat.def /OUT:"%OUTDIR%\bili_compat.dll"
set "RC=%ERRORLEVEL%"
if "%RC%"=="0" (
  echo [shim] 编译 diag-launch.exe -^> %OUTDIR%
  cl /nologo /O2 /MT diag-launch.c /link /OUT:"%OUTDIR%\diag-launch.exe"
  set "RC=%ERRORLEVEL%"
)
popd
if not "%RC%"=="0" (
  echo [shim] cl 编译失败，退出码 %RC% >&2
  exit /b %RC%
)
echo [shim] 完成: %OUTDIR%\bili_compat.dll, %OUTDIR%\diag-launch.exe
exit /b 0
