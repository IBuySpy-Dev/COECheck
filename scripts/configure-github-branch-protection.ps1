<#
.SYNOPSIS
  Apply master branch protection from baseline (#449).

.PARAMETER DryRun
  Print payload only.
#>
[CmdletBinding()]
param(
  [switch]$DryRun,
  [string]$BaselinePath = '.github/github-configuration-baseline.yml',
  [string]$Owner = '',
  [string]$Repo = ''
)

$ErrorActionPreference = 'Stop'
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'gh CLI required' }

if (-not $Owner -or -not $Repo) {
  $slug = gh repo view --json nameWithOwner -q .nameWithOwner
  $parts = $slug -split '/'
  if (-not $Owner) { $Owner = $parts[0] }
  if (-not $Repo) { $Repo = $parts[1] }
}

# Canonical contexts (quoted entries under required_status_checks only)
$contexts = @(
  'ESLint & Type Check',
  'Dependency & Security Check',
  'Secret Scan',
  'React Build Verification'
)

if (Test-Path -LiteralPath $BaselinePath) {
  $raw = Get-Content -LiteralPath $BaselinePath -Raw
  $block = [regex]::Match($raw, '(?ms)required_status_checks:\s*\r?\n.*?contexts:\s*\r?\n((?:\s+-\s+.+\r?\n)+)')
  if ($block.Success) {
    $parsed = @($block.Groups[1].Value -split "`n" | ForEach-Object {
      if ($_ -match '^\s+-\s+"([^"]+)"\s*$') { $Matches[1] }
    } | Where-Object { $_ })
    if ($parsed.Count -gt 0) { $contexts = $parsed }
  }
}

$body = @{
  required_status_checks = @{
    strict   = $true
    contexts = @($contexts)
  }
  enforce_admins = $true
  required_pull_request_reviews = @{
    dismiss_stale_reviews           = $true
    require_code_owner_reviews      = $true
    required_approving_review_count = 1
  }
  restrictions                     = $null
  required_linear_history          = $true
  allow_force_pushes               = $false
  allow_deletions                  = $false
  required_conversation_resolution = $true
}

$json = $body | ConvertTo-Json -Depth 6 -Compress
Write-Host "PUT repos/$Owner/$Repo/branches/master/protection" -ForegroundColor Cyan
Write-Host $json
if ($DryRun) {
  Write-Host '[DRY-RUN] no write' -ForegroundColor Yellow
  exit 0
}

$tmp = Join-Path ([IO.Path]::GetTempPath()) ("bp-$([guid]::NewGuid()).json")
try {
  Set-Content -Path $tmp -Value $json -Encoding utf8NoBOM
  gh api --method PUT "repos/$Owner/$Repo/branches/master/protection" --input $tmp | Out-Null
  Write-Host 'Branch protection applied on master.' -ForegroundColor Green
}
finally {
  Remove-Item -Force $tmp -ErrorAction SilentlyContinue
}
