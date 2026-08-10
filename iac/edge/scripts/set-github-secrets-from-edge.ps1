#Requires -Version 7.0
<#
.SYNOPSIS
  Push edge Terraform outputs to GitHub Actions secrets/vars (no hand-authored URLs).

.DESCRIPTION
  Run from iac/edge after terraform apply. Publishes public FE URL, AFD host,
  Entra app client id (from platform remote state), and SPA redirect URI list (var).

.NOTES
  Never prints secret values. Uses gh secret set / variable set.
  SPA redirect URIs themselves are non-secret URLs; client id is treated as secret
  to match platform sync conventions.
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

  function Get-TfOutputJson([string]$Name) {
    $raw = terraform output -json $Name 2>$null
    if ($LASTEXITCODE -ne 0) { return $null }
    return $raw | ConvertFrom-Json
  }

  $staticUrl = Get-TfOutput "static_site_url"
  $afdHost = Get-TfOutput "front_door_endpoint_host"
  $appClientId = Get-TfOutput "app_client_id"
  $customDomain = Get-TfOutput "custom_domain_host"
  $spaUris = Get-TfOutputJson "spa_redirect_uris"

  if ($staticUrl) {
    $staticUrl | gh secret set STATIC_SITE_URL --repo $Repo
    Write-Host "Set secret STATIC_SITE_URL (from edge output)"
  }
  else {
    Write-Warning "static_site_url empty — enable_front_door not applied yet"
  }

  if ($afdHost) {
    $afdHost | gh variable set FRONT_DOOR_ENDPOINT_HOST --repo $Repo
    Write-Host "Set variable FRONT_DOOR_ENDPOINT_HOST"
  }

  if ($customDomain) {
    $customDomain | gh variable set FRONT_DOOR_CUSTOM_DOMAIN --repo $Repo
    Write-Host "Set variable FRONT_DOOR_CUSTOM_DOMAIN"
  }

  # Entra app id (client id) — same value platform owns; edge re-publishes after FD URL attach
  if ($appClientId) {
    $appClientId | gh secret set AAD_CLIENT_ID --repo $Repo
    $appClientId | gh secret set AZURE_CLIENT_ID_APP --repo $Repo
    Write-Host "Set secrets AAD_CLIENT_ID / AZURE_CLIENT_ID_APP from platform remote state via edge"
  }

  if ($spaUris -and @($spaUris).Count -gt 0) {
    $joined = (@($spaUris) -join ",")
    $joined | gh variable set ENTRA_SPA_REDIRECT_URIS --repo $Repo
    Write-Host "Set variable ENTRA_SPA_REDIRECT_URIS ($((@($spaUris)).Count) uris) — managed by edge TF"
  }

  $dns = Get-TfOutputJson "dns_validation_records"
  if ($dns) {
    $dnsJson = $dns | ConvertTo-Json -Compress
    if ($dnsJson -and $dnsJson -ne "{}" -and $dnsJson -ne "null") {
      $dnsJson | gh variable set FRONT_DOOR_DNS_VALIDATION_JSON --repo $Repo
      Write-Host "Set variable FRONT_DOOR_DNS_VALIDATION_JSON"
    }
  }

  Write-Host "Edge secret sync complete. SPA redirects applied by terraform (azuread_application_redirect_uris)."
}
finally {
  Pop-Location
}
