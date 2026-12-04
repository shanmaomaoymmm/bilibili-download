#Requires -Version 5.1
<#
.SYNOPSIS
  Windows entry point: build macOS self-signed packages in WSL Docker.

.DESCRIPTION
  Reuses the dedicated WSL distro from the Linux multi-arch packaging flow
  (default: bili-dl-builder) and calls scripts/container/macos/build.sh.
  The image and artifacts stay local. Keep this file ASCII-only for PS 5.1.

.PARAMETER Args
  All arguments are forwarded to build.sh, e.g.:
    -Args @('--arch','arm64','x64','--version','0.1.0')
    -Args @('--rebuild-image')
    -Args @('--network','none')
#>
$ErrorActionPreference = 'Stop'

$Distro = $env:BILI_MACOS_WSL_DISTRO
if (-not $Distro) { $Distro = 'bili-dl-builder' }

if ($args -contains '-Help' -or $args -contains '--help' -or $args -contains '-H') {
  Write-Host 'Usage:'
  Write-Host '  pwsh -File scripts/container/macos/build.ps1 -Args @("--arch","arm64","x64","--version","0.1.0")'
  Write-Host '  pwsh -File scripts/container/macos/build.ps1 -Args @("--rebuild-image")'
  Write-Host '  pwsh -File scripts/container/macos/build.ps1 -Args @("--network","none")'
  exit 0
}

$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
# PowerShell 5.1 传给 native argv 时会吞掉反斜杠，wslpath 必须先拿到正斜杠路径。
$RootPosix = $Root -replace '\\', '/'
$wslRoot = ''
try {
  $wslRoot = (& wsl -d $Distro -- wslpath "$RootPosix" 2>$null).Trim()
} catch {
  throw "Cannot access WSL distro $Distro. Run the Linux packaging WSL setup first, or set BILI_MACOS_WSL_DISTRO."
}
if (-not $wslRoot) {
  throw "Cannot convert the project path to a WSL path. Check WSL distro $Distro."
}

$Forward = @()
foreach ($a in $args) {
  if ($a -eq '-Args' -or $a -eq '--args') { continue }
  $Forward += $a
}

$script = "$wslRoot/scripts/container/macos/build.sh"
Write-Host "[macos-container] WSL: $Distro; project: $wslRoot"
& wsl -d $Distro -- bash $script @Forward
exit $LASTEXITCODE
