<#
  fix-aad.ps1
  Unified Azure AD / Entra ID App Registration updater for COECheck.
  Replaces: fix-aad-simple.ps1, fix-aad-app-registration.ps1, fix-azure-ad-app.ps1, fix-aad-spa-graph.ps1 (PowerShell flavor).

  Features:
    - Update SPA redirect URIs (production + dev)
    - Optionally clear legacy web redirect URIs
    - Set Graph User.Read delegated permission
    - Choice of implementation path: Azure CLI (default) or Microsoft Graph PowerShell SDK
    - Dry-run (-WhatIf) support leveraging ShouldProcess

  Examples:
    pwsh -File scripts/fix-aad.ps1 -AppId <appId> -ProdUrl https://prod.site -DevUrl http://localhost:3004
    pwsh -File scripts/fix-aad.ps1 -AppDisplayName COECheck -Method Cli -Force
    pwsh -File scripts/fix-aad.ps1 -AppId <appId> -Method Graph -AssignUserReadScope

  Requirements:
    - Azure CLI logged in (for -Method Cli) az login
    - Graph SDK installed & Connect-MgGraph (for -Method Graph) Install-Module Microsoft.Graph -Scope CurrentUser
#>
[CmdletBinding(SupportsShouldProcess=$true)]
param(
  [string]$AppId,
  [string]$AppDisplayName = 'COECheck',
  [string]$ProdUrl = 'https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io',
  [string]$DevUrl = 'http://localhost:3004',
  [ValidateSet('Cli','Graph')] [string]$Method = 'Cli',
  [switch]$AssignUserReadScope,
  [switch]$ClearWebUris,
  [switch]$Force,
  [switch]$SkipExternal  # internal/testing: skip az/graph calls, just simulate output
)

. "$PSScriptRoot/_common.ps1"

Write-Section 'COECheck Entra ID App Registration Fix'

if (-not $AppId) {
  Write-Info "No -AppId supplied; resolving by display name '$AppDisplayName'"
  $resolved = Resolve-AppId -DisplayName $AppDisplayName
  if (-not $resolved) { Write-Err "Unable to resolve application by display name '$AppDisplayName'"; exit 1 }
  $AppId = $resolved
}

Write-Info "Target AppId: $AppId"
Write-Info "Prod URL: $ProdUrl"
Write-Info "Dev URL : $DevUrl"
Write-Info "Method  : $Method"

if (-not $SkipExternal) {
  if ($Method -eq 'Cli') {
    if (-not (Get-Command az -ErrorAction SilentlyContinue)) { Write-Err 'Azure CLI (az) not found in PATH.'; exit 1 }
    try { az account show --output none | Out-Null } catch { Write-Err 'Not logged into Azure CLI. Run az login.'; exit 1 }
  }
  elseif ($Method -eq 'Graph') {
    if (-not (Get-Command Get-MgContext -ErrorAction SilentlyContinue)) {
      Write-Err 'Microsoft Graph module not installed. Run: Install-Module Microsoft.Graph -Scope CurrentUser'
      exit 1
    }
    if (-not (Get-MgContext)) { Connect-MgGraph -Scopes 'Application.ReadWrite.All' }
  }
} else {
  Write-Warn 'Skipping external CLI/Graph validation (-SkipExternal)'
}

function Update-WithCli {
  Write-Section 'Current Configuration (CLI)'
  if ($SkipExternal) { Write-Info '(Simulated) Fetch current app config (CLI)' } else { az ad app show --id $AppId --query '{displayName:displayName,appId:appId,spa:spa,web:web}' -o json }
  $redirects = @($ProdUrl, $DevUrl)
  if ($PSCmdlet.ShouldProcess($AppId, 'Update SPA redirect URIs via az')) {
  if ($SkipExternal) { Write-Info '(Simulated) Update SPA redirect URIs via az' } else { az ad app update --id $AppId --spa-redirect-uris $redirects 2>$null | Out-Null }
    Write-Success 'Updated SPA redirect URIs.'
  }
  if ($ClearWebUris -and $PSCmdlet.ShouldProcess($AppId, 'Clear web.redirectUris')) {
    # Need to PATCH via Graph since az CLI lacks direct clear; perform minimal patch
  if ($SkipExternal) { Write-Info '(Simulated) Clear web.redirectUris via REST patch' } else { $token = (az account get-access-token --resource https://graph.microsoft.com/ | ConvertFrom-Json).accessToken; $patch = @{ web = @{ redirectUris = @() } } | ConvertTo-Json -Depth 4; Invoke-RestMethod -Method PATCH -Uri "https://graph.microsoft.com/v1.0/applications(appId='$AppId')" -Headers @{Authorization="Bearer $token"; 'Content-Type'='application/json'} -Body $patch | Out-Null }
    Write-Success 'Cleared legacy web redirect URIs.'
  }
  if ($AssignUserReadScope -and $PSCmdlet.ShouldProcess($AppId, 'Assign Graph User.Read scope')) {
    $req = @'
[
  {
    "resourceAppId": "00000003-0000-0000-c000-000000000000",
    "resourceAccess": [ { "id": "e1fe6dd8-ba31-4d61-89e7-88639da4683d", "type": "Scope" } ]
  }
]
'@
    $tmp = New-TemporaryFile
    $req | Set-Content -Path $tmp -Encoding UTF8
  if ($SkipExternal) { Write-Info '(Simulated) Assign User.Read scope (CLI)' } else { az ad app update --id $AppId --required-resource-accesses "@$tmp" 2>$null | Out-Null }
    Remove-Item $tmp -Force
    Write-Success 'Added User.Read delegated permission.'
  }
  Write-Section 'Verification (CLI)'
  if ($SkipExternal) { Write-Info '(Simulated) Verification fetch (CLI)' } else { az ad app show --id $AppId --query '{displayName:displayName,spa:spa.redirectUris,web:web.redirectUris}' -o json }
}

function Update-WithGraph {
  Write-Section 'Fetch Current (Graph)'
  $app = if ($SkipExternal) { @{ DisplayName='SimulatedApp'; Spa=@{RedirectUris=@()}; Web=@{RedirectUris=@('https://old');}; Id='00000000-0000-0000-0000-000000000000'} } else { Get-MgApplication -Filter "appId eq '$AppId'" }
  if (-not $app) { Write-Err 'App not found via Graph.'; exit 1 }
  Write-Info "DisplayName: $($app.DisplayName)"
  Write-Info "Existing SPA URIs: $($app.Spa.RedirectUris -join ', ')"
  Write-Info "Existing Web URIs: $($app.Web.RedirectUris -join ', ')"
  $spaUris = @($ProdUrl, $DevUrl)
  if ($PSCmdlet.ShouldProcess($AppId, 'Update SPA redirect URIs via Graph')) {
    $params = @{ ApplicationId = $app.Id; Spa = @{ RedirectUris = $spaUris } }
    if ($ClearWebUris) { $params.Web = @{ RedirectUris = @() } }
  if ($SkipExternal) { Write-Info '(Simulated) Graph Update-MgApplication' } else { Update-MgApplication @params }
    Write-Success 'Updated SPA redirect URIs (Graph).'
  }
  if ($AssignUserReadScope -and $PSCmdlet.ShouldProcess($AppId, 'Assign User.Read scope via Graph')) {
    # Graph SDK higher complexity; fallback to REST patch for requiredResourceAccess
    $body = @{
      requiredResourceAccess = @(
        @{ resourceAppId = '00000003-0000-0000-c000-000000000000'; resourceAccess = @(@{ id = 'e1fe6dd8-ba31-4d61-89e7-88639da4683d'; type = 'Scope' }) }
      )
    } | ConvertTo-Json -Depth 6
  if ($SkipExternal) { Write-Info '(Simulated) Assign User.Read via Graph patch' } else { Invoke-MgGraphRequest -Method PATCH -Uri "/applications(appId='$AppId')" -Body $body }
    Write-Success 'Added User.Read delegated permission.'
  }
  Write-Section 'Verification (Graph)'
  $updated = if ($SkipExternal) { @{ Spa=@{RedirectUris=@($ProdUrl,$DevUrl)}; Web=@{RedirectUris=@()}; } } else { Get-MgApplication -Filter "appId eq '$AppId'" }
  Write-Info "Updated SPA URIs: $($updated.Spa.RedirectUris -join ', ')"
  Write-Info "Updated Web URIs: $($updated.Web.RedirectUris -join ', ')"
}

if (-not (Confirm-Action -Message 'Proceed with update?' -Force:$Force)) { Write-Warn 'Aborted by user.'; exit 0 }

switch ($Method) {
  'Cli'   { Update-WithCli }
  'Graph' { Update-WithGraph }
}

Write-Section 'Complete'
Write-Success 'Azure AD / Entra ID application updated.'
Write-Info 'If consent for User.Read is required, visit Enterprise Applications > Permissions.'