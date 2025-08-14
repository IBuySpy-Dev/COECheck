param(
  [Parameter(Mandatory=$false)][string]$BackendConfigPath = "..\backend.hcl"
)

$ErrorActionPreference = 'Stop'

$tfDir = Split-Path -Parent $PSScriptRoot
Push-Location $tfDir
try {
  Write-Host "Running terraform init in $tfDir using $BackendConfigPath" -ForegroundColor Cyan
  $bcFull = Resolve-Path -LiteralPath $BackendConfigPath
  & terraform init -reconfigure "-backend-config=$bcFull"
} finally {
  Pop-Location
}
