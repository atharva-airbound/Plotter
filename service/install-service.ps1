<#
.SYNOPSIS
  Install Plotter as an auto-starting Windows service using NSSM.

.DESCRIPTION
  - Builds the web app (bun run build) so dist/web exists.
  - Ensures NSSM is available (installs via winget if missing).
  - Registers a service that runs `bun src/server/index.ts` from the repo root,
    set to start automatically at boot and restart on failure.

.PARAMETER Port
  Port the server listens on (default 5005).

.PARAMETER ServiceName
  Windows service name (default "Plotter").

.NOTES
  Run from an elevated (Administrator) PowerShell prompt.
#>
[CmdletBinding()]
param(
  [int]$Port = 5005,
  [string]$ServiceName = "Plotter"
)

$ErrorActionPreference = "Stop"

# --- Resolve paths -----------------------------------------------------------
$Root = Split-Path -Parent $PSScriptRoot
$LogDir = Join-Path $Root "data\logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

$bun = (Get-Command bun -ErrorAction SilentlyContinue)?.Source
if (-not $bun) {
  throw "bun was not found on PATH. Install Bun first: https://bun.sh"
}
Write-Host "Using bun: $bun"

# --- Ensure NSSM -------------------------------------------------------------
$nssm = (Get-Command nssm -ErrorAction SilentlyContinue)?.Source
if (-not $nssm) {
  Write-Host "NSSM not found; attempting 'winget install NSSM.NSSM'..."
  winget install --id NSSM.NSSM --accept-source-agreements --accept-package-agreements
  $nssm = (Get-Command nssm -ErrorAction SilentlyContinue)?.Source
  if (-not $nssm) {
    throw "NSSM still not on PATH. Open a new shell (so PATH refreshes) and re-run, or install NSSM manually from https://nssm.cc"
  }
}
Write-Host "Using nssm: $nssm"

# --- Build web app -----------------------------------------------------------
Write-Host "Installing dependencies and building web app..."
Push-Location $Root
try {
  & $bun install
  & $bun run build
} finally {
  Pop-Location
}

# --- (Re)create the service --------------------------------------------------
$existing = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($existing) {
  Write-Host "Service '$ServiceName' exists; removing it first..."
  & $nssm stop $ServiceName confirm 2>$null
  & $nssm remove $ServiceName confirm
  Start-Sleep -Seconds 1
}

Write-Host "Registering service '$ServiceName'..."
& $nssm install $ServiceName $bun "src/server/index.ts"
& $nssm set $ServiceName AppDirectory $Root
& $nssm set $ServiceName AppEnvironmentExtra "PORT=$Port" "NODE_ENV=production"
& $nssm set $ServiceName Start SERVICE_AUTO_START
& $nssm set $ServiceName AppStdout (Join-Path $LogDir "service.out.log")
& $nssm set $ServiceName AppStderr (Join-Path $LogDir "service.err.log")
& $nssm set $ServiceName AppRotateFiles 1
& $nssm set $ServiceName AppRotateBytes 1048576
& $nssm set $ServiceName Description "Plotter - local data plotting server"

Write-Host "Starting service..."
& $nssm start $ServiceName

Start-Sleep -Seconds 2
Get-Service -Name $ServiceName | Format-Table -AutoSize
Write-Host ""
Write-Host "Done. Open http://localhost:$Port" -ForegroundColor Green
Write-Host "Logs: $LogDir"
