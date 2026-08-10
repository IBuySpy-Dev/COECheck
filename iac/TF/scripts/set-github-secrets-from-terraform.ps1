<#!
.SYNOPSIS
  Populate GitHub Secrets from current Terraform deployment outputs.

.DESCRIPTION
  Reads `terraform output -json` from iac/TF and uses Azure CLI to get Subscription/Tenant.
  Sets GitHub repository or environment secrets via GitHub CLI (gh).

.PARAMETER Repo
  Optional. owner/repo slug. If omitted, auto-detected from `git remote origin`.

.PARAMETER Environment
  Optional GitHub Environment (dev/staging/prod). AZURE_CLIENT_ID is written as an environment secret for that lane (#445). Other secrets stay repository-level.

.PARAMETER DryRun
  Optional. If set, prints the would-be secret values but does not set them in GitHub.

.EXAMPLE
  pwsh -NoProfile -ExecutionPolicy Bypass -File ./iac/TF/scripts/set-github-secrets-from-terraform.ps1

.EXAMPLE
  pwsh -NoProfile -ExecutionPolicy Bypass -File ./iac/TF/scripts/set-github-secrets-from-terraform.ps1 -Environment prod

.NOTES
  Requires: Azure CLI (az), GitHub CLI (gh), Terraform installed and initialized/applied.
#>

[CmdletBinding()]
param(
  [string]$Repo,
  [string]$Environment,
  [string]$TfStateStorageAccount,
  [switch]$DryRun
)

function Test-CliPresent {
  param([string]$Name, [string]$Exe)
  if (-not (Get-Command $Exe -ErrorAction SilentlyContinue)) {
    throw "Required CLI '$Name' not found or not working. Please install and authenticate."
  }
}

function Resolve-GitHubCli {
  # Returns the full path to gh.exe on Windows or 'gh' if resolvable
  if ($env:OS -like "*Windows*") {
    $ghCmd = Get-Command gh -ErrorAction SilentlyContinue
    if ($ghCmd -and $ghCmd.Source) { return $ghCmd.Source }

    # Build candidate paths and then filter existing ones (PowerShell-friendly formatting)
    $candidates = @(
      "C:\\Program Files\\GitHub CLI\\gh.exe";
      (Join-Path $env:LOCALAPPDATA 'Programs/GitHub CLI/gh.exe')
    )
    $candidates = $candidates | Where-Object { $_ -and (Test-Path $_) }
    if ($candidates -and $candidates.Count -gt 0) { return $candidates[0] }

    throw "GitHub CLI (gh) not found. Install from https://cli.github.com/ or ensure it's on PATH."
  }
  # Non-Windows: rely on PATH
  $ghCmd = Get-Command gh -ErrorAction SilentlyContinue
  if ($ghCmd -and $ghCmd.Source) { return $ghCmd.Source }
  throw "GitHub CLI (gh) not found. Install from https://cli.github.com/ or ensure it's on PATH."
}

function Get-RepoSlug {
  param([string]$Explicit)
  if ($Explicit) { return $Explicit }
  $remote = git config --get remote.origin.url 2>$null
  if (-not $remote) { throw "Cannot detect repo slug; pass -Repo owner/repo." }
  # Support SSH and HTTPS
  if ($remote -match "git@github.com:(.+?)/(.+?)\.git") { return "$($Matches[1])/$($Matches[2])" }
  if ($remote -match "https://github.com/(.+?)/(.+?)(\.git)?$") { return "$($Matches[1])/$($Matches[2])" }
  throw "Unsupported remote URL: $remote. Pass -Repo explicitly."
}

function Read-TerraformOutputsJson {
  param([string]$TfDir)
  if (-not (Test-Path -Path $TfDir)) { throw "Terraform dir not found: $TfDir" }
  Push-Location $TfDir
  try {
    $json = terraform output -json 2>$null
    if (-not $json) { throw "No terraform outputs found. Have you run 'terraform apply'?" }
    return $json | ConvertFrom-Json
  } finally { Pop-Location }
}

function Get-AzureContextIds {
  $subId   = az account show --query id -o tsv 2>$null
  $tenantId = az account show --query tenantId -o tsv 2>$null
  if (-not $subId -or -not $tenantId) {
    throw "Azure CLI not logged in or subscription/tenant not set. Run 'az login' and 'az account set --subscription <id>'."
  }
  [pscustomobject]@{ SubscriptionId = $subId; TenantId = $tenantId }
}

function Get-OutVal {
  param($Outputs, [string]$Key)
  if ($Outputs.$Key -and $Outputs.$Key.value) { return $Outputs.$Key.value }
  return $null
}

function Resolve-TfStateStorageAccount {
  param([string]$Explicit, [string]$TfDir)
  if ($Explicit) { return $Explicit }
  $backendFile = Join-Path $TfDir 'backend.hcl'
  if (Test-Path $backendFile) {
    $match = Select-String -Path $backendFile -Pattern 'storage_account_name\s*=\s*"([^"]+)"' | Select-Object -First 1
    if ($match) { return $match.Matches.Groups[1].Value }
  }
  return $null
}

function Resolve-TfStateResourceGroup {
  param([string]$TfDir)
  $backendFile = Join-Path $TfDir 'backend.hcl'
  if (Test-Path $backendFile) {
    $match = Select-String -Path $backendFile -Pattern 'resource_group_name\s*=\s*"([^"]+)"' | Select-Object -First 1
    if ($match) { return $match.Matches.Groups[1].Value }
  }
  return $null
}

function Set-RepoSecret {
  param(
    [string]$Slug,
    [string]$Key,
    [string]$Value,
    [string]$Environment,
    [switch]$DryRun,
    [string]$GhExe
  )
  if (-not $Value) { Write-Warning "Skipping $Key (no value)"; return }
  if ($DryRun) {
    Write-Host "[DryRun] $Key=$Value" -ForegroundColor Yellow
    return
  }
  if ($Environment) {
    $null = & $GhExe secret set $Key -R $Slug -b $Value --env $Environment
    Write-Host "Set env secret ($Environment): $Key" -ForegroundColor Green
  } else {
    $null = & $GhExe secret set $Key -R $Slug -b $Value
    Write-Host "Set secret: $Key" -ForegroundColor Green
  }
}

# 1) Preconditions
# Terraform may be missing on some machines; allow DryRun to exit gracefully.
$hasTerraform = $null -ne (Get-Command terraform -ErrorAction SilentlyContinue)
if (-not $hasTerraform) {
  if ($DryRun) {
    Write-Warning "Terraform CLI not found; cannot preview outputs. Install Terraform or run on a machine with it installed."
    return
  } else {
    throw "Terraform CLI not found. Please install Terraform to read outputs."
  }
}

if (-not $DryRun) {
  Test-CliPresent -Name 'Azure CLI' -Exe 'az'
  $script:GhExe = Resolve-GitHubCli
}

if (-not $DryRun) {
  try { & $script:GhExe auth status 1>$null 2>$null } catch { throw "GitHub CLI not authenticated. Run 'gh auth login'." }
}

try {
  $repoSlug = Get-RepoSlug -Explicit $Repo
} catch {
  if ($DryRun) { $repoSlug = '(unknown - DryRun)'; Write-Warning "Repo slug could not be detected in DryRun." }
  else { throw }
}

# Environment selects lane for AZURE_CLIENT_ID env secret (#445).
if ($Environment) {
  $Environment = $Environment.Trim().ToLowerInvariant()
  Write-Host "Lane environment secret target: $Environment" -ForegroundColor Cyan
}

# 2) Gather data
# Resolve Terraform directory correctly (one level up from scripts): iac/TF/scripts -> iac/TF
$tfDir = (Split-Path -Parent $PSScriptRoot)
$outs = Read-TerraformOutputsJson -TfDir $tfDir

$tenantId = $null
$subscriptionId = $null
if (Get-Command az -ErrorAction SilentlyContinue) {
  try {
    $az = Get-AzureContextIds
    $tenantId = $az.TenantId
    $subscriptionId = $az.SubscriptionId
  } catch {
    if (-not $DryRun) { throw }
    else { Write-Warning "Azure CLI not logged in; Tenant/Subscription will be blank in DryRun." }
  }
} else {
  if ($DryRun) { Write-Warning "Azure CLI not found; Tenant/Subscription will be blank in DryRun." }
  else { throw "Azure CLI not found. Please install and login (az login)." }
}

# Resolve the TF state storage account from parameter or backend.hcl
$resolvedStateAccount = Resolve-TfStateStorageAccount -Explicit $TfStateStorageAccount -TfDir $tfDir
if (-not $resolvedStateAccount) {
  Write-Warning "TF_STATE_STORAGE_ACCOUNT could not be resolved. Pass -TfStateStorageAccount or ensure backend.hcl exists in $tfDir."
}

$map = [ordered]@{
  # Core Azure Authentication (for OIDC + TF_VAR_subscription_id / TF_VAR_tenant_id in CI)
  'AZURE_CLIENT_ID'       = (Get-OutVal $outs 'github_oidc_client_id')
  'AZURE_TENANT_ID'       = $tenantId
  'AZURE_SUBSCRIPTION_ID' = $subscriptionId
  'AZURE_RESOURCE_GROUP'  = (Get-OutVal $outs 'resource_group_name')

  # Terraform State Management (from backend.hcl or -TfStateStorageAccount parameter)
  'TF_STATE_STORAGE_ACCOUNT' = $resolvedStateAccount
  'TF_STATE_CONTAINER'       = 'tfstate'
  'TF_STATE_KEY'             = 'nextrung/terraform.tfstate'
  'TF_STATE_KEY_AI'          = 'nextrung/ai-foundry.tfstate'
  'TF_STATE_RESOURCE_GROUP'  = (Resolve-TfStateResourceGroup -TfDir $tfDir)

  # Application Authentication & Configuration (Critical for app runtime)
  'AAD_CLIENT_SECRET'     = (Get-OutVal $outs 'app_client_secret')
  'COSMOS_DB_ENDPOINT'    = (Get-OutVal $outs 'cosmos_db_endpoint')
  'COSMOS_DB_DATABASE'    = (Get-OutVal $outs 'cosmos_database_name')
  'COSMOS_DB_ACCOUNT_NAME' = (Get-OutVal $outs 'cosmos_db_name')
  'APPLICATIONINSIGHTS_CONNECTION_STRING' = (Get-OutVal $outs 'app_insights_connection_string')
  'APPINSIGHTS_INSTRUMENTATIONKEY'        = (Get-OutVal $outs 'app_insights_instrumentation_key')

  # Application Deployment Targets (names; CI prefers variables.tf defaults over empty TF_VAR)
  'APP_SERVICE_NAME'      = (Get-OutVal $outs 'app_service_name')
  'APP_SERVICE_URL'       = (Get-OutVal $outs 'app_service_url')
  'ACR_NAME'              = (Get-OutVal $outs 'acr_name')
  'ACR_LOGIN_SERVER'      = (Get-OutVal $outs 'acr_login_server')

  # Identity and Storage
  'USER_ASSIGNED_IDENTITY_CLIENT_ID' = (Get-OutVal $outs 'user_assigned_identity_client_id')
  'USER_ASSIGNED_IDENTITY_PRINCIPAL_ID' = (Get-OutVal $outs 'user_assigned_identity_principal_id')
  'MANAGED_STORAGE_ACCOUNT_NAME' = (Get-OutVal $outs 'managed_storage_account_name')
  # Origin URL only (may be private). Public STATIC_SITE_URL comes from iac/edge sync script (ADR-003).
  'MANAGED_STORAGE_URL'          = (Get-OutVal $outs 'managed_storage_url')

  # Load Testing
  'LOAD_TEST_RESOURCE_NAME' = (Get-OutVal $outs 'load_test_name')
  'LOAD_TEST_RESOURCE_ID'   = (Get-OutVal $outs 'load_test_resource_id')

  # Container Apps (ACA) - optional convenience for deployments
  'ACA_ENVIRONMENT_NAME'  = (Get-OutVal $outs 'aca_environment_name')
  'ACA_APP_NAME'          = (Get-OutVal $outs 'aca_app_name')
  'ACA_APP_HOSTNAME'      = (Get-OutVal $outs 'aca_app_hostname')
    # Manual-trigger job that seeds Cosmos via app UAMI (workflow 33-seed-cosmos.yml)
    'ACA_SEED_JOB_NAME'     = (Get-OutVal $outs 'aca_seed_job_name')
    # Note: OIDC issuer default lives in variables.tf (cannot use GH secret name GITHUB_*).
  }

Write-Host "Repo: $repoSlug" -ForegroundColor Cyan
Write-Host "Setting GitHub secrets (AZURE_CLIENT_ID = deploy OIDC app #445):" -ForegroundColor Cyan

# Prefer environment-scoped AZURE_CLIENT_ID when -Environment is set; other keys stay repo-level.
$map.GetEnumerator() | ForEach-Object {
  $envTarget = $null
  if ($_.Key -eq 'AZURE_CLIENT_ID' -and $Environment) { $envTarget = $Environment }
  Set-RepoSecret -Slug $repoSlug -Key $_.Key -Value $_.Value -Environment $envTarget -DryRun:$DryRun -GhExe $script:GhExe
}

if (-not (Get-OutVal $outs 'github_oidc_client_id')) {
  Write-Warning "github_oidc_client_id output missing — apply with enable_github_oidc=true (#445)."
}

# ── AI Foundry secrets (from separate TF-ai deployment) ─────────────────────
$aiTfDir = Join-Path (Split-Path $tfDir -Parent) "TF-ai"
if (Test-Path $aiTfDir) {
    Write-Host "`nChecking AI Foundry deployment (iac/TF-ai/)..." -ForegroundColor Cyan
    $aiOuts = $null
    try {
        $aiOuts = Read-TerraformOutputsJson -TfDir $aiTfDir
    } catch {
        Write-Warning "AI Foundry outputs not available (TF-ai may not be deployed yet)"
    }

    if ($aiOuts) {
        $aiMap = [ordered]@{
            'AI_SERVICES_ENDPOINT'   = (Get-OutVal $aiOuts 'ai_services_endpoint')
            'AI_GPT_DEPLOYMENT_NAME' = (Get-OutVal $aiOuts 'gpt_deployment_name')
            'AI_FOUNDRY_NAME'        = (Get-OutVal $aiOuts 'ai_foundry_workspace_name')
        }

        Write-Host "Setting AI Foundry secrets:" -ForegroundColor Cyan
        $aiMap.GetEnumerator() | ForEach-Object {
            Set-RepoSecret -Slug $repoSlug -Key $_.Key -Value $_.Value -Environment $Environment -DryRun:$DryRun -GhExe $script:GhExe
        }
    }
} else {
    Write-Host "`nAI Foundry directory (iac/TF-ai/) not found — skipping AI secrets" -ForegroundColor Yellow
}

Write-Host "Done." -ForegroundColor Green
