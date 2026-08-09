<#
.SYNOPSIS
  Create/update Azure AD federated credentials for GitHub Actions OIDC.

.DESCRIPTION
  Creates an Azure AD app registration (or reuses an existing one) and configures
  federated identity credentials so GitHub Actions can authenticate via OIDC.
  Idempotent — safe to re-run.

.PARAMETER SubscriptionId
  Azure subscription ID.

.PARAMETER TenantId
  Azure tenant ID.

.PARAMETER AppName
  Display name for the Azure AD app registration.

.PARAMETER GitHubRepo
  GitHub repository in owner/repo format (e.g. contoso/myapp).

.PARAMETER DryRun
  Show what would be done without making changes.

.EXAMPLE
  pwsh -File scripts/setup-github-oidc.ps1 `
    -SubscriptionId "<SUB_ID>" `
    -TenantId "<TENANT_ID>" `
    -AppName "COECheck" `
    -GitHubRepo "contoso/COECheck"

.EXAMPLE
  pwsh -File scripts/setup-github-oidc.ps1 `
    -SubscriptionId "<SUB_ID>" `
    -TenantId "<TENANT_ID>" `
    -AppName "COECheck" `
    -GitHubRepo "contoso/COECheck" `
    -DryRun
#>

[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][string]$SubscriptionId,
  [Parameter(Mandatory=$true)][string]$TenantId,
  [Parameter(Mandatory=$true)][string]$AppName,
  [Parameter(Mandatory=$true)][string]$GitHubRepo,
  # GHEC enterprise slug issuer, e.g. https://token.actions.githubusercontent.com/ibuyspy
  [string]$GitHubOidcIssuer = "https://token.actions.githubusercontent.com",
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

# ── Validate tooling ────────────────────────────────────────────────────────
if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
  throw "Azure CLI (az) is required but not found. Install from https://aka.ms/install-azure-cli"
}
try { $null = az account show 2>$null } catch {
  throw "Not logged into Azure CLI. Run 'az login' first."
}

# ── Helpers ──────────────────────────────────────────────────────────────────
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

  # Write JSON via temp file to avoid PowerShell quoting issues with az --parameters
  $tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("fic-" + [guid]::NewGuid().ToString() + ".json")
  $payload = [ordered]@{
    name        = $CredName
    issuer      = $Issuer
    subject     = $Subject
    audiences   = @("api://AzureADTokenExchange")
    description = $Description
  }
  $payload | ConvertTo-Json -Compress | Set-Content -Path $tmp -Encoding utf8NoBOM

  try {
      if ($existing) {
        Write-Host "ℹ️  Federated credential '$CredName' already exists — updating" -ForegroundColor Yellow
        if ($DryRun) {
          Write-Host "[DRY-RUN] Would update federated credential '$CredName' (subject: $Subject, issuer: $Issuer)" -ForegroundColor Yellow
          return
        }
        az ad app federated-credential update `
          --id $AppObjectId `
          --federated-credential-id $CredName `
          --parameters "@$tmp" --output none
        Write-Host "✅ Updated federated credential: $CredName" -ForegroundColor Green
      } else {
        if ($DryRun) {
          Write-Host "[DRY-RUN] Would create federated credential '$CredName' (subject: $Subject, issuer: $Issuer)" -ForegroundColor Yellow
          return
        }
        az ad app federated-credential create `
          --id $AppObjectId `
          --parameters "@$tmp" --output none
        Write-Host "✅ Created federated credential: $CredName" -ForegroundColor Green
      }
    } finally {
      if (Test-Path $tmp) { Remove-Item $tmp -Force -ErrorAction SilentlyContinue }
    }
  }

# ── Main ─────────────────────────────────────────────────────────────────────
Write-Host "🚀 GitHub Actions OIDC Setup" -ForegroundColor Blue
Write-Host "============================" -ForegroundColor Blue
Write-Host "ℹ️  Subscription : $SubscriptionId" -ForegroundColor Cyan
Write-Host "ℹ️  Tenant       : $TenantId" -ForegroundColor Cyan
Write-Host "ℹ️  App Name     : $AppName" -ForegroundColor Cyan
Write-Host "ℹ️  GitHub Repo  : $GitHubRepo" -ForegroundColor Cyan
if ($DryRun) { Write-Host "⚠️  DRY-RUN mode — no changes will be made" -ForegroundColor Yellow }
Write-Host ""

# Set subscription context
az account set --subscription $SubscriptionId --output none

# 1) Create or find the app registration
Write-Host "ℹ️  Looking for existing app registration '$AppName'..." -ForegroundColor Cyan
$appId = az ad app list --display-name $AppName --query "[0].appId" -o tsv 2>$null
$appObjectId = az ad app list --display-name $AppName --query "[0].id" -o tsv 2>$null

if ($appId -and $appObjectId) {
  Write-Host "ℹ️  Found existing app registration: $appId (object: $appObjectId)" -ForegroundColor Cyan
} else {
  if ($DryRun) {
    Write-Host "[DRY-RUN] Would create app registration '$AppName'" -ForegroundColor Yellow
    $appId = "<would-be-created>"
    $appObjectId = "<would-be-created>"
  } else {
    Write-Host "ℹ️  Creating app registration '$AppName'..." -ForegroundColor Cyan
    $appObjectId = az ad app create --display-name $AppName --query id -o tsv
    $appId = az ad app show --id $appObjectId --query appId -o tsv
    Write-Host "✅ Created app registration: $appId" -ForegroundColor Green
  }
}

# 2) Ensure service principal exists
if (-not $DryRun -and $appId -ne "<would-be-created>") {
  $spId = az ad sp list --filter "appId eq '$appId'" --query "[0].id" -o tsv 2>$null
  if (-not $spId) {
    Write-Host "ℹ️  Creating service principal..." -ForegroundColor Cyan
    az ad sp create --id $appId --output none
    Write-Host "✅ Service principal created" -ForegroundColor Green
  } else {
    Write-Host "ℹ️  Service principal already exists: $spId" -ForegroundColor Cyan
  }
} elseif ($DryRun) {
  Write-Host "[DRY-RUN] Would ensure service principal exists" -ForegroundColor Yellow
}

# 3) Add federated identity credentials
Write-Host ""
Write-Host "ℹ️  Configuring federated identity credentials for GitHub Actions..." -ForegroundColor Cyan

Write-Host "ℹ️  OIDC issuer    : $GitHubOidcIssuer" -ForegroundColor Cyan

# Environment-based credentials
foreach ($envName in @('prod', 'dev')) {
  Add-FederatedCredential `
    -AppObjectId $appObjectId `
    -CredName "github-actions-env-$envName" `
    -Subject "repo:${GitHubRepo}:environment:${envName}" `
    -Description "GitHub Actions OIDC for $GitHubRepo environment $envName" `
    -Issuer $GitHubOidcIssuer
}

# Branch-based credential (master)
Add-FederatedCredential `
  -AppObjectId $appObjectId `
  -CredName "github-actions-branch-master" `
  -Subject "repo:${GitHubRepo}:ref:refs/heads/master" `
  -Description "GitHub Actions OIDC for $GitHubRepo branch master" `
  -Issuer $GitHubOidcIssuer

# Pull request credential
Add-FederatedCredential `
  -AppObjectId $appObjectId `
  -CredName "github-actions-pull-request" `
  -Subject "repo:${GitHubRepo}:pull_request" `
  -Description "GitHub Actions OIDC for $GitHubRepo pull requests" `
  -Issuer $GitHubOidcIssuer

# 4) Summary
Write-Host ""
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Green
Write-Host "✅ OIDC setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Values for GitHub Secrets:" -ForegroundColor Cyan
Write-Host "   AZURE_CLIENT_ID       = $appId"
Write-Host "   AZURE_TENANT_ID       = $TenantId"
Write-Host "   AZURE_SUBSCRIPTION_ID = $SubscriptionId"
Write-Host ""
Write-Host "📝 Next steps:" -ForegroundColor Cyan
Write-Host "   1. Set the above as GitHub repository secrets (or use set-github-secrets-from-terraform.ps1)"
Write-Host "   2. Ensure the service principal has required RBAC roles (use bootstrap-permissions.ps1)"
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Green
