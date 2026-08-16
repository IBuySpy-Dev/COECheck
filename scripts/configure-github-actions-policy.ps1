<#
.SYNOPSIS
  Apply the trusted GitHub Actions allowlist policy from the version-controlled
  baseline (#745 / .github/github-configuration-baseline.yml).

.DESCRIPTION
  Flips repository Actions permissions from `allowed_actions: all` to
  `allowed_actions: selected` and configures the selected-actions allowlist
  (github_owned_allowed + patterns_allowed) to match the baseline file.

  This is a HUMAN-APPROVAL-GATED change. It is not run by CI, a bootstrap
  script, or any autonomous workflow. Running -Apply immediately restricts
  which third-party actions can execute in this repository; any workflow
  that references an action outside the allowlist will start failing with
  "action not allowed" on its next run.

  Defaults to -DryRun-equivalent behavior: without -Apply, this script only
  prints the current live policy, the target policy from the baseline file,
  and the diff between them. Nothing is changed unless -Apply is passed.

.PARAMETER Owner
  GitHub owner (default: derived from `gh repo view`).

.PARAMETER Repo
  Repository name (default: derived from `gh repo view`).

.PARAMETER BaselinePath
  Path to the baseline YAML (default: .github/github-configuration-baseline.yml).

.PARAMETER Apply
  Actually apply the policy change via the GitHub API. Omit to preview only.

.EXAMPLE
  # Preview only — always safe to run
  pwsh -File scripts/configure-github-actions-policy.ps1

.EXAMPLE
  # Apply after explicit human review of the preview output
  pwsh -File scripts/configure-github-actions-policy.ps1 -Apply
#>

[CmdletBinding()]
param(
  [string]$Owner = '',
  [string]$Repo = '',
  [string]$BaselinePath = '.github/github-configuration-baseline.yml',
  [switch]$Apply
)

$ErrorActionPreference = 'Stop'

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'gh CLI required' }

if (-not $Owner -or -not $Repo) {
  $repoInfo = gh repo view --json owner,name | ConvertFrom-Json
  if (-not $Owner) { $Owner = $repoInfo.owner.login }
  if (-not $Repo) { $Repo = $repoInfo.name }
}

if (-not (Test-Path $BaselinePath)) {
  throw "Baseline file not found: $BaselinePath"
}

# Minimal inline YAML scalar/list reader for the actions_policy block —
# avoids adding a YAML module dependency for a handful of known keys.
function Get-ActionsPolicyFromBaseline {
  param([string]$Path)

  $lines = Get-Content -Path $Path
  $inBlock = $false
  $inPatterns = $false
  $result = [ordered]@{
    github_owned_allowed = $true
    verified_allowed      = $false
    patterns_allowed      = @()
  }

  foreach ($line in $lines) {
    if ($line -match '^actions_policy:\s*$') { $inBlock = $true; continue }
    if (-not $inBlock) { continue }
    # Stop at the next top-level (non-indented) key
    if ($line -match '^\S' -and $line -notmatch '^actions_policy:') { break }

    if ($line -match '^\s{4}github_owned_allowed:\s*(true|false)\s*$') {
      $result.github_owned_allowed = [bool]::Parse($Matches[1])
      continue
    }
    if ($line -match '^\s{4}verified_allowed:\s*(true|false)\s*$') {
      $result.verified_allowed = [bool]::Parse($Matches[1])
      continue
    }
    if ($line -match '^\s{4}patterns_allowed:\s*$') { $inPatterns = $true; continue }
    if ($inPatterns) {
      if ($line -match '^\s{6}-\s*(\S+)\s*(#.*)?$') {
        $result.patterns_allowed += $Matches[1]
        continue
      }
      # Any non-list line ends the patterns block
      if ($line -notmatch '^\s{6}-') { $inPatterns = $false }
    }
  }

  return $result
}

$targetPolicy = Get-ActionsPolicyFromBaseline -Path $BaselinePath

Write-Output "=== Live policy: $Owner/$Repo ==="
$livePerms = gh api "repos/$Owner/$Repo/actions/permissions" | ConvertFrom-Json
$livePerms | ConvertTo-Json

$liveSelected = $null
if ($livePerms.allowed_actions -eq 'selected') {
  $liveSelected = gh api "repos/$Owner/$Repo/actions/permissions/selected-actions" | ConvertFrom-Json
  Write-Output '=== Live selected-actions ==='
  $liveSelected | ConvertTo-Json
}

Write-Output "`n=== Target policy (from $BaselinePath) ==="
$targetPolicy | ConvertTo-Json

if (-not $Apply) {
  Write-Output "`nDry-run only (no -Apply passed). No changes made."
  Write-Output 'Review the diff above, then re-run with -Apply once approved.'
  Write-Output ''
  Write-Output 'Recommended sequencing (see issue #745):'
  Write-Output '  1. Apply during a low-traffic window.'
  Write-Output '  2. Watch the next full CI cycle on master for "action not allowed" failures.'
  Write-Output '  3. Keep action-pinning-audit.yml running as the second layer (version pinning'
  Write-Output '     within the allowlist is independent from which actions are allowed).'
  return
}

Write-Output "`n=== Applying: allowed_actions -> selected ==="
gh api --method PUT "repos/$Owner/$Repo/actions/permissions" `
  -f enabled=true `
  -f allowed_actions=selected `
  -F sha_pinning_required=true | Out-Null

Write-Output '=== Applying selected-actions allowlist ==='
$patternsJson = ($targetPolicy.patterns_allowed | ForEach-Object { "`"$_`"" }) -join ','
$body = @{
  github_owned_allowed = $targetPolicy.github_owned_allowed
  verified_allowed      = $targetPolicy.verified_allowed
  patterns_allowed      = $targetPolicy.patterns_allowed
} | ConvertTo-Json -Compress

$body | gh api --method PUT "repos/$Owner/$Repo/actions/permissions/selected-actions" --input - | Out-Null

Write-Output "`n=== Applied. Verifying ==="
gh api "repos/$Owner/$Repo/actions/permissions" | ConvertFrom-Json | ConvertTo-Json
gh api "repos/$Owner/$Repo/actions/permissions/selected-actions" | ConvertFrom-Json | ConvertTo-Json

Write-Output "`nDone. Watch the next CI cycle for 'action not allowed' failures."
