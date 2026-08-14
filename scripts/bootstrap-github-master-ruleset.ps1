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
function Test-RulesetTargetsMaster($Ruleset) {
    $include = @($Ruleset.conditions.ref_name.include)
    return $include -contains 'refs/heads/master' -or $include -contains '~DEFAULT_BRANCH'
}
function Get-PullRequestRule($Ruleset) {
    return @($Ruleset.rules | Where-Object { $_.type -eq 'pull_request' })[0]
}
function Test-CodeOwnerEnforcement($Rule) {
    if (-not $Rule) { return $false }
    return $Rule.parameters.require_code_owner_review -and $Rule.parameters.required_approving_review_count -ge 1
}
function New-RulesetBody([string]$Name, $Conditions, $BypassActors, $Rules) {
    return @{
        name = $Name
        target = 'branch'
        enforcement = 'active'
        bypass_actors = @($BypassActors)
        conditions = $Conditions
        rules = @($Rules)
    } | ConvertTo-Json -Depth 8
}
function New-DefaultRules($TemplateRule) {
    return @(
        @{ type = 'deletion' }
        @{ type = 'non_fast_forward' }
        @{
            type = 'pull_request'
            parameters = @{
                required_approving_review_count = 1
                dismiss_stale_reviews_on_push = if ($null -ne $TemplateRule) { [bool]$TemplateRule.parameters.dismiss_stale_reviews_on_push } else { $true }
                require_code_owner_review = $true
                require_last_push_approval = if ($null -ne $TemplateRule) { [bool]$TemplateRule.parameters.require_last_push_approval } else { $false }
                required_review_thread_resolution = if ($null -ne $TemplateRule) { [bool]$TemplateRule.parameters.required_review_thread_resolution } else { $true }
            }
        }
    )
}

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
    $pullRequestRule = Get-PullRequestRule $match[0]
    if (Test-CodeOwnerEnforcement $pullRequestRule) {
        Write-Ok "Ruleset already exists with CODEOWNERS review enforcement (id=$($match[0].id))."
        exit 0
    }

    $body = New-RulesetBody -Name $match[0].name -Conditions $match[0].conditions -BypassActors $match[0].bypass_actors -Rules (New-DefaultRules $pullRequestRule)
    if ($DryRun) {
        Write-Info "DryRun — would update ruleset id=$($match[0].id):"
        Write-Host $body
        exit 0
    }

    $tmp = [System.IO.Path]::GetTempFileName()
    try {
        Set-Content -Path $tmp -Value $body -Encoding utf8
        $updated = gh api "repos/$RepoOwner/$RepoName/rulesets/$($match[0].id)" -X PUT --input $tmp | ConvertFrom-Json
        Write-Ok "Updated ruleset id=$($updated.id) name=$($updated.name) with CODEOWNERS review enforcement"
        exit 0
    } finally {
        Remove-Item -Path $tmp -Force -ErrorAction SilentlyContinue
    }
}

# Treat an active master-targeting pull-request ruleset with CODEOWNERS review as sufficient
foreach ($rs in $existing) {
    if (-not (Test-RulesetTargetsMaster $rs)) { continue }
    $pullRequestRule = Get-PullRequestRule $rs
    if (Test-CodeOwnerEnforcement $pullRequestRule) {
        Write-Ok "Existing ruleset '$($rs.name)' already enforces CODEOWNERS reviews on master (id=$($rs.id))."
        exit 0
    }
}

$body = New-RulesetBody -Name $RulesetName -Conditions @{
    ref_name = @{
        include = @('refs/heads/master')
        exclude = @()
    }
} -BypassActors @() -Rules (New-DefaultRules $null)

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
