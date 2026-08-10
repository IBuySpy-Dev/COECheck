<#
.SYNOPSIS
  Create/update Azure AD federated credentials for GitHub Actions OIDC.

.DESCRIPTION
  Creates an Azure AD app registration (or reuses an existing one) and configures
  federated identity credentials so GitHub Actions can authenticate via OIDC.
  Idempotent — safe to re-run.

  Enterprise OIDC issuer (#359 / AADSTS700211):
  GHEC orgs with custom issuer policy mint tokens from
  https://token.actions.githubusercontent.com/<enterprise-slug>
  Federated credentials MUST use the same issuer. Resolution order:
    1. -GitHubOidcIssuer
    2. env GITHUB_OIDC_ISSUER
    3. -EnterpriseSlug or env GITHUB_ENTERPRISE_SLUG → build URL
    4. Best-effort owner heuristic (IBuySpy-Dev → ibuyspy) / gh org API
    5. Public default with warning

.PARAMETER SubscriptionId
  Azure subscription ID.

.PARAMETER TenantId
  Azure tenant ID.

.PARAMETER AppName
  Display name for the Azure AD app registration.

.PARAMETER GitHubRepo
  GitHub repository in owner/repo format (e.g. contoso/myapp).

.PARAMETER GitHubOidcIssuer
  Full OIDC issuer URL. Overrides EnterpriseSlug and auto-detect.

.PARAMETER EnterpriseSlug
  GHEC enterprise slug (builds issuer …/<slug>).

.PARAMETER DryRun
  Show what would be done without making changes.

.EXAMPLE
  pwsh -File scripts/setup-github-oidc.ps1 `
    -SubscriptionId "<SUB_ID>" `
    -TenantId "<TENANT_ID>" `
    -AppName "COECheck" `
    -GitHubRepo "IBuySpy-Dev/COECheck"

.EXAMPLE
  pwsh -File scripts/setup-github-oidc.ps1 `
    -SubscriptionId "<SUB_ID>" `
    -TenantId "<TENANT_ID>" `
    -AppName "COECheck" `
    -GitHubRepo "contoso/COECheck" `
    -EnterpriseSlug "contoso" `
    -DryRun
#>

[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$SubscriptionId,
  [Parameter(Mandatory = $true)][string]$TenantId,
  [Parameter(Mandatory = $true)][string]$AppName,
  [Parameter(Mandatory = $true)][string]$GitHubRepo,
  [string]$GitHubOidcIssuer = "",
  [string]$EnterpriseSlug = "",
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$PublicIssuer = 'https://token.actions.githubusercontent.com'

if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
  throw "Azure CLI (az) is required but not found. Install from https://aka.ms/install-azure-cli"
}
try { $null = az account show 2>$null } catch {
  throw "Not logged into Azure CLI. Run 'az login' first."
}

function Normalize-GitHubRepo {
  param([string]$Repo)
  $r = $Repo.Trim()
  $r = $r -replace '\.git$', ''
  $r = $r -replace '^https://github\.com/', ''
  $r = $r -replace '^git@github\.com:', ''
  $r = $r.TrimEnd('/')
  if ($r -notmatch '^[^/]+/[^/]+$') {
    throw "GitHubRepo must be owner/repo (got: $Repo)"
  }
  return $r
}

function Resolve-GitHubOidcIssuer {
  param(
    [string]$ExplicitIssuer,
    [string]$Slug,
    [string]$Repo
  )

  if (-not [string]::IsNullOrWhiteSpace($ExplicitIssuer)) {
    return $ExplicitIssuer.TrimEnd('/')
  }
  if (-not [string]::IsNullOrWhiteSpace($env:GITHUB_OIDC_ISSUER)) {
    return $env:GITHUB_OIDC_ISSUER.TrimEnd('/')
  }

  $resolvedSlug = $Slug
  if ([string]::IsNullOrWhiteSpace($resolvedSlug) -and -not [string]::IsNullOrWhiteSpace($env:GITHUB_ENTERPRISE_SLUG)) {
    $resolvedSlug = $env:GITHUB_ENTERPRISE_SLUG
  }
  if (-not [string]::IsNullOrWhiteSpace($resolvedSlug)) {
    return "$PublicIssuer/$($resolvedSlug.Trim().Trim('/'))"
  }

  $owner = ($Repo -split '/')[0]
  switch ($owner.ToLowerInvariant()) {
    'ibuyspy-dev' { return "$PublicIssuer/ibuyspy" }
    'ibuyspy' { return "$PublicIssuer/ibuyspy" }
  }

  if (Get-Command gh -ErrorAction SilentlyContinue) {
    try {
      $ent = gh api "orgs/$owner" --jq '.enterprise.slug // empty' 2>$null
      if (-not [string]::IsNullOrWhiteSpace($ent)) {
        return "$PublicIssuer/$ent"
      }
    } catch {
      # best-effort only
    }
  }

  Write-Host "WARNING: Using public GitHub OIDC issuer. If login fails with AADSTS700211, re-run with -EnterpriseSlug <slug> or -GitHubOidcIssuer." -ForegroundColor Yellow
  return $PublicIssuer
}

function Add-FederatedCredential {
  param(
    [string]$AppObjectId,
    [string]$CredName,
    [string]$Subject,
    [string]$Description,
    [string]$Issuer
  )

  $existing = az ad app federated-credential list `
    --id $AppObjectId `
    --query "[?name=='$CredName'].name" -o tsv 2>$null

  $tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("fic-" + [guid]::NewGuid().ToString() + ".json")
  $payload = [ordered]@{
    name        = $CredName
    issuer      = $Issuer
    subject     = $Subject
    audiences   = @('api://AzureADTokenExchange')
    description = $Description
  }
  $payload | ConvertTo-Json -Compress | Set-Content -Path $tmp -Encoding utf8NoBOM

  try {
    if ($existing) {
      Write-Host "INFO: Federated credential '$CredName' already exists — updating" -ForegroundColor Yellow
      if ($DryRun) {
        Write-Host "[DRY-RUN] Would update federated credential '$CredName' (subject: $Subject, issuer: $Issuer)" -ForegroundColor Yellow
        return
      }
      az ad app federated-credential update `
        --id $AppObjectId `
        --federated-credential-id $CredName `
        --parameters "@$tmp" --output none
      Write-Host "OK: Updated federated credential: $CredName" -ForegroundColor Green
    } else {
      if ($DryRun) {
        Write-Host "[DRY-RUN] Would create federated credential '$CredName' (subject: $Subject, issuer: $Issuer)" -ForegroundColor Yellow
        return
      }
      az ad app federated-credential create `
        --id $AppObjectId `
        --parameters "@$tmp" --output none
      Write-Host "OK: Created federated credential: $CredName" -ForegroundColor Green
    }
  } finally {
    if (Test-Path $tmp) { Remove-Item $tmp -Force -ErrorAction SilentlyContinue }
  }
}

$GitHubRepo = Normalize-GitHubRepo -Repo $GitHubRepo
$resolvedIssuer = Resolve-GitHubOidcIssuer -ExplicitIssuer $GitHubOidcIssuer -Slug $EnterpriseSlug -Repo $GitHubRepo

Write-Host "GitHub Actions OIDC Setup" -ForegroundColor Blue
Write-Host "============================" -ForegroundColor Blue
Write-Host "Subscription : $SubscriptionId" -ForegroundColor Cyan
Write-Host "Tenant       : $TenantId" -ForegroundColor Cyan
Write-Host "App Name     : $AppName" -ForegroundColor Cyan
Write-Host "GitHub Repo  : $GitHubRepo" -ForegroundColor Cyan
Write-Host "OIDC issuer  : $resolvedIssuer" -ForegroundColor Cyan
if ($DryRun) { Write-Host "DRY-RUN mode — no changes will be made" -ForegroundColor Yellow }
Write-Host ""

az account set --subscription $SubscriptionId --output none

Write-Host "Looking for existing app registration '$AppName'..." -ForegroundColor Cyan
$appId = az ad app list --display-name $AppName --query "[0].appId" -o tsv 2>$null
$appObjectId = az ad app list --display-name $AppName --query "[0].id" -o tsv 2>$null

if ($appId -and $appObjectId) {
  Write-Host "Found existing app registration: $appId (object: $appObjectId)" -ForegroundColor Cyan
} else {
  if ($DryRun) {
    Write-Host "[DRY-RUN] Would create app registration '$AppName'" -ForegroundColor Yellow
    $appId = '<would-be-created>'
    $appObjectId = '<would-be-created>'
  } else {
    Write-Host "Creating app registration '$AppName'..." -ForegroundColor Cyan
    $appObjectId = az ad app create --display-name $AppName --query id -o tsv
    $appId = az ad app show --id $appObjectId --query appId -o tsv
    Write-Host "OK: Created app registration: $appId" -ForegroundColor Green
  }
}

if (-not $DryRun -and $appId -ne '<would-be-created>') {
  $spId = az ad sp list --filter "appId eq '$appId'" --query "[0].id" -o tsv 2>$null
  if (-not $spId) {
    Write-Host "Creating service principal..." -ForegroundColor Cyan
    az ad sp create --id $appId --output none
    Write-Host "OK: Service principal created" -ForegroundColor Green
  } else {
    Write-Host "Service principal already exists: $spId" -ForegroundColor Cyan
  }
} elseif ($DryRun) {
  Write-Host "[DRY-RUN] Would ensure service principal exists" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Configuring federated identity credentials for GitHub Actions..." -ForegroundColor Cyan

foreach ($envName in @('dev', 'staging', 'prod')) {
  Add-FederatedCredential `
    -AppObjectId $appObjectId `
    -CredName "github-actions-env-$envName" `
    -Subject "repo:${GitHubRepo}:environment:${envName}" `
    -Description "GitHub Actions OIDC for $GitHubRepo environment $envName" `
    -Issuer $resolvedIssuer
}

Add-FederatedCredential `
  -AppObjectId $appObjectId `
  -CredName 'github-actions-branch-master' `
  -Subject "repo:${GitHubRepo}:ref:refs/heads/master" `
  -Description "GitHub Actions OIDC for $GitHubRepo branch master" `
  -Issuer $resolvedIssuer

Add-FederatedCredential `
  -AppObjectId $appObjectId `
  -CredName 'github-actions-pull-request' `
  -Subject "repo:${GitHubRepo}:pull_request" `
  -Description "GitHub Actions OIDC for $GitHubRepo pull requests" `
  -Issuer $resolvedIssuer

Write-Host ""
Write-Host "OIDC setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Values for GitHub Secrets:" -ForegroundColor Cyan
Write-Host "   AZURE_CLIENT_ID       = $appId"
Write-Host "   AZURE_TENANT_ID       = $TenantId"
Write-Host "   AZURE_SUBSCRIPTION_ID = $SubscriptionId"
Write-Host "   (optional) TF_VAR_github_oidc_issuer = $resolvedIssuer"
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "   1. Set the above as GitHub repository secrets (or use set-github-secrets-from-terraform.ps1)"
Write-Host "   2. Ensure the service principal has required RBAC roles (use bootstrap-permissions.ps1)"
Write-Host "   3. Confirm FIC issuer matches the JWT iss claim (AADSTS700211 = mismatch)"