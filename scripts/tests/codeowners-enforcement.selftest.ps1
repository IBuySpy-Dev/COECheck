#Requires -Version 5.1
<#
.SYNOPSIS
  Self-test for CODEOWNERS review enforcement repository config. Issue #744.
#>
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$script:Failures = 0
$repoRoot = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$baselinePath = Join-Path $repoRoot '.github\github-configuration-baseline.yml'
$codeownersPath = Join-Path $repoRoot '.github\CODEOWNERS'
$bootstrapPath = Join-Path $repoRoot 'scripts\bootstrap-github-master-ruleset.ps1'
$configurePath = Join-Path $repoRoot 'scripts\configure-github-branch-protection.ps1'

function Assert-Match {
    param(
        [string]$Content,
        [string]$Pattern,
        [string]$Name
    )

    if ($Content -match $Pattern) {
        Write-Host "PASS  $Name" -ForegroundColor Green
    }
    else {
        Write-Host "FAIL  $Name" -ForegroundColor Red
        $script:Failures++
    }
}

$baseline = Get-Content -LiteralPath $baselinePath -Raw
Assert-Match -Content $baseline -Pattern 'required_approving_review_count:\s*1\b' -Name 'baseline requires one approving review'
Assert-Match -Content $baseline -Pattern 'require_code_owner_reviews:\s*true\b' -Name 'baseline enables CODEOWNERS review enforcement'

$bootstrap = Get-Content -LiteralPath $bootstrapPath -Raw
Assert-Match -Content $bootstrap -Pattern 'required_approving_review_count\s*=\s*1\b' -Name 'bootstrap ruleset requires one approving review'
Assert-Match -Content $bootstrap -Pattern 'require_code_owner_review\s*=\s*\$true\b' -Name 'bootstrap ruleset enables CODEOWNERS review enforcement'

$configure = Get-Content -LiteralPath $configurePath -Raw
Assert-Match -Content $configure -Pattern 'required_approving_review_count\s*=\s*1\b' -Name 'branch protection apply script requires one approving review'
Assert-Match -Content $configure -Pattern 'require_code_owner_reviews\s*=\s*\$true\b' -Name 'branch protection apply script enables CODEOWNERS review enforcement'

$codeowners = Get-Content -LiteralPath $codeownersPath -Raw
$requiredPaths = @(
    '/.github/workflows/',
    '/.github/instructions/',
    '/iac/',
    '/app/middleware/',
    '/app/config/auth.js',
    '/app/config/msal-auth.js',
    '/app/client/src/auth/',
    '/docs/guardrails/'
)
foreach ($path in $requiredPaths) {
    $escapedPath = [regex]::Escape($path)
    Assert-Match -Content $codeowners -Pattern "(?m)^$escapedPath\s+@.+$" -Name "CODEOWNERS covers $path"
}

if ($script:Failures -gt 0) {
    Write-Host "`n$script:Failures test(s) failed" -ForegroundColor Red
    exit 1
}

Write-Host "`nAll CODEOWNERS enforcement self-tests passed" -ForegroundColor Green
exit 0
