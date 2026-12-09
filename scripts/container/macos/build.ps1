#Requires -Version 5.1
<#
.SYNOPSIS
  Windows entry point: build macOS self-signed packages in WSL Docker.

.DESCRIPTION
  Reuses or creates the dedicated WSL distro from the Linux multi-arch packaging
  flow (default: bili-dl-builder), then calls scripts/container/macos/build.sh.
  The image and artifacts stay local. Keep this file ASCII-only for PS 5.1.

.PARAMETER Args
  All arguments are forwarded to build.sh, e.g.:
    -Args @('--arch','arm64','x64','--version','0.1.0')
    -Args @('--rebuild-image')
    -Args @('--network','none')
#>
# Native tools (wsl.exe) emit localhost forwarding warnings on stderr; do not
# let those become terminating errors. Exit codes are checked explicitly below.
$ErrorActionPreference = 'Continue'
if (Test-Path variable:PSNativeCommandUseErrorActionPreference) {
  $PSNativeCommandUseErrorActionPreference = $false
}

$Distro = $env:BILI_MACOS_WSL_DISTRO
if (-not $Distro) { $Distro = $env:BILI_WSL_DISTRO }
if (-not $Distro) { $Distro = 'bili-dl-builder' }

if ($args -contains '-Help' -or $args -contains '--help' -or $args -contains '-H') {
  Write-Host 'Usage:'
  Write-Host '  pwsh -File scripts/container/macos/build.ps1 -Args @("--arch","arm64","x64","--version","0.1.0")'
  Write-Host '  pwsh -File scripts/container/macos/build.ps1 -Args @("--rebuild-image")'
  Write-Host '  pwsh -File scripts/container/macos/build.ps1 -Args @("--network","none")'
  exit 0
}

$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
# PS 5.1 strips backslashes in native argv, so wslpath must receive forward slashes.
$RootPosix = $Root -replace '\\', '/'

# The Linux entry point owns WSL rootfs import, user creation and Docker setup.
# Calling it with -SetupOnly is cheap when the dedicated distro already exists.
$env:BILI_WSL_DISTRO = $Distro
$setupScript = Join-Path $PSScriptRoot '..\linux\build.ps1'
Write-Host "[macos-container] Ensuring WSL '$Distro' and Docker are ready"
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $setupScript -SetupOnly
if ($LASTEXITCODE -ne 0) {
  throw "WSL setup failed with exit code $LASTEXITCODE"
}

$wslOut = & wsl.exe -d $Distro -- wslpath "$RootPosix" 2>$null
if ($LASTEXITCODE -ne 0) {
  throw "Cannot access WSL distro ${Distro}: $($wslOut -join ' ')"
}
$wslRoot = (($wslOut | Select-Object -First 1) -replace "`0", '').Trim()
if (-not $wslRoot) {
  throw "Cannot convert the project path to a WSL path. WSL distro: $Distro"
}

$Forward = @()
foreach ($a in $args) {
  if ($a -eq '-Args' -or $a -eq '--args') { continue }
  $Forward += $a
}

$script = "$wslRoot/scripts/container/macos/build.sh"
Write-Host "[macos-container] WSL: $Distro; project: $wslRoot"
& wsl.exe -d $Distro -- bash $script @Forward
exit $LASTEXITCODE
