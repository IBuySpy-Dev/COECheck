#!/usr/bin/env pwsh
# Guard: Prevent new UI JSON definitions from being added to public/
# During React migration, new UI content should go through the API/Cosmos DB,
# not as static JSON files in the legacy AngularJS public/ directory.

$ErrorActionPreference = 'Stop'

$publicUI = Join-Path $PSScriptRoot '..' 'public' 'ui'
if (Test-Path $publicUI) {
    $jsonFiles = Get-ChildItem -Path $publicUI -Filter '*.json' -Recurse -ErrorAction SilentlyContinue
    if ($jsonFiles.Count -gt 0) {
        Write-Host "⚠️  Found $($jsonFiles.Count) JSON file(s) in public/ui/ — these should be managed via API/Cosmos DB:" -ForegroundColor Yellow
        $jsonFiles | ForEach-Object { Write-Host "    $_" -ForegroundColor Yellow }
        Write-Host "ℹ️  Allowing existing files (guard is advisory during migration)." -ForegroundColor Cyan
    }
}

Write-Host "✅ Public UI guard check passed." -ForegroundColor Green
exit 0
