<#
  _common.ps1
  Shared helper functions for PowerShell scripts in the Milepost repository.
  Import from any script with:
    . "$PSScriptRoot\_common.ps1"
  Provides:
    - Strict mode & error preference
    - Write-Section / Write-Info / Write-Warn / Write-Err helpers
    - Confirm-Action prompt helper
    - Resolve-AppId (fetch AppId by display name via Azure CLI)
  Non-destructive; safe to import multiple times.
#>
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Write-Section {
  param([Parameter(Mandatory)][string]$Text)
  Write-Host "`n== $Text ==" -ForegroundColor Cyan
}
function Write-Info { param([string]$Text) Write-Host $Text -ForegroundColor Gray }
function Write-Warn { param([string]$Text) Write-Host $Text -ForegroundColor Yellow }
function Write-Err  { param([string]$Text) Write-Host $Text -ForegroundColor Red }
function Write-Success { param([string]$Text) Write-Host $Text -ForegroundColor Green }

function Confirm-Action {
  param(
    [string]$Message = 'Proceed?',
    [switch]$Force
  )
  if ($Force) { return $true }
  $resp = Read-Host "$Message (y/N)"
  return ($resp -in @('y','Y'))
}

function Resolve-AppId {
  param(
    [Parameter(ParameterSetName='ByName',Mandatory)][string]$DisplayName,
    [Parameter(ParameterSetName='ByName')][int]$Index = 0
  )
  $apps = az ad app list --display-name $DisplayName | ConvertFrom-Json
  if (-not $apps -or $apps.Count -eq 0) { return $null }
  if ($Index -ge $apps.Count) { $Index = 0 }
  return $apps[$Index].appId
}

Export-ModuleMember -Function * -ErrorAction SilentlyContinue