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

$nssm = (Get-Command nssm -ErrorAction SilentlyContinue)?.Source
if (-not $nssm) { throw "NSSM not found on PATH." }

$existing = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if (-not $existing) {
  Write-Host "Service '$ServiceName' is not installed."
  return
}

Write-Host "Stopping and removing '$ServiceName'..."
& $nssm stop $ServiceName confirm 2>$null
& $nssm remove $ServiceName confirm
Write-Host "Removed." -ForegroundColor Green
