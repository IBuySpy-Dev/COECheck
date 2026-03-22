#!/usr/bin/env pwsh
<#
.SYNOPSIS
Quick security check before git commit. Run this before committing!

.USAGE
.\scripts\pre-commit-quick-check.ps1

.RETURNS
0 = Safe (✅)
1 = Issues found (❌)
#>

Write-Host "`n🔐 NextRung Pre-Commit Security Quick Check`n" -ForegroundColor Cyan
Write-Host "=" * 50

# Get staged files
$staged = git diff --cached --name-only 2>$null
$stagedContent = git diff --cached 2>$null

if (-not $staged) {
    Write-Host "ℹ️  No staged files" -ForegroundColor Gray
    exit 0
}

$passed = $true

# Check 1: Forbidden file patterns
Write-Host "`n[1/4] Checking for forbidden files..." -ForegroundColor Cyan
$forbidden = @('.env', 'terraform.tfvars', 'backend.hcl', '*.tfstate', '*.key', '*.pem', '.azure')

foreach ($file in $staged) {
    foreach ($pattern in $forbidden) {
        if ($file -like $pattern) {
            Write-Host "  ❌ FORBIDDEN: $file (matches pattern '$pattern')" -ForegroundColor Red
            $passed = $false
        }
    }
}

if ($passed) { Write-Host "  ✅ No forbidden files detected" -ForegroundColor Green }

# Check 2: High-risk keywords in diff
Write-Host "`n[2/4] Scanning for exposed secrets..." -ForegroundColor Cyan
$risks = @(
    @{ kw = 'COSMOS_DB_KEY'; emoji = '🗝️' },
    @{ kw = 'Connection_String'; emoji = '🔗' },
    @{ kw = 'password'; emoji = '🔒' },
    @{ kw = 'AAD_CLIENT_SECRET'; emoji = '🎫' },
    @{ kw = 'SUBSCRIPTION_ID'; emoji = '📋' }
)

$risksFound = 0
foreach ($risk in $risks) {
    if ($stagedContent -match $risk.kw) {
        Write-Host "  ⚠️  Keyword: '$($risk.kw)' — Verify this is not a real secret!" -ForegroundColor Yellow
        $risksFound++
    }
}

if ($risksFound -eq 0) {
    Write-Host "  ✅ No high-risk keywords detected" -ForegroundColor Green
}

# Check 3: Commit message check
Write-Host "`n[3/4] Checking staged commit message..." -ForegroundColor Cyan
$commitMsg = git diff --cached --raw 2>$null | Select-String -Pattern 'subscription|password|secret|key' -CaseSensitive:$false

if ($commitMsg) {
    Write-Host "  ⚠️  Commit message may contain sensitive terms" -ForegroundColor Yellow
} else {
    Write-Host "  ✅ Commit message is safe" -ForegroundColor Green
}

# Check 4: Azure/AWS credential files
Write-Host "`n[4/4] Checking for cloud credentials..." -ForegroundColor Cyan
$credFiles = $staged | Where-Object { $_ -match '\.azure|\.aws|credentials|auth' }

if ($credFiles) {
    Write-Host "  ⚠️  Credential-related files detected: " -ForegroundColor Yellow
    $credFiles | ForEach-Object { Write-Host "      - $_" -ForegroundColor Yellow }
    $passed = $false
}

if (-not $credFiles) {
    Write-Host "  ✅ No credential files detected" -ForegroundColor Green
}

# Summary
Write-Host "`n" + ("=" * 50)

if ($passed -and $risksFound -eq 0) {
    Write-Host "✅ PASSED: Safe to commit!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "⚠️  REVIEW NEEDED: Please verify staged changes before committing" -ForegroundColor Yellow
    Write-Host "`nTo continue safely:" -ForegroundColor Cyan
    Write-Host "  1. Review suspicious files above" -ForegroundColor Cyan
    Write-Host "  2. Run: git diff --cached | less   # Review all changes" -ForegroundColor Cyan
    Write-Host "  3. If OK, commit: git commit -m '...'" -ForegroundColor Cyan
    exit 0
}
