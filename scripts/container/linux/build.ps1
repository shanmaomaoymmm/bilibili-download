#Requires -Version 5.1
<#
.SYNOPSIS
  Prepare a dedicated WSL distro and run the containerized Linux packaging (build.sh).
  Works with Windows PowerShell 5.1 and PowerShell 7 (pwsh).

.DESCRIPTION
  Flow:
    1. Generate/read wsl-builder.config.json next to this script, holding a randomly
       generated password for root and the builder user (UTF-8 without BOM).
    2. If the dedicated WSL does not exist, check network connectivity first, then
       download a clean Debian trixie rootfs from an official mirror (TUNA LXC,
       fallback Debian cloud) and import it. A clear message is printed when offline.
    3. Write /etc/wsl.conf to enable systemd, create the builder user, set passwords.
    4. Convert the project path with wslpath and call scripts/container/build.sh in WSL.
       build.sh builds missing images on demand and packages selected archs/types.

  NOTE: The config file contains a plaintext password and is gitignored.
        This script never prints the password to the console.

.PARAMETER Arch
  Architectures to package: x64, i386, arm64, armhf, riscv64, loongarch64, or all.
  Multiple values can be space-separated (-Arch x64 arm64), comma-separated
  (-Arch x64,arm64), or given by repeating -Arch (-Arch x64 -Arch arm64).
  Arguments are parsed manually so -File accepts all three forms. Default: all.

.PARAMETER Type
  Package types to build: deb, rpm, tgz, or all. Multiple values can be
  space-separated (-Type deb tgz), comma-separated (-Type deb,tgz), or given by
  repeating -Type. Default: all.

.PARAMETER SetupOnly
  Only prepare/verify the dedicated WSL distro and Docker, then exit without packaging.
  Used by the macOS Windows entry point when the shared distro was removed.

.PARAMETER Args
  Extra arguments forwarded to build.sh, e.g. -Args @('--images-only','--network','host').

.PARAMETER BuildJobs
  Number of architecture images to build concurrently. Accepts a positive integer
  or 'auto' (default). Auto derives from CPU cores and available memory.
  Environment fallback: BILI_BUILD_JOBS.

.PARAMETER DownloadJobs
  Concurrent downloads inside each image build. Accepts a positive integer or
  'auto' (default). Auto derives from CPU cores (clamped 4-8).
  Environment fallback: BILI_DOWNLOAD_JOBS.

.EXAMPLE
  pwsh -File scripts/container/build.ps1
  powershell -ExecutionPolicy Bypass -File scripts/container/build.ps1

.EXAMPLE
  pwsh -File scripts/container/build.ps1 -Arch x64 arm64 -Type deb tgz
  pwsh -File scripts/container/build.ps1 -Arch x64,arm64 -Type deb,tgz
  powershell -ExecutionPolicy Bypass -File scripts/container/build.ps1 -Arch arm64 -Type tgz
#>

# Native tools (wsl.exe, docker, rpm/strip) may write warnings to stderr even
# when they succeed. Do not let that stderr turn into a terminating error.
$ErrorActionPreference = 'Continue'
if (Test-Path variable:PSNativeCommandUseErrorActionPreference) {
  $PSNativeCommandUseErrorActionPreference = $false
}

# WSL distro name and config path (English-only source to stay encoding-safe on PS 5.1)
$DistroName = 'bili-dl-builder'
if ($env:BILI_WSL_DISTRO) { $DistroName = $env:BILI_WSL_DISTRO }
$ConfigPath = Join-Path -Path (Split-Path -Path $PSScriptRoot -Parent) -ChildPath 'wsl-builder.config.json'
$User = 'builder'

function Write-Info {
  param([string]$Message)
  Write-Host "[wsl-builder] $Message" -ForegroundColor Cyan
}

function Write-Err {
  param([string]$Message)
  Write-Host "[wsl-builder] $Message" -ForegroundColor Red
}

function Split-Values {
  param([string[]]$Values)
  $result = @()
  foreach ($value in $Values) {
    foreach ($part in ($value -split ',')) {
      $trimmed = $part.Trim()
      if ($trimmed) { $result += $trimmed }
    }
  }
  return $result
}

function Show-Help {
  $lines = @(
    'Usage:',
    '  pwsh -File build.ps1 [-Arch x64 arm64 | -Arch x64,arm64] [-Type deb tgz | -Type deb,tgz]',
    '                       [-BuildJobs 4 | auto] [-DownloadJobs 16 | auto]',
    "                       [-Args @('--images-only','--network','host')]",
    '',
    '  -Arch / -A / --arch   x64 i386 arm64 armhf riscv64 loongarch64 all (default: all)',
    '  -Type / -T / --type   deb rpm tgz all (default: all)',
    '  -BuildJobs / -B       parallel image builds, positive int or auto (default: auto)',
    '  -DownloadJobs / -D    concurrent downloads per image, positive int or auto (default: auto)',
    '  -Args                 extra arguments forwarded to build.sh',
    '  -SetupOnly            only prepare/verify WSL and Docker, no packaging',
    '  -Help / -H            show this help',
    '',
    '  Multiple values may be space-separated, comma-separated, or repeated.',
    '  Example: pwsh -File build.ps1 -Arch x64 arm64 -Type deb tgz'
  )
  foreach ($line in $lines) { Write-Host $line }
}

# Arguments are parsed from $args instead of typed array parameters: PowerShell's
# binder rejects space-separated and repeated values for [string[]] under -File.
function Get-SelectedValues {
  param([string[]]$RawArgs)

  $archTokens = @()
  $typeTokens = @()
  $forwardTokens = @()
  $buildJobs = ''
  $downloadJobs = ''
  $setupOnly = $false
  $mode = 'forward'

  foreach ($token in $RawArgs) {
    if ($token -match '^(-Arch|--arch|-A)$') { $mode = 'arch'; continue }
    if ($token -match '^(-Type|--type|--types|--target|-T)$') { $mode = 'type'; continue }
    if ($token -match '^(-Args|--args)$') { $mode = 'args'; continue }
    if ($token -match '^(-BuildJobs|--build-jobs|--buildjobs|-B)$') { $mode = 'buildjobs'; continue }
    if ($token -match '^(-DownloadJobs|--download-jobs|--downloadjobs|-D)$') { $mode = 'downloadjobs'; continue }
    if ($token -match '^(-Help|--help|-H)$') { Show-Help; exit 0 }
    if ($token -match '^(-SetupOnly|--setup-wsl-only)$') { $setupOnly = $true; continue }

    if ($token.StartsWith('-')) {
      $forwardTokens += $token
      $mode = 'forward'
      continue
    }

    switch ($mode) {
      'arch' { $archTokens += $token }
      'type' { $typeTokens += $token }
      'args' { $forwardTokens += $token }
      'buildjobs' { $buildJobs = $token; $mode = 'forward' }
      'downloadjobs' { $downloadJobs = $token; $mode = 'forward' }
      default { $forwardTokens += $token }
    }
  }

  return @{
    Arch = $archTokens; Type = $typeTokens; Forward = $forwardTokens
    BuildJobs = $buildJobs; DownloadJobs = $downloadJobs
    SetupOnly = $setupOnly
  }
}

function Test-Url {
  param([string]$Url)
  try {
    Invoke-WebRequest -Uri $Url -Method Head -TimeoutSec 15 -UseBasicParsing -ErrorAction Stop | Out-Null
    return $true
  } catch {
    return $false
  }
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

# --- 0. Parse, validate and forward arch/type selection ---
$selection = Get-SelectedValues -RawArgs @($args)
$setupOnly = [bool]$selection.SetupOnly
$archList = @(Split-Values -Values $selection.Arch)
$typeList = @(Split-Values -Values $selection.Type)
$forward = @($selection.Forward)
$validArchs = @('x64', 'i386', 'arm64', 'armhf', 'riscv64', 'loongarch64', 'arm64-hw', 'all')
$validTypes = @('deb', 'rpm', 'tgz', 'all')

# Concurrency: CLI > environment variable > auto (build.sh derives from CPU/memory).
$buildJobs = if ($selection.BuildJobs) { $selection.BuildJobs } else { [string]$env:BILI_BUILD_JOBS }
$downloadJobs = if ($selection.DownloadJobs) { $selection.DownloadJobs } else { [string]$env:BILI_DOWNLOAD_JOBS }
foreach ($pair in @(@('BuildJobs', $buildJobs), @('DownloadJobs', $downloadJobs))) {
  if ($pair[1] -and $pair[1] -notmatch '^\d+$' -and $pair[1] -notmatch '^auto$') {
    Write-Err "Invalid $($pair[0]): must be a positive integer or 'auto'"
    exit 1
  }
  if ($pair[1] -match '^\d+$' -and [int]$pair[1] -lt 1) {
    Write-Err "Invalid $($pair[0]): must be at least 1"
    exit 1
  }
}
# 'auto' means: do not inject an env override, let build.sh detect the machine.
if ($buildJobs -match '^auto$') { $buildJobs = '' }
if ($downloadJobs -match '^auto$') { $downloadJobs = '' }

foreach ($a in $archList) {
  if ($validArchs -notcontains $a) {
    Write-Err "Unknown architecture: $a (valid: $($validArchs -join ', '))"
    exit 1
  }
}
foreach ($t in $typeList) {
  if ($validTypes -notcontains $t) {
    Write-Err "Unknown package type: $t (valid: $($validTypes -join ', '))"
    exit 1
  }
}

if ($archList.Count -gt 0) { $forward += @('--arch', ($archList -join ',')) }
if ($typeList.Count -gt 0) { $forward += @('--type', ($typeList -join ',')) }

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
  $json = $config | ConvertTo-Json -Depth 4
  # UTF-8 without BOM, identical behavior on Windows PowerShell 5.1 and pwsh 7.
  [System.IO.File]::WriteAllText(
    $ConfigPath,
    $json + [Environment]::NewLine,
    ([System.Text.UTF8Encoding]::new($false))
  )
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
    # Only a missing cached rootfs needs network; build.sh checks its own downloads later.
    if (-not (Test-Url -Url 'https://mirrors.tuna.tsinghua.edu.cn/lxc-images/')) {
      if (-not (Test-Url -Url 'https://cloud.debian.org/')) {
        Write-Err 'No network detected. Creating the dedicated WSL needs to download a Debian rootfs (~230 MB); connect to the internet and retry. Existing WSL users can run build.sh directly.'
        exit 1
      }
    }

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
  if ($LASTEXITCODE -ne 0) {
    Write-Err "Failed to create builder user"
    exit $LASTEXITCODE
  }
  $cred = "root:$password`nbuilder:$password`n"
  $credB64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($cred))
  & wsl.exe -d $DistroName -u root -- sh -c "echo '$credB64' | base64 -d | chpasswd"
  if ($LASTEXITCODE -ne 0) {
    Write-Err "Failed to set user passwords"
    exit 1
  }

  # Point apt at a reachable domestic mirror so the first-run tool install is fast.
  # USTC has been seen returning 403 for the whole IP; use TUNA by default
  # (fallback chain lives in scripts/container/lib/mirrors.sh for build.sh).
  $aptMirror = if ($env:BILI_APT_MIRROR) { $env:BILI_APT_MIRROR -replace '^https?://', '' -replace '/debian$', '' } else { 'mirrors.tuna.tsinghua.edu.cn' }
  & wsl.exe -d $DistroName -u root -- sh -c "sed -i 's|deb.debian.org|$aptMirror|g' /etc/apt/sources.list /etc/apt/sources.list.d/*.sources 2>/dev/null || true"
  Write-Info "apt source pointed at $aptMirror"

  & wsl.exe --shutdown
  if ($LASTEXITCODE -ne 0) {
    Write-Err "Failed to shut down WSL after setup"
    exit $LASTEXITCODE
  }
  Write-Info "WSL created and configured"
} else {
  Write-Info "Reusing existing WSL '$DistroName'"
}

# --- 2b. Make sure Docker is ready inside the dedicated WSL ---
# macOS packaging needs Docker too, so this runs for setup-only and packaging.
$dockerSetup = @'
set -e
export DEBIAN_FRONTEND=noninteractive
need=0
for t in docker xz curl tar; do
  command -v "$t" >/dev/null 2>&1 || need=1
done
if [ "$need" -eq 1 ]; then
  apt-get update
  apt-get install -y --no-install-recommends docker.io docker-cli ca-certificates curl tar xz-utils
fi
if ! docker info >/dev/null 2>&1; then
  if command -v systemctl >/dev/null 2>&1 && systemctl is-system-running >/dev/null 2>&1; then
    systemctl enable --now docker >/dev/null 2>&1 || true
  fi
  if ! docker info >/dev/null 2>&1; then
    nohup dockerd >/var/log/dockerd-container.log 2>&1 &
  fi
  for i in $(seq 1 30); do
    docker info >/dev/null 2>&1 && break
    sleep 1
  done
  docker info >/dev/null 2>&1 || { echo "Docker failed to start" >&2; exit 1; }
fi
'@
$dockerSetupB64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($dockerSetup))
Write-Info "Ensuring Docker is ready in WSL '$DistroName'"
& wsl.exe -d $DistroName -u root -- sh -c "echo '$dockerSetupB64' | base64 -d | sh"
if ($LASTEXITCODE -ne 0) {
  Write-Err "Failed to prepare Docker in WSL (exit code $LASTEXITCODE)"
  exit $LASTEXITCODE
}

if ($setupOnly) {
  Write-Info "WSL setup complete; skipping packaging"
  exit 0
}

# --- 3. Resolve project path inside WSL and call build.sh ---
$projectRoot = Split-Path -Path $PSScriptRoot -Parent
$projectRoot = Split-Path -Path $projectRoot -Parent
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

$buildScript = "$wslProjectRoot/scripts/container/linux/build.sh"

$quotedArgs = @()
foreach ($a in $forward) {
  $quotedArgs += "'" + ($a -replace "'", "'\''") + "'"
}
$envPrefix = ''
if ($buildJobs) { $envPrefix += "BILI_BUILD_JOBS=$buildJobs " }
if ($downloadJobs) { $envPrefix += "BILI_DOWNLOAD_JOBS=$downloadJobs " }
$bashCmd = "${envPrefix}bash $buildScript"
if ($quotedArgs.Count -gt 0) {
  $bashCmd += ' ' + ($quotedArgs -join ' ')
}

Write-Info "Starting containerized packaging in WSL (args: $($forward -join ' '); build jobs: $(if ($buildJobs) {$buildJobs} else {'auto'}); download jobs: $(if ($downloadJobs) {$downloadJobs} else {'auto'}))"
& wsl.exe -d $DistroName -u root -- bash -lc $bashCmd
$exitCode = $LASTEXITCODE
if ($exitCode -ne 0) {
  Write-Err "Packaging failed with exit code: $exitCode"
  exit $exitCode
}

Write-Info "Packaging finished. Artifacts: $projectRoot\releases"
