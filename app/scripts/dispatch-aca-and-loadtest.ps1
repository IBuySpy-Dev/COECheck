<#!
.SYNOPSIS
  Dispatch ACA release and Azure Load Test GitHub workflows using the full path to gh.exe and monitor to completion.

.DESCRIPTION
  - Resolves gh.exe from common Windows install paths to avoid PATH issues.
  - Triggers the ACA release workflow (32-release-aca-container.yml) with the specified environment and image tag.
  - Waits for completion and prints logs if the run fails.
  - Triggers the Azure Load Test workflow (40-run-load-test.yml) and monitors it similarly.

.PARAMETER Repo
  owner/repo slug. Defaults to the current repo if detectable, else must be provided.

.PARAMETER Environment
  GitHub environment name (e.g., Production). Defaults to 'Production'.

.PARAMETER ImageTag
  Image tag to deploy (defaults to current commit SHA of the local repo).

.EXAMPLE
  pwsh -NoProfile -File app/scripts/dispatch-aca-and-loadtest.ps1 -Repo ivegamsft/COECheck -Environment Production -ImageTag cdd0b2e...

.NOTES
  Requires GitHub CLI authenticated: gh auth status
#>

[CmdletBinding()]
param(
  [string]$Repo,
  [string]$Environment = 'Production',
  [string]$ImageTag,
  [string]$AcaAppName
)

function Resolve-GhPath {
  $candidates = @(
    'C:\\Program Files\\GitHub CLI\\gh.exe',
    (Join-Path $env:LOCALAPPDATA 'Programs/GitHub CLI/gh.exe')
  )
  foreach ($c in $candidates) { if ($c -and (Test-Path $c)) { return $c } }
  $cmd = Get-Command gh -ErrorAction SilentlyContinue
  if ($cmd -and $cmd.Source) { return $cmd.Source }
  throw 'GitHub CLI (gh) not found. Install from https://cli.github.com/ or ensure it is on PATH.'
}

function Get-RepoSlug {
  param([string]$Explicit)
  if ($Explicit) { return $Explicit }
  $remote = git config --get remote.origin.url 2>$null
  if (-not $remote) { throw 'Cannot detect repo slug; pass -Repo owner/repo.' }
  if ($remote -match 'git@github.com:(.+?)/(.+?)\.git') { return "$($Matches[1])/$($Matches[2])" }
  if ($remote -match 'https://github.com/(.+?)/(.+?)(\.git)?$') { return "$($Matches[1])/$($Matches[2])" }
  throw "Unsupported remote URL: $remote. Pass -Repo explicitly."
}

function Invoke-Gh {
  param([Parameter(Mandatory)][string]$GhExe,[Parameter(Mandatory)][string[]]$Arguments)
  & $GhExe @Arguments
}

function Get-LatestRunIdForWorkflow {
  param([string]$GhExe,[string]$Repo,[string]$WorkflowFile)
  $json = Invoke-Gh -GhExe $GhExe -Arguments @('run','list','-R',$Repo,'--workflow',$WorkflowFile,'--json','databaseId,status,headSha,displayTitle,createdAt','-L','1')
  $obj = $json | ConvertFrom-Json
  if (-not $obj -or -not $obj[0]) { throw "No runs found for $WorkflowFile" }
  # databaseId can exceed Int32; cast to Int64 and return as string for safety
  $id64 = [long]::Parse($obj[0].databaseId.ToString())
  return $id64.ToString()
}

function Watch-Run {
  param([string]$GhExe,[string]$Repo,[string]$RunId,[string]$Friendly)
  Write-Host "Watching $Friendly run #$RunId ..." -ForegroundColor Cyan
  & $GhExe run watch -R $Repo $RunId --exit-status
  $code = $LASTEXITCODE
  if ($code -ne 0) {
    Write-Host "$Friendly failed. Fetching logs..." -ForegroundColor Red
    & $GhExe run view -R $Repo $RunId --log
    throw "$Friendly failed with exit code $code"
  }
  Write-Host "$Friendly completed successfully." -ForegroundColor Green
}

try {
  $ErrorActionPreference = 'Stop'
  $gh = Resolve-GhPath
  $slug = Get-RepoSlug -Explicit $Repo
  if (-not $ImageTag) { $ImageTag = (git rev-parse HEAD).Substring(0,40) }

  Write-Host "Using gh: $gh" -ForegroundColor Cyan
  & $gh auth status | Out-Host

  $acaWorkflow = '.github/workflows/32-release-aca-container.yml'
  $ltWorkflow  = '.github/workflows/40-run-load-test.yml'

  # 1) Dispatch ACA Release
  Write-Host "Dispatching ACA release workflow..." -ForegroundColor Cyan
  $acaArgs = @('workflow','run',$acaWorkflow,'-R',$slug,'-f',"environment=$Environment",'-f',"image_tag=$ImageTag")
  if ($AcaAppName) { $acaArgs += @('-f',"aca_app_name=$AcaAppName") }
  Invoke-Gh -GhExe $gh -Arguments $acaArgs | Out-Host
  Start-Sleep -Seconds 5
  $acaRunId = Get-LatestRunIdForWorkflow -GhExe $gh -Repo $slug -WorkflowFile $acaWorkflow
  Watch-Run -GhExe $gh -Repo $slug -RunId $acaRunId -Friendly 'ACA release'

  # 2) Dispatch Azure Load Test
  Write-Host "Dispatching Azure Load Test workflow..." -ForegroundColor Cyan
  Invoke-Gh -GhExe $gh -Arguments @('workflow','run',$ltWorkflow,'-R',$slug,'-f',"environment=$Environment") | Out-Host
  Start-Sleep -Seconds 5
  $ltRunId = Get-LatestRunIdForWorkflow -GhExe $gh -Repo $slug -WorkflowFile $ltWorkflow
  Watch-Run -GhExe $gh -Repo $slug -RunId $ltRunId -Friendly 'Azure Load Test'

  Write-Host 'All workflows completed successfully.' -ForegroundColor Green
  Write-Host 'Tip: In the ACA release run logs, check the "Show ACA revision" step for the FQDN.' -ForegroundColor DarkGray
}
catch {
  Write-Error $_
  exit 1
}
