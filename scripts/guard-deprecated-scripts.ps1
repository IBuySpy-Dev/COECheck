<#
  guard-deprecated-scripts.ps1
  Fails (exit 1) if any previously removed deprecated script filenames reappear.
  Integrate in CI before build/test steps.
  Usage:
    pwsh -File scripts/guard-deprecated-scripts.ps1
#>
param([switch]$Quiet)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$root = Split-Path -Parent $PSScriptRoot
$banned = @(
  'scripts/fix-aad-simple.ps1',
  'scripts/fix-aad-app-registration.ps1',
  'scripts/fix-azure-ad-app.ps1',
  'scripts/fix-aad-spa-graph.ps1',
  'scripts/test-zip-exclusions.sh',
  # Retired by #624 — use scripts/repo-cleanup.ps1
  'scripts/quick-cleanup.ps1',
  'scripts/cleanup-codebase.ps1',
  'scripts/cleanup-additional.ps1'
)
$found = @()
foreach($rel in $banned){ if(Test-Path (Join-Path $root $rel)){ $found += $rel } }
if($found.Count -gt 0){
  Write-Host 'ERROR: Deprecated scripts detected:' -ForegroundColor Red
  $found | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
  Write-Host 'Remove these files; they were intentionally retired.' -ForegroundColor Yellow
  exit 1
} elseif(-not $Quiet){
  Write-Host '[guard] OK: No deprecated scripts present.'
}