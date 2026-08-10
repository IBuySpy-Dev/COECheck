#Requires -Version 7.0
<#
.SYNOPSIS
  Push edge Terraform outputs to GitHub Actions secrets/vars (no hand-authored URLs).

.DESCRIPTION
  Run from iac/edge after terraform apply. Mirrors platform set-github-secrets-from-terraform.ps1
  but only edge-owned public surface values.

.NOTES
  Never prints secret values. Uses gh secret set / variable set.
#>
[CmdletBinding()]
param(
  [string]$Repo = "IBuySpy-Dev/COECheck",
  [string]$WorkingDirectory = (Split-Path $PSScriptRoot -Parent)
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Push-Location $WorkingDirectory
try {
  function Get-TfOutput([string]$Name) {
    $raw = terraform output -raw $Name 2>$null
    if ($LASTEXITCODE -ne 0) { return "" }
    return ("$raw").Trim()
  }

  $staticUrl = Get-TfOutput "static_site_url"
  $afdHost = Get-TfOutput "front_door_endpoint_host"

  if ($staticUrl) {
    $staticUrl | gh secret set STATIC_SITE_URL --repo $Repo
    Write-Host "Set secret STATIC_SITE_URL (from edge output)"
  }
  else {
    Write-Warning "static_site_url empty — enable_front_door or custom_domain_host not applied yet"
  }

  if ($afdHost) {
    $afdHost | gh variable set FRONT_DOOR_ENDPOINT_HOST --repo $Repo
    Write-Host "Set variable FRONT_DOOR_ENDPOINT_HOST"
  }

  Write-Host "Edge secret sync complete."
}
finally {
  Pop-Location
}
