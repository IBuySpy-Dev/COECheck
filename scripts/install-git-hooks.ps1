<#
.SYNOPSIS
    Enables the repository-managed Git hooks for the current checkout.

.DESCRIPTION
    Resolves the repository root, verifies the commit-msg hook exists, and sets
    the local core.hooksPath setting to .githooks. Safe to run repeatedly.

.EXAMPLE
    ./scripts/install-git-hooks.ps1
#>
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw 'Git is required to install repository hooks.'
}

$repositoryRoot = git -C $PSScriptRoot rev-parse --show-toplevel 2>$null
if (-not $repositoryRoot) {
    throw 'The installer must be run from a Git checkout.'
}

$hookPath = Join-Path $repositoryRoot '.githooks/commit-msg'
if (-not (Test-Path -LiteralPath $hookPath -PathType Leaf)) {
    throw "Required hook not found: $hookPath"
}

git -C $repositoryRoot config --local core.hooksPath .githooks
Write-Host 'Configured local Git hooks path: .githooks'
