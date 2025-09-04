<#
.SYNOPSIS
  Purge GitHub Actions artifacts for this repository to reclaim storage.
.DESCRIPTION
  Iteratively deletes all artifacts (optionally filtered by name pattern) with throttling
  to avoid secondary rate limiting. Shows progress and final reclaimed size estimate.
.PARAMETER TokenEnvVar
  Name of environment variable holding a PAT with repo scope (defaults to GITHUB_TOKEN if run in Actions).
.PARAMETER NamePattern
  Wildcard pattern to match artifact names (default '*').
.PARAMETER KeepLatest
  Number of most recent artifacts matching the pattern to keep (default 0).
.EXAMPLE
  ./purge-gh-artifacts.ps1 -NamePattern 'app-zip' -KeepLatest 2
.EXAMPLE
  ./purge-gh-artifacts.ps1
.NOTES
  Safe to re-run; stops when no artifacts remain (after filter / retention logic).
#>
param(
  [string]$TokenEnvVar = 'GITHUB_TOKEN',
  [string]$NamePattern = '*',
  [int]$KeepLatest = 0,
  [int]$PerPage = 100,
  [int]$SleepMs = 200
)

$ErrorActionPreference = 'Stop'

# (Kept for future extension; not currently used since gh cli handles auth.)
function Get-AuthHeader {
  $tok = (Get-Item -Path "Env:$TokenEnvVar" -ErrorAction SilentlyContinue).Value
  if(-not $tok){
    Write-Warning "No token found in $TokenEnvVar; relying on gh CLI auth context."  
    return @{}
  }
  return @{ Authorization = "Bearer $tok" }
}

function Get-AllArtifacts {
  param([int]$PerPage = 100)
  $page = 1
  $all = @()
  while($true){
    $resp = gh api "repos/${env:GITHUB_REPOSITORY}/actions/artifacts?per_page=$PerPage&page=$page" 2>$null | ConvertFrom-Json
    if(-not $resp -or -not $resp.artifacts -or $resp.artifacts.Count -eq 0){ break }
    $all += $resp.artifacts
    $page++
  }
  return $all
}

if(-not $env:GITHUB_REPOSITORY){
  # Derive from git remote
  $remote = git remote get-url origin 2>$null
  if($remote -match 'github.com[:/](.+?/.+?)(?:\.git)?$') {
    $env:GITHUB_REPOSITORY = $matches[1]
  } else {
    throw 'Unable to determine GITHUB_REPOSITORY; set env var or run inside a clone.'
  }
}

Write-Host "Repository: $env:GITHUB_REPOSITORY" -ForegroundColor Cyan
Write-Host "Fetching artifacts..." -ForegroundColor Yellow
$artifacts = Get-AllArtifacts -PerPage $PerPage
if(-not $artifacts){ Write-Host 'No artifacts found.' -ForegroundColor Green; exit 0 }

$filtered = $artifacts | Where-Object { $_.name -like $NamePattern } | Sort-Object {[datetime]$_.created_at} -Descending
if($KeepLatest -gt 0){
  $toKeep   = $filtered | Select-Object -First $KeepLatest
  $toDelete = $filtered | Select-Object -Skip $KeepLatest
} else {
  $toKeep = @(); $toDelete = $filtered
}

$totalSize = ($toDelete | Measure-Object -Property size_in_bytes -Sum).Sum
$keepSize  = ($toKeep   | Measure-Object -Property size_in_bytes -Sum).Sum
Write-Host ("Will delete {0} artifacts (approx {1:N2} MB). Keeping {2} (approx {3:N2} MB)." -f $toDelete.Count, ($totalSize/1MB), $toKeep.Count, ($keepSize/1MB)) -ForegroundColor Yellow

if($toDelete.Count -eq 0){ Write-Host 'Nothing to delete.' -ForegroundColor Green; exit 0 }

$deleted=0; $bytes=0
foreach($a in $toDelete){
  gh api "repos/${env:GITHUB_REPOSITORY}/actions/artifacts/$($a.id)" -X DELETE 2>$null | Out-Null
  $deleted++; $bytes += [int64]$a.size_in_bytes
  if(($deleted % 25) -eq 0){ Write-Host ("Deleted {0}/{1} (~{2:N2} MB)" -f $deleted, $toDelete.Count, ($bytes/1MB)) }
  Start-Sleep -Milliseconds $SleepMs
}

Write-Host ("Deleted {0} artifacts; reclaimed approx {1:N2} MB." -f $deleted, ($bytes/1MB)) -ForegroundColor Green

# Final sanity list
$remaining = Get-AllArtifacts -PerPage $PerPage | Where-Object { $_.name -like $NamePattern }
Write-Host ("Remaining matching artifacts: {0}" -f $remaining.Count) -ForegroundColor Cyan
