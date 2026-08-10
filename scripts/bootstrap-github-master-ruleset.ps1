<#
.SYNOPSIS
  Idempotent bootstrap of a master-branch ruleset for solo-dev profile (#520).

.DESCRIPTION
  Creates a repository ruleset targeting refs/heads/master when missing.
  Does not print secrets. Requires gh auth with admin:repo_hook / repo admin.

.PARAMETER RepoOwner
  GitHub org or user (default: IBuySpy-Dev)

.PARAMETER RepoName
  Repository name (default: COECheck)

.PARAMETER DryRun
  Print planned actions without calling the create API

.EXAMPLE
  ./scripts/bootstrap-github-master-ruleset.ps1 -DryRun
  ./scripts/bootstrap-github-master-ruleset.ps1 -RepoOwner IBuySpy-Dev -RepoName COECheck
#>
[CmdletBinding()]
param(
    [string]$RepoOwner = 'IBuySpy-Dev',
    [string]$RepoName = 'COECheck',
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$RulesetName = 'solo-dev-master-protection'

function Write-Info([string]$Message) { Write-Host "[info] $Message" }
function Write-Ok([string]$Message) { Write-Host "[ok] $Message" }
function Write-Warn([string]$Message) { Write-Warning $Message }

Write-Info "Target: $RepoOwner/$RepoName ruleset '$RulesetName'"

# Ensure gh is available
$null = Get-Command gh -ErrorAction Stop

$existingJson = gh api "repos/$RepoOwner/$RepoName/rulesets" --jq '.' 2>$null
if (-not $existingJson) {
    throw "Failed to list rulesets. Check gh auth and repo admin permissions."
}

$existing = $existingJson | ConvertFrom-Json
$match = @($existing | Where-Object { $_.name -eq $RulesetName })
if ($match.Count -gt 0) {
    Write-Ok "Ruleset already exists (id=$($match[0].id)). Idempotent no-op."
    exit 0
}

# Also treat any active ruleset covering master as sufficient
$masterCovered = $false
foreach ($rs in $existing) {
    $include = @($rs.conditions.ref_name.include)
    if ($include -contains 'refs/heads/master' -or $include -contains '~DEFAULT_BRANCH') {
        $masterCovered = $true
        Write-Ok "Existing ruleset '$($rs.name)' already targets master (id=$($rs.id))."
        break
    }
}
if ($masterCovered) {
    exit 0
}

$body = @{
    name = $RulesetName
    target = 'branch'
    enforcement = 'active'
    conditions = @{
        ref_name = @{
            include = @('refs/heads/master')
            exclude = @()
        }
    }
    rules = @(
        @{ type = 'deletion' }
        @{ type = 'non_fast_forward' }
        @{
            type = 'pull_request'
            parameters = @{
                required_approving_review_count = 0
                dismiss_stale_reviews_on_push = $true
                require_code_owner_review = $false
                require_last_push_approval = $false
                required_review_thread_resolution = $true
            }
        }
    )
} | ConvertTo-Json -Depth 8

if ($DryRun) {
    Write-Info "DryRun — would create ruleset:"
    Write-Host $body
    exit 0
}

$tmp = [System.IO.Path]::GetTempFileName()
try {
    Set-Content -Path $tmp -Value $body -Encoding utf8
    $created = gh api "repos/$RepoOwner/$RepoName/rulesets" -X POST --input $tmp | ConvertFrom-Json
    Write-Ok "Created ruleset id=$($created.id) name=$($created.name)"
} finally {
    Remove-Item -Path $tmp -Force -ErrorAction SilentlyContinue
}
