<#
.SYNOPSIS
  Verify live GitHub config against baseline (#449). Exit 1 on material drift.

.PARAMETER BaselinePath
  Path to baseline YAML.
#>
[CmdletBinding()]
param(
  [string]$BaselinePath = '.github/github-configuration-baseline.yml',
  [string]$Owner = '',
  [string]$Repo = ''
)

$ErrorActionPreference = 'Stop'
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'gh CLI required' }

function Test-CodeownersCoverage {
  param(
    [string]$Path
  )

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

  $content = Get-Content -LiteralPath $Path -Raw
  foreach ($requiredPath in $requiredPaths) {
    $escapedPath = [regex]::Escape($requiredPath)
    if ($content -notmatch "(?m)^$escapedPath\s+@.+$") {
      return "CODEOWNERS missing explicit owner entry for $requiredPath"
    }
  }

  return $null
}

if (-not $Owner -or -not $Repo) {
  $slug = gh repo view --json nameWithOwner -q .nameWithOwner
  $parts = $slug -split '/'
  if (-not $Owner) { $Owner = $parts[0] }
  if (-not $Repo) { $Repo = $parts[1] }
}

$drift = New-Object System.Collections.Generic.List[string]

try {
  $bp = gh api "repos/$Owner/$Repo/branches/master/protection" | ConvertFrom-Json
} catch {
  $drift.Add('master branch protection missing or inaccessible')
  $bp = $null
}

if ($bp) {
  $rc = $bp.required_pull_request_reviews.required_approving_review_count
  if ($rc -lt 1) { $drift.Add("reviews required_approving_review_count=$rc (want >=1)") }
  if (-not $bp.required_pull_request_reviews.require_code_owner_reviews) {
    $drift.Add('require_code_owner_reviews=false (want true)')
  }
  if (-not $bp.enforce_admins.enabled) { $drift.Add('enforce_admins=false (want true)') }
  if ($bp.allow_force_pushes.enabled) { $drift.Add('allow_force_pushes=true (want false)') }
  if ($bp.allow_deletions.enabled) { $drift.Add('allow_deletions=true (want false)') }
  try {
    $sc = gh api "repos/$Owner/$Repo/branches/master/protection/required_status_checks" | ConvertFrom-Json
    if (-not $sc.contexts -or $sc.contexts.Count -eq 0) {
      $drift.Add('required_status_checks contexts empty')
    } else {
      Write-Host ("status checks: " + ($sc.contexts -join ', ')) -ForegroundColor DarkGray
    }
  } catch {
    $drift.Add('required_status_checks not enabled')
  }
}

$prod = $null
try {
  $prod = gh api "repos/$Owner/$Repo/environments/prod" | ConvertFrom-Json
} catch {
  $drift.Add('environment prod missing')
}

if ($prod) {
  if (-not $prod.deployment_branch_policy.protected_branches) {
    $drift.Add('prod deployment_branch_policy.protected_branches != true')
  }

  if ($null -eq $prod.reviewers -or $prod.reviewers.Count -lt 1) {
    $drift.Add('prod reviewers missing (want >=1 required reviewer)')
  }

  $canAdminsBypass = $prod.PSObject.Properties['can_admins_bypass']
  if (-not $canAdminsBypass -or $canAdminsBypass.Value -ne $false) {
    $drift.Add('prod can_admins_bypass != false')
  }
}

try {
  $actionsPerms = gh api "repos/$Owner/$Repo/actions/permissions" | ConvertFrom-Json
  if ($actionsPerms.allowed_actions -eq 'all') {
    Write-Host 'ADVISORY: actions/permissions allowed_actions=all (target: selected, see #745).' -ForegroundColor Yellow
    Write-Host '  This is a human-approval-gated change, not treated as failing drift.' -ForegroundColor Yellow
    Write-Host '  Preview: pwsh -File scripts/configure-github-actions-policy.ps1' -ForegroundColor Yellow
  } elseif ($actionsPerms.allowed_actions -eq 'selected') {
    $selected = gh api "repos/$Owner/$Repo/actions/permissions/selected-actions" | ConvertFrom-Json
    $baselinePatterns = @(Get-Content -Path $BaselinePath | Where-Object { $_ -match '^\s{6}-\s*(\S+)' } | ForEach-Object { ($_ -replace '^\s{6}-\s*', '').Trim() })
    $missing = $baselinePatterns | Where-Object { $selected.patterns_allowed -notcontains $_ }
    $extra = @($selected.patterns_allowed) | Where-Object { $baselinePatterns -notcontains $_ }
    if ($missing.Count -gt 0) { $drift.Add("selected-actions missing baseline pattern(s): $($missing -join ', ')") }
    if ($extra.Count -gt 0) { $drift.Add("selected-actions has non-baseline pattern(s): $($extra -join ', ')") }
    if (-not $selected.github_owned_allowed) { $drift.Add('selected-actions github_owned_allowed=false (want true)') }
  }
} catch {
  Write-Host 'ADVISORY: could not read actions/permissions (insufficient scope or API error)' -ForegroundColor Yellow
}

if (-not (Test-Path '.github/CODEOWNERS')) {
  $drift.Add('CODEOWNERS missing')
} else {
  $coverageDrift = Test-CodeownersCoverage -Path '.github/CODEOWNERS'
  if ($coverageDrift) {
    $drift.Add($coverageDrift)
  }
}

Write-Host "Verified $Owner/$Repo against $BaselinePath" -ForegroundColor Cyan
if ($drift.Count -eq 0) {
  Write-Host 'OK — no material drift vs target baseline.' -ForegroundColor Green
  exit 0
}

Write-Host 'DRIFT:' -ForegroundColor Red
$drift | ForEach-Object { Write-Host " - $_" -ForegroundColor Red }
Write-Host 'Apply: pwsh -File scripts/configure-github-branch-protection.ps1' -ForegroundColor Yellow
Write-Host 'Apply: pwsh -File scripts/configure-github-environments.ps1 -ProdReviewerLogins @(''<prod-approver-login>'')' -ForegroundColor Yellow
exit 1
