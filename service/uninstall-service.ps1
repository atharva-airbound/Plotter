<#
.SYNOPSIS
  Stop and remove the Plotter Windows service.
.NOTES
  Run from an elevated (Administrator) PowerShell prompt.
#>
[CmdletBinding()]
param(
  [string]$ServiceName = "Plotter"
)

$ErrorActionPreference = "Stop"

function Resolve-Nssm {
  $cmd = (Get-Command nssm -ErrorAction SilentlyContinue)?.Source
  if ($cmd) { return $cmd }
  $arch = if ([Environment]::Is64BitOperatingSystem) { "win64" } else { "win32" }
  $roots = @(
    (Join-Path $env:LOCALAPPDATA "Microsoft\WinGet\Packages"),
    (Join-Path $env:LOCALAPPDATA "Microsoft\WinGet\Links")
  ) | Where-Object { $_ -and (Test-Path $_) }
  foreach ($root in $roots) {
    $found = Get-ChildItem -Path $root -Recurse -Filter "nssm.exe" -ErrorAction SilentlyContinue |
      Sort-Object { $_.FullName -notmatch [regex]::Escape("\$arch\") } |
      Select-Object -First 1
    if ($found) { return $found.FullName }
  }
  return $null
}

$nssm = Resolve-Nssm
if (-not $nssm) { throw "NSSM not found. Install it from https://nssm.cc" }

$existing = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if (-not $existing) {
  Write-Host "Service '$ServiceName' is not installed."
  return
}

Write-Host "Stopping and removing '$ServiceName'..."
& $nssm stop $ServiceName confirm 2>$null
& $nssm remove $ServiceName confirm
Write-Host "Removed." -ForegroundColor Green
