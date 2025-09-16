<#
  guard-public-ui-json.ps1
  Purpose: Fail (exit 1) if any *.ui.json style UI definition files are found under public/app/**.
  Canonical UI definitions now live under:
    - config/assessment-types/<type>/ui/*.json (page-specific per assessment type)
    - config/assessment-common/ui/*.json      (shared/common components)
    - config/dev-fallback/fallback-ui/*.json  (development-only fallbacks)
  Served via /api/ui/:pageKey using dynamic path resolution in assessment-config.
  Usage:
    pwsh -NoProfile -File scripts/guard-public-ui-json.ps1
  Integrate in CI before tests/build to prevent regressions.
#>

param(
  [switch]$Quiet
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path | Split-Path -Parent
$publicApp = Join-Path $root 'app/public/app'

if (-not (Test-Path $publicApp)) {
  if (-not $Quiet) { Write-Host "[guard] public/app path not found: $publicApp" }
  exit 0
}

# Patterns considered disallowed (legacy UI definition artifacts)
$patterns = @('*.ui.json')
$offenders = @()
foreach ($pattern in $patterns) {
  $offenders += Get-ChildItem -Path $publicApp -Recurse -Filter $pattern -ErrorAction SilentlyContinue | Where-Object { $_.FullName -notmatch 'public\\app\\legacy-ui\\' }
}

if ($offenders.Count -eq 0) {
  if (-not $Quiet) { Write-Host '[guard] OK: No disallowed public UI definition files found.' }
  exit 0
}

Write-Host 'ERROR: Disallowed UI definition files detected under public/app:' -ForegroundColor Red
$offenders | ForEach-Object { Write-Host "  - $($_.FullName)" -ForegroundColor Red }
Write-Host 'Move these definitions into config/assessment-types/<type>/ui (or assessment-common/ui) and delete the public copies.' -ForegroundColor Yellow
exit 1
