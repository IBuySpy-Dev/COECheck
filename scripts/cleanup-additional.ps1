#!/usr/bin/env powershell
# Additional Cleanup Script for Milepost
# Removes redundant scripts and fixes hardcoded paths

param(
    [switch]$DryRun = $false,
    [switch]$FixPaths = $false
)

$repoRoot = Split-Path -Parent $PSScriptRoot

Write-Host "🧹 Milepost Additional Cleanup" -ForegroundColor Green
Write-Host "Repository: $repoRoot" -ForegroundColor Cyan

if ($DryRun) {
    Write-Host "🔍 DRY RUN MODE - No files will be deleted" -ForegroundColor Yellow
}

# Files to remove (redundant/outdated scripts)
$filesToRemove = @(
    "app\jwt-monitor-simple.ps1",
    "app\monitor-jwt.ps1", 
    "scripts\cleanup-debug-files.ps1",
    "app\public\css\debug-rbac.css"
)

# Scripts with hardcoded paths to fix
$scriptsToFix = @(
    "scripts\cleanup-debug-files.ps1",
    "iac\TF\scripts\generate-env-from-terraform.ps1"
)

Write-Host ""
Write-Host "📋 Analysis Results:" -ForegroundColor White

# Show files to be removed
Write-Host "🗑️  Files to remove:" -ForegroundColor Red
$totalSize = 0
foreach ($file in $filesToRemove) {
    $fullPath = Join-Path $repoRoot $file
    if (Test-Path $fullPath) {
        $size = (Get-Item $fullPath).Length
        $totalSize += $size
        Write-Host "   ✓ $file ($([math]::Round($size/1KB, 1))KB)" -ForegroundColor White
    }
    else {
        Write-Host "   - $file (not found)" -ForegroundColor Gray
    }
}
Write-Host "   Total size: $([math]::Round($totalSize/1KB, 1))KB" -ForegroundColor Cyan

# Show scripts with path issues
if ($scriptsToFix.Count -gt 0) {
    Write-Host ""
    Write-Host "🔧 Scripts with hardcoded paths:" -ForegroundColor Yellow
    foreach ($script in $scriptsToFix) {
        $fullPath = Join-Path $repoRoot $script
        if (Test-Path $fullPath) {
            Write-Host "   ⚠️  $script" -ForegroundColor White
        }
    }
}

if (-not $DryRun) {
    Write-Host ""
    $confirm = Read-Host "Continue with cleanup? (y/N)"
    if ($confirm -ne 'y' -and $confirm -ne 'Y') {
        Write-Host "❌ Cleanup cancelled" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "🚀 Starting cleanup..." -ForegroundColor Green

# Remove redundant files
$removedCount = 0
foreach ($file in $filesToRemove) {
    $fullPath = Join-Path $repoRoot $file
    if (Test-Path $fullPath) {
        if (-not $DryRun) {
            try {
                Remove-Item $fullPath -Force
                Write-Host "   ✅ Removed: $file" -ForegroundColor Green
                $removedCount++
            }
            catch {
                Write-Host "   ❌ Failed to remove: $file - $($_.Exception.Message)" -ForegroundColor Red
            }
        }
        else {
            Write-Host "   🔍 Would remove: $file" -ForegroundColor Yellow
            $removedCount++
        }
    }
}

# Fix hardcoded paths
if ($FixPaths -and $scriptsToFix.Count -gt 0) {
    Write-Host ""
    Write-Host "🔧 Fixing hardcoded paths..." -ForegroundColor Yellow
    
    foreach ($script in $scriptsToFix) {
        $fullPath = Join-Path $repoRoot $script
        if (Test-Path $fullPath) {
            if (-not $DryRun) {
                try {
                    $content = Get-Content $fullPath -Raw
                    $newContent = $content -replace 'f:\\Git\\COECheck', $repoRoot.Replace('\', '\\')
                    Set-Content $fullPath $newContent -NoNewline
                    Write-Host "   ✅ Fixed paths in: $script" -ForegroundColor Green
                }
                catch {
                    Write-Host "   ❌ Failed to fix: $script - $($_.Exception.Message)" -ForegroundColor Red
                }
            }
            else {
                Write-Host "   🔍 Would fix paths in: $script" -ForegroundColor Yellow
            }
        }
    }
}

Write-Host ""
Write-Host "✨ Cleanup Summary:" -ForegroundColor Green
Write-Host "   📁 Files processed: $removedCount" -ForegroundColor White
Write-Host "   💾 Space saved: ~$([math]::Round($totalSize/1KB, 1))KB" -ForegroundColor White

if ($FixPaths) {
    Write-Host "   🔧 Paths fixed in scripts" -ForegroundColor White
}

Write-Host ""
Write-Host "💡 Next steps:" -ForegroundColor Yellow
Write-Host "   1. Review changes: git status" -ForegroundColor White
Write-Host "   2. Commit changes: git add . && git commit -m 'chore: cleanup redundant scripts'" -ForegroundColor White

if (-not $FixPaths -and $scriptsToFix.Count -gt 0) {
    Write-Host ""
    Write-Host "⚠️  Note: Run with -FixPaths to fix hardcoded path issues" -ForegroundColor Yellow
}
