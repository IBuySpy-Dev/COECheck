#Requires -Version 5.1
<#
.SYNOPSIS
  Allowlisted local repository cleanup with dry-run default (issue #624).

.DESCRIPTION
  Removes only generated/disposable paths from the #619 hygiene classifications.
  Dry-run is the default. Mutations require -Apply.
  Fail-closed on path traversal, paths outside the repo root, dirty tracked
  targets, and ambiguous multi-worktree states.

.PARAMETER Apply
  Perform deletions. Without this switch, only prints a deterministic plan.

.PARAMETER RepoRoot
  Repository root. Defaults to parent of scripts/.

.PARAMETER AllowDirty
  Permit apply when allowlisted paths have uncommitted changes (not recommended).

.PARAMETER SkipWorktreeCheck
  Skip the multi-worktree guard (tests only).

.EXAMPLE
  .\scripts\repo-cleanup.ps1
  .\scripts\repo-cleanup.ps1 -Apply
#>
[CmdletBinding()]
param(
    [switch]$Apply,
    [string]$RepoRoot,
    [switch]$AllowDirty,
    [switch]$SkipWorktreeCheck
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Get-DefaultRepoRoot {
    return (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
}

function Get-CleanupAllowlist {
    # Exact relative paths (POSIX-style, forward slashes) from #619/#623 classifications.
    # Directories are cleaned recursively only when listed with a trailing slash.
    return @(
        '.temp/artifacts/'
        '.temp/logs/'
        'app-logs/'
        'git-cleanup-report.txt'
        'iac/TF/plan-output.txt'
        'app/app.zip'
        'app/app-zip.zip'
        'app/e2e-results.txt'
        'app/eslint-report.json'
        'app/npm-audit-full.json'
        'app/test_output.txt'
        'app/server-test-err.txt'
        'app/server-test-out.txt'
    )
}

function Get-CleanupAllowlistGlobs {
    # Narrow globs only under known generated locations.
    return @(
        'iac/TF/*.tfplan'
        'app/eslint-report*.json'
        'app/npm-audit*.json'
    )
}

function ConvertTo-RepoRelative {
    param(
        [Parameter(Mandatory)][string]$Root,
        [Parameter(Mandatory)][string]$FullPath
    )
    $rootFull = [System.IO.Path]::GetFullPath($Root).TrimEnd('\', '/')
    $pathFull = [System.IO.Path]::GetFullPath($FullPath)
    if (-not $pathFull.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Path escapes repository root: $FullPath"
    }
    $rel = $pathFull.Substring($rootFull.Length).TrimStart('\', '/')
    return ($rel -replace '\\', '/')
}

function Test-PathInsideRepo {
    param(
        [Parameter(Mandatory)][string]$Root,
        [Parameter(Mandatory)][string]$Candidate
    )
    try {
        $rootFull = [System.IO.Path]::GetFullPath($Root).TrimEnd('\', '/')
        $candFull = [System.IO.Path]::GetFullPath((Join-Path $Root $Candidate))
        return $candFull.StartsWith($rootFull + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase) -or
            $candFull.Equals($rootFull, [System.StringComparison]::OrdinalIgnoreCase)
    }
    catch {
        return $false
    }
}

function Resolve-AllowlistedTargets {
    param(
        [Parameter(Mandatory)][string]$Root,
        [string[]]$ExactEntries,
        [string[]]$GlobEntries
    )

    $targets = New-Object System.Collections.Generic.List[object]

    foreach ($entry in $ExactEntries) {
        if ($entry -match '\.\.|^\s*$' -or $entry.Contains(':')) {
            throw "Invalid allowlist entry rejected: $entry"
        }
        if (-not (Test-PathInsideRepo -Root $Root -Candidate $entry.TrimEnd('/'))) {
            throw "Allowlist entry outside repo rejected: $entry"
        }
        $isDir = $entry.EndsWith('/')
        $rel = $entry.TrimEnd('/')
        $full = Join-Path $Root ($rel -replace '/', [System.IO.Path]::DirectorySeparatorChar)
        if (Test-Path -LiteralPath $full) {
            $item = Get-Item -LiteralPath $full -Force
            $targets.Add([pscustomobject]@{
                    Relative = (ConvertTo-RepoRelative -Root $Root -FullPath $item.FullName)
                    FullPath = $item.FullName
                    IsContainer = [bool]$item.PSIsContainer
                    Bytes = if ($item.PSIsContainer) { $null } else { [int64]$item.Length }
                    Source = 'exact'
                }) | Out-Null
        }
    }

    foreach ($glob in $GlobEntries) {
        if ($glob -match '\.\.' -or $glob.Contains(':')) {
            throw "Invalid allowlist glob rejected: $glob"
        }
        $parentRel = Split-Path ($glob -replace '/', '\') -Parent
        if ([string]::IsNullOrWhiteSpace($parentRel)) {
            throw "Glob must be scoped under a subdirectory: $glob"
        }
        if (-not (Test-PathInsideRepo -Root $Root -Candidate $parentRel)) {
            throw "Glob parent outside repo rejected: $glob"
        }
        $parentFull = Join-Path $Root $parentRel
        if (-not (Test-Path -LiteralPath $parentFull)) { continue }
        $leaf = Split-Path ($glob -replace '/', '\') -Leaf
        Get-ChildItem -LiteralPath $parentFull -Filter $leaf -File -ErrorAction SilentlyContinue | ForEach-Object {
            $targets.Add([pscustomobject]@{
                    Relative = (ConvertTo-RepoRelative -Root $Root -FullPath $_.FullName)
                    FullPath = $_.FullName
                    IsContainer = $false
                    Bytes = [int64]$_.Length
                    Source = 'glob'
                }) | Out-Null
        }
    }

    return @($targets | Sort-Object Relative -Unique)
}

function Test-MultiWorktreeState {
    param([Parameter(Mandatory)][string]$Root)
    Push-Location $Root
    try {
        $lines = @(git worktree list --porcelain 2>$null | Where-Object { $_ -like 'worktree *' })
        if ($lines.Count -gt 1) {
            return [pscustomobject]@{
                Ok      = $false
                Message = "Multiple git worktrees detected ($($lines.Count)). Refuse cleanup to avoid cross-worktree damage. Use -SkipWorktreeCheck only in tests."
            }
        }
        return [pscustomobject]@{ Ok = $true; Message = 'single worktree' }
    }
    finally {
        Pop-Location
    }
}

function Test-DirtyAllowlistedPaths {
    param(
        [Parameter(Mandatory)][string]$Root,
        [Parameter(Mandatory)][object[]]$Targets
    )
    Push-Location $Root
    try {
        $dirty = @()
        $status = @(git status --porcelain --untracked-files=all 2>$null)
        foreach ($t in $Targets) {
            $rel = $t.Relative
            foreach ($line in $status) {
                if ($line.Length -lt 4) { continue }
                $pathPart = $line.Substring(3).Trim().Trim('"') -replace '\\', '/'
                if ($pathPart -eq $rel -or $pathPart.StartsWith($rel.TrimEnd('/') + '/')) {
                    $dirty += $pathPart
                }
            }
        }
        return @($dirty | Select-Object -Unique)
    }
    finally {
        Pop-Location
    }
}

function Write-CleanupPlan {
    param(
        [object[]]$Targets,
        [bool]$IsApply
    )
    $list = @($Targets)
    $mode = if ($IsApply) { 'APPLY' } else { 'DRY-RUN' }
    Write-Output "repo-cleanup mode=$mode targets=$($list.Count)"
    if ($list.Count -eq 0) {
        Write-Output 'plan: nothing to remove'
        return
    }
    Write-Output 'plan:'
        foreach ($t in $list) {
        $kind = if ($t.IsContainer) { 'dir' } else { 'file' }
        $size = if ($null -ne $t.Bytes) { " bytes=$($t.Bytes)" } else { '' }
        Write-Output ("  - {0} kind={1} source={2}{3}" -f $t.Relative, $kind, $t.Source, $size)
    }
}

function Invoke-CleanupApply {
    param([Parameter(Mandatory)][object[]]$Targets)
    $removed = 0
    foreach ($t in $Targets) {
        if ($t.IsContainer) {
            Remove-Item -LiteralPath $t.FullPath -Recurse -Force
        }
        else {
            Remove-Item -LiteralPath $t.FullPath -Force
        }
        $removed++
        Write-Output ("removed: {0}" -f $t.Relative)
    }
    Write-Output "summary: removed=$removed"
}

# --- main ---
if (-not $RepoRoot) { $RepoRoot = Get-DefaultRepoRoot }
$RepoRoot = (Resolve-Path -LiteralPath $RepoRoot).Path

if (-not (Test-Path -LiteralPath (Join-Path $RepoRoot '.git'))) {
    throw "Not a git repository root: $RepoRoot"
}

if (-not $SkipWorktreeCheck) {
    $wt = Test-MultiWorktreeState -Root $RepoRoot
    if (-not $wt.Ok) {
        Write-Host "ERROR: $($wt.Message)" -ForegroundColor Red
        exit 2
    }
}

$targets = @(Resolve-AllowlistedTargets -Root $RepoRoot `
    -ExactEntries (Get-CleanupAllowlist) `
    -GlobEntries (Get-CleanupAllowlistGlobs))

Write-CleanupPlan -Targets $targets -IsApply:$Apply

if (-not $Apply) {
    Write-Output 'hint: re-run with -Apply to delete allowlisted paths only'
    exit 0
}

if (-not $AllowDirty) {
    $dirty = @(Test-DirtyAllowlistedPaths -Root $RepoRoot -Targets $targets)
    if ($dirty.Count -gt 0) {
        Write-Host ("ERROR: Refuse apply: allowlisted paths have dirty/untracked git state: {0}" -f ($dirty -join ', ')) -ForegroundColor Red
        exit 3
    }
}

Invoke-CleanupApply -Targets $targets
exit 0
