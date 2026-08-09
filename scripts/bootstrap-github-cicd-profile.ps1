<#
.SYNOPSIS
  Configure GitHub CI/CD profile for solo dev or team workflows.

.DESCRIPTION
  Sets up GitHub repository branch protection, auto-merge, and related CI/CD
  configurations based on the selected development profile.

  Profiles:
  - solo-dev: No approval gates, auto-merge on CI pass, fast feedback loop
  - team: Approval gates, merge queue, standard governance
  - minimal: Status checks only, no auto-merge (for initial setup)

  Idempotent — safe to re-run.

.PARAMETER GitHubOwner
  GitHub repository owner (e.g. "IBuySpy-Dev").

.PARAMETER GitHubRepo
  GitHub repository name (e.g. "COECheck").

.PARAMETER Profile
  Development profile: solo-dev, team, or minimal.
  Default: solo-dev

.PARAMETER DryRun
  Show what would be done without making changes.

.EXAMPLE
  pwsh -File scripts/bootstrap-github-cicd-profile.ps1 `
    -GitHubOwner "IBuySpy-Dev" `
    -GitHubRepo "COECheck" `
    -Profile "solo-dev"

.EXAMPLE
  pwsh -File scripts/bootstrap-github-cicd-profile.ps1 `
    -GitHubOwner "IBuySpy-Dev" `
    -GitHubRepo "COECheck" `
    -Profile "solo-dev" `
    -DryRun
#>

[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][string]$GitHubOwner,
  [Parameter(Mandatory=$true)][string]$GitHubRepo,
  [Parameter(Mandatory=$false)][ValidateSet('solo-dev','team','minimal')][string]$Profile = 'solo-dev',
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

# ── Validate tooling ────────────────────────────────────────────────────────
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  throw "GitHub CLI (gh) is required but not found. Install from https://cli.github.com"
}
try { $null = gh auth status 2>&1 } catch {
  throw "Not authenticated with GitHub CLI. Run 'gh auth login' first."
}

# ── Helpers ──────────────────────────────────────────────────────────────────
function Test-BranchProtectionExists {
  param([string]$Branch)
  
  $result = gh api "repos/$GitHubOwner/$GitHubRepo/branches/$Branch/protection" 2>&1
  return -not ($result -like "*Branch not protected*" -or $result -like "*404*")
}

function Create-BranchProtection {
  param(
    [string]$Branch,
    [bool]$RequireStatusChecks,
    [bool]$AllowAutoMerge,
    [bool]$RequireApprovals,
    [string]$Description
  )

  $body = @{
    required_status_checks = if ($RequireStatusChecks) {
      @{
        strict   = $false
        contexts = @()
      }
    } else { $null }
    
    enforce_admins                  = $false
    required_pull_request_reviews   = if ($RequireApprovals) {
      @{
        required_approving_review_count = 1
        dismiss_stale_reviews           = $false
      }
    } else { $null }
  } | ConvertTo-Json -Depth 10

  if ($DryRun) {
    Write-Host "[DRY-RUN] Would create branch protection for '$Branch': $Description" -ForegroundColor Yellow
    Write-Host "         Allow auto-merge: $AllowAutoMerge" -ForegroundColor Yellow
    Write-Host "         Require approvals: $RequireApprovals" -ForegroundColor Yellow
    return
  }

  try {
    $response = $body | gh api "repos/$GitHubOwner/$GitHubRepo/branches/$Branch/protection" -X PUT 2>&1
    Write-Host "✅ Branch protection created for '$Branch'" -ForegroundColor Green
  } catch {
    Write-Host "⚠️  Failed to create branch protection: $_" -ForegroundColor Yellow
    return
  }

  # Configure auto-merge if enabled
  if ($AllowAutoMerge) {
    Update-RepositoryAutoMergeSetting -Enabled $true
  }
}

function Update-RepositoryAutoMergeSetting {
  param([bool]$Enabled)

  if ($DryRun) {
    Write-Host "[DRY-RUN] Would set allow_auto_merge to $Enabled" -ForegroundColor Yellow
    return
  }

  $body = @{ allow_auto_merge = $Enabled } | ConvertTo-Json

  try {
    $body | gh api "repos/$GitHubOwner/$GitHubRepo" -X PATCH 2>&1 | Out-Null
    Write-Host "✅ Repository auto-merge setting updated: $Enabled" -ForegroundColor Green
  } catch {
    Write-Host "⚠️  Failed to update auto-merge setting: $_" -ForegroundColor Yellow
  }
}

# ── Main ─────────────────────────────────────────────────────────────────────
Write-Host "🚀 GitHub CI/CD Profile Bootstrap" -ForegroundColor Blue
Write-Host "=================================" -ForegroundColor Blue
Write-Host "ℹ️  Repository: $GitHubOwner/$GitHubRepo" -ForegroundColor Cyan
Write-Host "ℹ️  Profile   : $Profile" -ForegroundColor Cyan
if ($DryRun) { Write-Host "⚠️  DRY-RUN mode — no changes will be made" -ForegroundColor Yellow }
Write-Host ""

# Verify repository access
Write-Host "ℹ️  Verifying repository access..." -ForegroundColor Cyan
try {
  $repo = gh repo view "$GitHubOwner/$GitHubRepo" --json nameWithOwner 2>&1
  Write-Host "✅ Repository accessible: $repo" -ForegroundColor Green
} catch {
  throw "Cannot access repository $GitHubOwner/$GitHubRepo. Verify ownership and permissions."
}

Write-Host ""

# Apply profile-specific configuration
switch ($Profile) {
  'solo-dev' {
    Write-Host "📋 Solo Dev Profile Configuration:" -ForegroundColor Cyan
    Write-Host "  • Branch protection: ON" -ForegroundColor Cyan
    Write-Host "  • Status checks required: YES (empty context array)" -ForegroundColor Cyan
    Write-Host "  • Approval gates: OFF" -ForegroundColor Cyan
    Write-Host "  • Auto-merge enabled: YES" -ForegroundColor Cyan
    Write-Host "  • Merge queue: OFF" -ForegroundColor Cyan
    Write-Host "  • Use case: Fast feedback loop, solo developer, no review gates" -ForegroundColor Cyan
    Write-Host ""

    # Create minimal branch protection with auto-merge enabled
    $exists = Test-BranchProtectionExists -Branch "master"
    if ($exists) {
      Write-Host "ℹ️  Branch protection already exists for 'master' — skipping" -ForegroundColor Cyan
    } else {
      Create-BranchProtection `
        -Branch "master" `
        -RequireStatusChecks $true `
        -AllowAutoMerge $true `
        -RequireApprovals $false `
        -Description "Solo dev: auto-merge after CI, no approvals"
    }

    # Ensure auto-merge is enabled at repository level
    Update-RepositoryAutoMergeSetting -Enabled $true
  }

  'team' {
    Write-Host "📋 Team Profile Configuration:" -ForegroundColor Cyan
    Write-Host "  • Branch protection: ON" -ForegroundColor Cyan
    Write-Host "  • Status checks required: YES" -ForegroundColor Cyan
    Write-Host "  • Approval gates: YES (1 approval)" -ForegroundColor Cyan
    Write-Host "  • Auto-merge enabled: YES" -ForegroundColor Cyan
    Write-Host "  • Merge queue: OFF" -ForegroundColor Cyan
    Write-Host "  • Use case: Team workflows with code review governance" -ForegroundColor Cyan
    Write-Host ""

    Write-Host "⚠️  Team profile requires additional setup:" -ForegroundColor Yellow
    Write-Host "  1. Configure merge queue manually (GitHub UI: Settings > Branches > Rulesets)" -ForegroundColor Yellow
    Write-Host "  2. Add code review requirements via ruleset or branch protection" -ForegroundColor Yellow
    Write-Host ""

    $exists = Test-BranchProtectionExists -Branch "master"
    if ($exists) {
      Write-Host "ℹ️  Branch protection already exists for 'master' — skipping" -ForegroundColor Cyan
    } else {
      Create-BranchProtection `
        -Branch "master" `
        -RequireStatusChecks $true `
        -AllowAutoMerge $true `
        -RequireApprovals $true `
        -Description "Team: 1 approval + CI, auto-merge enabled"
    }

    Update-RepositoryAutoMergeSetting -Enabled $true
  }

  'minimal' {
    Write-Host "📋 Minimal Profile Configuration:" -ForegroundColor Cyan
    Write-Host "  • Branch protection: ON" -ForegroundColor Cyan
    Write-Host "  • Status checks required: YES" -ForegroundColor Cyan
    Write-Host "  • Approval gates: OFF" -ForegroundColor Cyan
    Write-Host "  • Auto-merge enabled: OFF" -ForegroundColor Cyan
    Write-Host "  • Merge queue: OFF" -ForegroundColor Cyan
    Write-Host "  • Use case: Initial setup, manual review and merge" -ForegroundColor Cyan
    Write-Host ""

    $exists = Test-BranchProtectionExists -Branch "master"
    if ($exists) {
      Write-Host "ℹ️  Branch protection already exists for 'master' — skipping" -ForegroundColor Cyan
    } else {
      Create-BranchProtection `
        -Branch "master" `
        -RequireStatusChecks $true `
        -AllowAutoMerge $false `
        -RequireApprovals $false `
        -Description "Minimal: status checks only, manual merge"
    }
  }
}

Write-Host ""
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host "✅ GitHub CI/CD profile bootstrap complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Next steps:" -ForegroundColor Cyan
Write-Host "   1. Verify branch protection at: https://github.com/$GitHubOwner/$GitHubRepo/settings/branches" -ForegroundColor Cyan
Write-Host "   2. For team profile: Configure merge queue manually in GitHub UI" -ForegroundColor Cyan
Write-Host "   3. Test auto-merge by creating a PR and labeling with 'auto-merge'" -ForegroundColor Cyan
Write-Host "   4. Verify CI passes and PR auto-merges" -ForegroundColor Cyan
Write-Host ""
Write-Host "🔗 Profile documentation:" -ForegroundColor Cyan
Write-Host "   - Solo Dev: docs/SOLO-DEV-PROFILE.md" -ForegroundColor Cyan
Write-Host "   - Team: docs/TEAM-PROFILE.md" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Green
