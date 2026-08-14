<#
.SYNOPSIS
  Ensure GitHub Environments exist and apply deployment-lane protection (#442).

.DESCRIPTION
  Creates/updates dev, staging, prod, copilot environments.
  - prod: deployment branch policy = protected branches only (master under rulesets)
  - prod: required reviewers must be supplied and admin bypass is disabled
  - staging: optional protected-branch policy
  - dev/copilot: no branch restriction (fast path)
  Prod wait timer is optional.

.PARAMETER Owner
  GitHub owner (default: current repo owner).

.PARAMETER Repo
  Repository name (default: current repo).

.PARAMETER ProdReviewerLogins
  GitHub user logins required to approve prod deployments.

.PARAMETER ProdWaitMinutes
  Wait timer for prod (0–43200). Default 0.

.PARAMETER ProtectStagingBranches
  If set, staging also requires protected-branch deployments.

.PARAMETER DryRun
  Print planned API payloads without writing.

.EXAMPLE
  pwsh -File scripts/configure-github-environments.ps1 -ProdReviewerLogins @('maintainer') -DryRun

.EXAMPLE
  pwsh -File scripts/configure-github-environments.ps1 -ProdReviewerLogins @('maintainer') -ProdWaitMinutes 5
#>

[CmdletBinding()]
param(
  [string]$Owner = '',
  [string]$Repo = '',
  [string[]]$ProdReviewerLogins = @(),
  [ValidateRange(0, 43200)][int]$ProdWaitMinutes = 0,
  [switch]$ProtectStagingBranches,
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  throw 'GitHub CLI (gh) is required.'
}

if (-not $Owner -or -not $Repo) {
  $slug = gh repo view --json nameWithOwner -q .nameWithOwner
  $parts = $slug -split '/'
  if (-not $Owner) { $Owner = $parts[0] }
  if (-not $Repo) { $Repo = $parts[1] }
}

$normalizedProdReviewers = @(
  $ProdReviewerLogins |
    Where-Object { -not [string]::IsNullOrWhiteSpace($_) } |
    ForEach-Object { $_.Trim() } |
    Select-Object -Unique
)
if ($normalizedProdReviewers.Count -lt 1) {
  throw 'Prod reviewers are required. Supply at least one -ProdReviewerLogins value before configuring the prod environment.'
}

function Get-UserId {
  param([string]$Login)
  $id = gh api "users/$Login" --jq .id
  if (-not $id) { throw "Could not resolve user id for login '$Login'" }
  return [int]$id
}

function Set-Environment {
  param(
    [string]$Name,
    [hashtable]$Body
  )
  $json = $Body | ConvertTo-Json -Depth 6 -Compress
  Write-Host "Environment '$Name' => $json" -ForegroundColor Cyan
  if ($DryRun) {
    Write-Host "[DRY-RUN] Would PUT repos/$Owner/$Repo/environments/$Name" -ForegroundColor Yellow
    return
  }
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ("env-$Name-$([guid]::NewGuid()).json")
  try {
    Set-Content -Path $tmp -Value $json -Encoding utf8NoBOM
    gh api --method PUT "repos/$Owner/$Repo/environments/$Name" --input $tmp | Out-Null
    Write-Host "OK: upserted environment $Name" -ForegroundColor Green
  } finally {
    if (Test-Path $tmp) { Remove-Item $tmp -Force -ErrorAction SilentlyContinue }
  }
}

Write-Host "Configuring GitHub environments for $Owner/$Repo (#442)" -ForegroundColor Blue
if ($DryRun) { Write-Host 'DRY-RUN' -ForegroundColor Yellow }

# dev — fast path
Set-Environment -Name 'dev' -Body @{
  wait_timer                   = 0
  prevent_self_review          = $false
  reviewers                    = @()
  deployment_branch_policy     = $null
}

# copilot — automation
Set-Environment -Name 'copilot' -Body @{
  wait_timer               = 0
  prevent_self_review      = $false
  reviewers                = @()
  deployment_branch_policy = $null
}

# staging
$stagingBody = @{
  wait_timer          = 0
  prevent_self_review = $false
  reviewers           = @()
}
if ($ProtectStagingBranches) {
  $stagingBody.deployment_branch_policy = @{
    protected_branches     = $true
    custom_branch_policies = $false
  }
} else {
  $stagingBody.deployment_branch_policy = $null
}
Set-Environment -Name 'staging' -Body $stagingBody

# prod — protected branches + optional reviewers
$reviewers = @()
foreach ($login in $normalizedProdReviewers) {
  $uid = Get-UserId -Login $login
  $reviewers += @{ type = 'User'; id = $uid }
}

$prodBody = @{
  wait_timer               = $ProdWaitMinutes
  prevent_self_review      = $false
  reviewers                = $reviewers
  can_admins_bypass        = $false
  deployment_branch_policy = @{
    protected_branches     = $true
    custom_branch_policies = $false
  }
}
Set-Environment -Name 'prod' -Body $prodBody

Write-Host ''
Write-Host "Done. Verify: gh api repos/$Owner/$Repo/environments"
Write-Host 'Docs: docs/operations/DEPLOYMENT_LANES.md and docs/deployment/INFRASTRUCTURE_DEPLOYMENT_RUNBOOK.md'
