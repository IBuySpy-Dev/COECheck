#!/usr/bin/env pwsh
<#
.SYNOPSIS
Pre-commit hook to detect secrets before they are committed.

.USAGE
Manual run: .\scripts\pre-commit-secrets-check.ps1
Git hook setup: Copy this script to .git\hooks\pre-commit

.EXIT CODES
0 = No secrets found (safe to commit)
1 = Secrets detected (ABORT COMMIT)
#>

param([switch]$Verbose = $false)

$ErrorActionPreference = 'Stop'
Write-Host "Checking for secrets in staged files..." -ForegroundColor Cyan

# Patterns that should NEVER be staged
$forbiddenPatterns = @(
    '.env',
    'terraform.tfvars',
    'backend.hcl',
    '*.tfstate',
    'secrets.json',
    'local.settings.json'
)

# Keywords that are red flags (unless in comments/examples)
$dangerousKeywords = @(
    'COSMOS_DB_KEY',
    'CONNECTION_STRING',
    'CLIENT_SECRET',
    'password',
    'api_key'
)

$stagedFiles = @(git diff --cached --name-only 2>$null)

if (-not $stagedFiles) {
    Write-Host "No staged files." -ForegroundColor Gray
    exit 0
}

$secretsFound = $false

# Check 1: Forbidden file patterns
Write-Verbose "Checking for forbidden files..."
foreach ($file in $stagedFiles) {
    foreach ($pattern in $forbiddenPatterns) {
        if ($file -like $pattern) {
            Write-Host "BLOCKED: $file (forbidden file)" -ForegroundColor Red
            $secretsFound = $true
        }
    }
}

# Check 2: Dangerous keywords in staged content
Write-Verbose "Scanning for dangerous keywords..."
$diff = git diff --cached 2>$null
foreach ($keyword in $dangerousKeywords) {
    if ($diff -match $keyword) {
        # Exclude if it's in a comment or example file
        if (-not ($diff -match "^#.*$keyword" -or $diff -match "example")) {
            Write-Host "WARNING: Found keyword '$keyword' in staged changes" -ForegroundColor Yellow
            Write-Host "  Review to ensure it is not a real secret" -ForegroundColor Yellow
        }
    }
}

if ($secretsFound) {
    Write-Host "`nABORT COMMIT - Secrets detected" -ForegroundColor Red
    exit 1
}

Write-Host "OK: No secrets detected" -ForegroundColor Green
exit 0
