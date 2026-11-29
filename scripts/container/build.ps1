#Requires -Version 5.1
<#
.SYNOPSIS
  Prepare a dedicated WSL distro and run the containerized Linux packaging (build.sh).

.DESCRIPTION
  Flow:
    1. Generate/read wsl-builder.config.json next to this script, holding a randomly
       generated password for root and the builder user.
    2. If the dedicated WSL does not exist, download a clean Debian trixie rootfs
       from an official mirror (TUNA LXC, fallback Debian cloud) and import it.
    3. Write /etc/wsl.conf to enable systemd, create the builder user, set passwords.
    4. Mount the project into that WSL and call scripts/container/build.sh.

  NOTE: The config file contains a plaintext password and is gitignored.
        This script never prints the password to the console.

.PARAMETER Args
  Arguments forwarded to build.sh, e.g. -Args @('--arch','arm64') or -Args @('--images-only').

.EXAMPLE
  powershell -File scripts/container/build.ps1
  powershell -File scripts/container/build.ps1 -Args @('--arch','arm64')
#>
[CmdletBinding()]
param(
  [string[]]$Args = @()
)

$ErrorActionPreference = 'Stop'

# WSL distro name and config path (English-only source to stay encoding-safe on PS 5.1)
$DistroName = 'bili-dl-builder'
$ConfigPath = Join-Path -Path $PSScriptRoot -ChildPath 'wsl-builder.config.json'
$User = 'builder'

function Write-Info {
  param([string]$Message)
  Write-Host "[wsl-builder] $Message" -ForegroundColor Cyan
}

function Write-Err {
  param([string]$Message)
  Write-Host "[wsl-builder] $Message" -ForegroundColor Red
}

function Get-TunaRootFsUrl {
  # Resolve the newest Debian trixie LXC rootfs on TUNA mirror (fast in CN).
  $indexUrl = 'https://mirrors.tuna.tsinghua.edu.cn/lxc-images/images/debian/trixie/amd64/default/'
  try {
    $html = (Invoke-WebRequest -Uri $indexUrl -UseBasicParsing -TimeoutSec 30).Content
    $dirs = @([regex]::Matches($html, 'href="(\d{8}_\d{2}%3A\d{2})/"') |
      ForEach-Object { $_.Groups[1].Value } | Sort-Object)
    if ($dirs.Count -eq 0) { return $null }
    return "$indexUrl$($dirs[-1])/rootfs.tar.xz"
  } catch {
    return $null
  }
}

function New-RandomPassword {
  $bytes = New-Object byte[] 24
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $rng.GetBytes($bytes)
  } finally {
    $rng.Dispose()
  }
  $alphabet = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  $chars = for ($i = 0; $i -lt $bytes.Length; $i++) {
    $alphabet[$bytes[$i] % $alphabet.Length]
  }
  return -join $chars
}

# --- 1. Read or create config (random password) ---
$config = $null
if (Test-Path -LiteralPath $ConfigPath) {
  Write-Info "Using existing config: $ConfigPath"
  $config = Get-Content -LiteralPath $ConfigPath -Raw | ConvertFrom-Json
} else {
  Write-Info "Generating random password and writing config: $ConfigPath"
  $config = [ordered]@{
    distro      = $DistroName
    user        = $User
    password    = New-RandomPassword
    createdAt   = (Get-Date).ToString('o')
    note        = 'Contains plaintext password, gitignored. Do not commit.'
  }
  $config | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $ConfigPath -Encoding UTF8
}

$password = [string]$config.password
if ([string]::IsNullOrWhiteSpace($password)) {
  Write-Err "Config is missing the password field"
  exit 1
}

# --- 2. Check/create the dedicated WSL ---
$allDistros = @(& wsl.exe --list --quiet 2>$null | ForEach-Object { ($_ -replace "`0", '').Trim() } | Where-Object { $_ })
$existing = @($allDistros | Where-Object { $_ -eq $DistroName })

if ($existing.Count -eq 0) {
  Write-Info "Dedicated WSL '$DistroName' not found, creating it from a clean rootfs"

  $cacheDir = Join-Path -Path $env:LOCALAPPDATA -ChildPath 'bili-dl-wsl\cache'
  New-Item -ItemType Directory -Force -Path $cacheDir | Out-Null
  $rootfsFile = Join-Path -Path $cacheDir 'debian-trixie-rootfs.tar.xz'

  if (-not (Test-Path -LiteralPath $rootfsFile)) {
    $rootfsUrl = Get-TunaRootFsUrl
    if ($rootfsUrl) {
      Write-Info "Downloading Debian trixie rootfs from TUNA mirror"
    } else {
      $rootfsUrl = 'https://cloud.debian.org/images/cloud/trixie/latest/debian-13-genericcloud-amd64.tar.xz'
      Write-Info "TUNA unavailable; downloading from Debian official cloud image"
    }
    Write-Info "Rootfs is about 230 MB, please wait"
    $tmpFile = "$rootfsFile.part"
    try {
      Invoke-WebRequest -Uri $rootfsUrl -OutFile $tmpFile -UseBasicParsing
    } catch {
      Remove-Item -LiteralPath $tmpFile -Force -ErrorAction SilentlyContinue
      Write-Err "Failed to download rootfs from $rootfsUrl : $($_.Exception.Message)"
      exit 1
    }
    Move-Item -LiteralPath $tmpFile -Destination $rootfsFile -Force
  } else {
    Write-Info "Using cached rootfs: $rootfsFile"
  }

  $installDir = Join-Path -Path $env:LOCALAPPDATA -ChildPath "bili-dl-wsl\$DistroName"
  New-Item -ItemType Directory -Force -Path $installDir | Out-Null
  Write-Info "Importing as '$DistroName' (install dir: $installDir)"
  & wsl.exe --import $DistroName $installDir $rootfsFile --version 2
  if ($LASTEXITCODE -ne 0) {
    Write-Err "Failed to import WSL"
    exit 1
  }

  # Enable systemd and set the default user; feed the heredoc through WSL bash
  $wslConf = @'
printf '[boot]\nsystemd=true\n[user]\ndefault=builder\n' > /etc/wsl.conf
'@
  $wslConf | & wsl.exe -d $DistroName -u root -- bash
  if ($LASTEXITCODE -ne 0) {
    Write-Err "Failed to write /etc/wsl.conf"
    exit 1
  }

  # Create builder user if missing. Pass credentials as base64 via stdin to avoid
  # PS 5.1 pipe encoding/newline corruption; decode inside WSL then feed chpasswd.
  & wsl.exe -d $DistroName -u root -- sh -c "id -u builder >/dev/null 2>&1 || useradd -m -s /bin/bash builder"
  $cred = "root:$password`nbuilder:$password`n"
  $credB64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($cred))
  & wsl.exe -d $DistroName -u root -- sh -c "echo '$credB64' | base64 -d | chpasswd"
  if ($LASTEXITCODE -ne 0) {
    Write-Err "Failed to set user passwords"
    exit 1
  }

  # Point apt at a domestic mirror so the first-run tool install is fast.
  & wsl.exe -d $DistroName -u root -- sh -c "sed -i 's|deb.debian.org|mirrors.ustc.edu.cn|g' /etc/apt/sources.list /etc/apt/sources.list.d/*.sources 2>/dev/null || true"
  Write-Info "apt source pointed at USTC mirror"

  & wsl.exe --shutdown
  Write-Info "WSL created and configured"
} else {
  Write-Info "Reusing existing WSL '$DistroName'"
}

# --- 3. Resolve project path inside WSL and call build.sh ---
$projectRoot = Split-Path -Path $PSScriptRoot -Parent
$projectRoot = Split-Path -Path $projectRoot -Parent
# Use forward slashes: PS 5.1 strips backslashes when passing native argv.
$projectRootPosix = $projectRoot -replace '\\', '/'
$wslProjectRoot = (& wsl.exe -d $DistroName -u root -- wslpath -u "$projectRootPosix" 2>$null | Select-Object -First 1) -replace "`0", ''
$wslProjectRoot = $wslProjectRoot.Trim()
if (-not $wslProjectRoot) {
  Write-Err "Cannot convert project path to WSL path: $projectRoot"
  exit 1
}
Write-Info "Project path in WSL: $wslProjectRoot"

$buildScript = "$wslProjectRoot/scripts/container/build.sh"

$quotedArgs = @()
foreach ($a in $Args) {
  $quotedArgs += "'" + ($a -replace "'", "'\''") + "'"
}
$bashCmd = "bash $buildScript"
if ($quotedArgs.Count -gt 0) {
  $bashCmd += ' ' + ($quotedArgs -join ' ')
}

Write-Info "Starting containerized packaging in WSL (args: $($Args -join ' '))"
& wsl.exe -d $DistroName -u root -- bash -lc $bashCmd
$exitCode = $LASTEXITCODE
if ($exitCode -ne 0) {
  Write-Err "Packaging failed with exit code: $exitCode"
  exit $exitCode
}

Write-Info "Packaging finished. Artifacts: $projectRoot\releases"
