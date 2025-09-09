# Quick Cleanup Script - Only the safest files
# Removes only the most obvious test/debug files with minimal risk
# Run from repository root: .\scripts\quick-cleanup.ps1

param(
    [switch]$WhatIf
)

$RepoRoot = Split-Path -Parent $PSScriptRoot

Write-Host "🧹 Quick COECheck Cleanup - Safe Files Only" -ForegroundColor Cyan

if ($WhatIf) {
    Write-Host "🔍 WHATIF MODE: Showing what would be removed" -ForegroundColor Yellow
}
else {
    Write-Host "⚠️  This will remove obvious test/debug files. Continue? (Y/n): " -ForegroundColor Yellow -NoNewline
    $response = Read-Host
    if ($response -eq 'n' -or $response -eq 'N') {
        Write-Host "❌ Cancelled" -ForegroundColor Red
        exit
    }
}

# Only the most obvious test files
$SafeToRemove = @(
    "app/bootstrap-test.html",
    "app/debug-test.html", 
    "app/debug-ui-api.html",
    "app/test-api.js",
    "app/proxy-test.js",
    "app/public/msal-test.html",
    "app/public/msal-debug-auth.html",
    "app/public/debug-rbac.html"
)

$totalRemoved = 0
$totalSize = 0

foreach ($file in $SafeToRemove) {
    $fullPath = Join-Path $RepoRoot $file
    if (Test-Path $fullPath) {
        $size = (Get-Item $fullPath).Length
        $sizeStr = if ($size -gt 1KB) { "{0:F1} KB" -f ($size / 1KB) } else { "$size bytes" }
        
        if ($WhatIf) {
            Write-Host "  Would remove: $file ($sizeStr)" -ForegroundColor Yellow
        }
        else {
            Remove-Item $fullPath -Force
            Write-Host "  ✅ Removed: $file ($sizeStr)" -ForegroundColor Green
            $totalRemoved++
            $totalSize += $size
        }
    }
}

# Clean .temp directory
$tempPath = Join-Path $RepoRoot ".temp"
if (Test-Path $tempPath) {
    if ($WhatIf) {
        Write-Host "  Would remove: .temp directory" -ForegroundColor Yellow
    }
    else {
        Remove-Item $tempPath -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "  ✅ Cleaned .temp directory" -ForegroundColor Green
    }
}

if (-not $WhatIf) {
    $sizeStr = if ($totalSize -gt 1KB) { "{0:F1} KB" -f ($totalSize / 1KB) } else { "$totalSize bytes" }
    Write-Host "`n🎉 Removed $totalRemoved files, freed $sizeStr" -ForegroundColor Green
    Write-Host "💡 Run the full cleanup script for more thorough cleaning" -ForegroundColor Cyan
}
