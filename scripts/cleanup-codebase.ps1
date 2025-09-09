# COECheck Codebase Cleanup Script
# Removes low-risk test, debug, and temporary files to clean up the repository
# Run from repository root: .\scripts\cleanup-codebase.ps1

param(
    [switch]$WhatIf,
    [switch]$Verbose,
    [switch]$Force
)

# Set error action and verbose preference
$ErrorActionPreference = "Stop"
if ($Verbose) { $VerbosePreference = "Continue" }

# Get the repository root directory
$RepoRoot = Split-Path -Parent $PSScriptRoot
$AppRoot = Join-Path $RepoRoot "app"

Write-Host "🧹 COECheck Codebase Cleanup Script" -ForegroundColor Cyan
Write-Host "Repository: $RepoRoot" -ForegroundColor Gray
Write-Host "App Directory: $AppRoot" -ForegroundColor Gray

if ($WhatIf) {
    Write-Host "🔍 WHATIF MODE: No files will be deleted, only showing what would be removed" -ForegroundColor Yellow
}

# Function to safely remove files with logging
function Remove-FilesSafely {
    param(
        [string[]]$FilePaths,
        [string]$Category
    )
    
    Write-Host "`n📁 $Category" -ForegroundColor Green
    
    $removedCount = 0
    $totalSize = 0
    
    foreach ($filePath in $FilePaths) {
        $fullPath = Join-Path $AppRoot $filePath
        
        if (Test-Path $fullPath) {
            $fileInfo = Get-Item $fullPath
            $size = if ($fileInfo.PSIsContainer) { 
                (Get-ChildItem $fullPath -Recurse | Measure-Object -Property Length -Sum).Sum 
            }
            else { 
                $fileInfo.Length 
            }
            
            $sizeStr = if ($size -gt 1MB) { 
                "{0:F1} MB" -f ($size / 1MB) 
            }
            elseif ($size -gt 1KB) { 
                "{0:F1} KB" -f ($size / 1KB) 
            }
            else { 
                "$size bytes" 
            }
            
            if ($WhatIf) {
                Write-Host "  Would remove: $filePath ($sizeStr)" -ForegroundColor Yellow
            }
            else {
                try {
                    if ($fileInfo.PSIsContainer) {
                        Remove-Item $fullPath -Recurse -Force
                        Write-Host "  ✅ Removed directory: $filePath ($sizeStr)" -ForegroundColor Green
                    }
                    else {
                        Remove-Item $fullPath -Force
                        Write-Host "  ✅ Removed file: $filePath ($sizeStr)" -ForegroundColor Green
                    }
                    $removedCount++
                    $totalSize += $size
                }
                catch {
                    Write-Host "  ❌ Failed to remove: $filePath - $($_.Exception.Message)" -ForegroundColor Red
                }
            }
        }
        else {
            Write-Verbose "  ⚠️  File not found: $filePath"
        }
    }
    
    if (-not $WhatIf -and $removedCount -gt 0) {
        $totalSizeStr = if ($totalSize -gt 1MB) { 
            "{0:F1} MB" -f ($totalSize / 1MB) 
        }
        elseif ($totalSize -gt 1KB) { 
            "{0:F1} KB" -f ($totalSize / 1KB) 
        }
        else { 
            "$totalSize bytes" 
        }
        Write-Host "  📊 Removed $removedCount items, freed $totalSizeStr" -ForegroundColor Magenta
    }
}

# Define file categories for cleanup
$TestDebugFiles = @(
    # App root test/debug files
    "bootstrap-test.html",
    "debug-test.html", 
    "debug-ui-api.html",
    "main-app-no-msal-test.html",
    "basic.test.js",
    "test-api.js",
    "test-auth-api.js",
    "simple-e2e-test.js",
    "proxy-test.js"
)

$PublicTestFiles = @(
    # Public directory test/debug files
    "public/debug-rbac.html",
    "public/msal-debug-auth.html",
    "public/msal-local-test.html",
    "public/msal-obo-test.html", 
    "public/msal-rbac-test.html",
    "public/msal-test.html",
    "public/msal-working-test.html",
    "public/get-token.html",
    "public/js/debug-rbac.js"
)

$RedundantConfigs = @(
    # Keep only the main Jest config
    "jest.absolute.config.js",
    "jest.simple.config.js"
)

$TempDirectories = @(
    # Temporary directories that can be safely removed
    ".temp/artifacts",
    ".temp/logs"
)

# Ask for confirmation unless Force is specified
if (-not $Force -and -not $WhatIf) {
    Write-Host "`n⚠️  This will permanently delete test, debug, and temporary files." -ForegroundColor Yellow
    Write-Host "   Files to be removed:" -ForegroundColor Yellow
    Write-Host "   - Test and debug HTML/JS files: $($TestDebugFiles.Count + $PublicTestFiles.Count) files" -ForegroundColor Yellow
    Write-Host "   - Redundant configuration files: $($RedundantConfigs.Count) files" -ForegroundColor Yellow
    Write-Host "   - Temporary directories: $($TempDirectories.Count) directories" -ForegroundColor Yellow
    
    $confirmation = Read-Host "`nDo you want to continue? (y/N)"
    if ($confirmation -ne 'y' -and $confirmation -ne 'Y') {
        Write-Host "❌ Cleanup cancelled by user" -ForegroundColor Red
        exit 0
    }
}

# Perform cleanup
Write-Host "`n🚀 Starting cleanup process..." -ForegroundColor Cyan

# Clean up test and debug files
Remove-FilesSafely -FilePaths $TestDebugFiles -Category "App Root Test/Debug Files"
Remove-FilesSafely -FilePaths $PublicTestFiles -Category "Public Directory Test/Debug Files"
Remove-FilesSafely -FilePaths $RedundantConfigs -Category "Redundant Configuration Files"

# Clean up temporary directories
if ($TempDirectories.Count -gt 0) {
    Write-Host "`n📁 Temporary Directories" -ForegroundColor Green
    foreach ($tempDir in $TempDirectories) {
        $fullPath = Join-Path $RepoRoot $tempDir
        if (Test-Path $fullPath) {
            $size = (Get-ChildItem $fullPath -Recurse -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
            $sizeStr = if ($size -gt 1MB) { 
                "{0:F1} MB" -f ($size / 1MB) 
            }
            elseif ($size -gt 1KB) { 
                "{0:F1} KB" -f ($size / 1KB) 
            }
            else { 
                "$size bytes" 
            }
            
            if ($WhatIf) {
                Write-Host "  Would remove: $tempDir ($sizeStr)" -ForegroundColor Yellow
            }
            else {
                try {
                    Remove-Item $fullPath -Recurse -Force
                    Write-Host "  ✅ Removed directory: $tempDir ($sizeStr)" -ForegroundColor Green
                }
                catch {
                    Write-Host "  ❌ Failed to remove: $tempDir - $($_.Exception.Message)" -ForegroundColor Red
                }
            }
        }
    }
}

# Update .gitignore to prevent these files from being added back
$GitIgnorePath = Join-Path $RepoRoot ".gitignore"
$GitIgnoreAdditions = @(
    "",
    "# Test and debug files (added by cleanup script)",
    "*test*.html",
    "*debug*.html", 
    "app/test-*.js",
    "app/*test.js",
    "app/proxy-test.js",
    "app/simple-e2e-test.js",
    "public/msal-*.html",
    "public/debug-*.html",
    "public/get-token.html",
    "public/js/debug-*.js"
)

if (-not $WhatIf) {
    Write-Host "`n📝 Updating .gitignore..." -ForegroundColor Cyan
    
    if (Test-Path $GitIgnorePath) {
        $currentGitIgnore = Get-Content $GitIgnorePath -Raw
        $newEntries = $GitIgnoreAdditions | Where-Object { 
            $_ -and $currentGitIgnore -notmatch [regex]::Escape($_)
        }
        
        if ($newEntries.Count -gt 0) {
            Add-Content $GitIgnorePath $newEntries
            Write-Host "  ✅ Added $($newEntries.Count) patterns to .gitignore" -ForegroundColor Green
        }
        else {
            Write-Host "  ℹ️  .gitignore already contains these patterns" -ForegroundColor Blue
        }
    }
}

# Summary
Write-Host "`n🎉 Cleanup completed!" -ForegroundColor Green

if ($WhatIf) {
    Write-Host "📋 This was a dry run. Use -Force to actually perform the cleanup." -ForegroundColor Yellow
}
else {
    Write-Host "📋 Summary:" -ForegroundColor Cyan
    Write-Host "  - Removed test and debug files from app root and public directory" -ForegroundColor White
    Write-Host "  - Cleaned up redundant configuration files" -ForegroundColor White
    Write-Host "  - Removed temporary directories" -ForegroundColor White
    Write-Host "  - Updated .gitignore to prevent these files from being re-added" -ForegroundColor White
    
    Write-Host "`n💡 Next steps:" -ForegroundColor Cyan
    Write-Host "  1. Run 'git status' to see what was removed" -ForegroundColor White
    Write-Host "  2. Commit the changes: git add . && git commit -m 'chore: cleanup test and debug files'" -ForegroundColor White
    Write-Host "  3. Consider running tests to ensure nothing important was removed" -ForegroundColor White
}

Write-Host "`n✨ Cleanup script finished!" -ForegroundColor Magenta
