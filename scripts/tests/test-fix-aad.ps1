<#
  Simple test harness for fix-aad.ps1 (no external calls).
  Run: pwsh -File scripts/tests/test-fix-aad.ps1
#>
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$scriptRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$fix = Join-Path $scriptRoot 'fix-aad.ps1'
if(-not (Test-Path $fix)){ Write-Host 'FAIL: fix-aad.ps1 not found' -ForegroundColor Red; exit 1 }
Write-Host '▶ Running simulated CLI path...' -ForegroundColor Cyan
pwsh -File $fix -AppDisplayName 'SimApp' -ProdUrl https://prod.example -DevUrl http://localhost:3004 -SkipExternal -WhatIf -Force | Out-Null
Write-Host '▶ Running simulated Graph path...' -ForegroundColor Cyan
pwsh -File $fix -AppId 00000000-0000-0000-0000-000000000000 -Method Graph -SkipExternal -ClearWebUris -AssignUserReadScope -WhatIf -Force | Out-Null
Write-Host '✅ test-fix-aad.ps1 completed (simulation mode).' -ForegroundColor Green