<#
.SYNOPSIS
    NextRung Infrastructure Bootstrap — single-command setup.

.DESCRIPTION
    Creates Terraform remote state storage, generates configuration files,
    and initializes Terraform. Reduces 12+ manual steps to one command.

.PARAMETER SubscriptionId
    Azure subscription ID (prompted if not supplied).

.PARAMETER EnvSuffix
    Environment suffix, e.g. dev, staging, prod (prompted if not supplied).

.PARAMETER Location
    Azure region. Default: "Sweden Central".

.PARAMETER TenantId
    Azure tenant ID. Auto-detected from az CLI if omitted.

.PARAMETER StateRG
    Resource group for Terraform state storage. Default: rg-coecheck-STATE.

.PARAMETER StateStorage
    Storage account for state. Default: stcoecheckstate<EnvSuffix>.

.PARAMETER StateContainer
    Blob container for state. Default: tfstate.

.PARAMETER GitHubRepo
    GitHub org/repo for OIDC subjects (optional).

.PARAMETER SkipInit
    Skip the terraform init step.

.PARAMETER DryRun
    Show what would happen without executing any Azure or Terraform commands.

.EXAMPLE
    .\scripts\bootstrap-infra.ps1 -SubscriptionId "00000000-..." -EnvSuffix dev

.EXAMPLE
    .\scripts\bootstrap-infra.ps1 -DryRun
#>

[CmdletBinding()]
param(
    [string]$SubscriptionId,
    [string]$EnvSuffix,
    [string]$Location = "Sweden Central",
    [string]$TenantId,
    [string]$StateRG = "rg-coecheck-STATE",
    [string]$StateStorage,
    [string]$StateContainer = "tfstate",
    [string]$StateKey = "coecheck/terraform.tfstate",
    [string]$GitHubRepo,
    [switch]$SkipInit,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

# ── Resolve paths ─────────────────────────────────────────────────────────────
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot  = Split-Path -Parent $ScriptDir
$TfDir     = Join-Path $RepoRoot "iac\TF"

if (-not (Test-Path $TfDir)) {
    Write-Error "Terraform directory not found: $TfDir"
    exit 1
}

# ── Helper functions ──────────────────────────────────────────────────────────
function Write-Step  { param([string]$Msg) Write-Host "`n── $Msg ──" -ForegroundColor Blue }
function Write-Info  { param([string]$Msg) Write-Host "ℹ️  $Msg" -ForegroundColor Cyan }
function Write-Ok    { param([string]$Msg) Write-Host "✅ $Msg" -ForegroundColor Green }
function Write-Warn  { param([string]$Msg) Write-Host "⚠️  $Msg" -ForegroundColor Yellow }
function Write-Err   { param([string]$Msg) Write-Host "❌ $Msg" -ForegroundColor Red }

function Invoke-Checked {
    param([string]$Description, [scriptblock]$Command)
    if ($DryRun) {
        Write-Info "[DRY RUN] $Description"
    } else {
        & $Command
    }
}

# ── Prerequisite checks ──────────────────────────────────────────────────────
Write-Step "Checking prerequisites"

$PrereqOk = $true
foreach ($tool in @('az', 'terraform')) {
    if (Get-Command $tool -ErrorAction SilentlyContinue) {
        Write-Ok "$tool found"
    } else {
        Write-Err "$tool is required but not found in PATH."
        $PrereqOk = $false
    }
}

# jq is optional on Windows (used for convenience in bash; not strictly required here)
if (Get-Command jq -ErrorAction SilentlyContinue) {
    Write-Ok "jq found"
} else {
    Write-Warn "jq not found — not required for PowerShell but recommended"
}

if (-not $PrereqOk) {
    Write-Err "Missing prerequisites — install the tools above and retry."
    exit 1
}

# ── Interactive prompts for missing values ────────────────────────────────────
function Read-Required {
    param([string]$Name, [string]$Prompt, [string]$Default)
    $val = (Get-Variable -Name $Name -ValueOnly -ErrorAction SilentlyContinue)
    if ([string]::IsNullOrWhiteSpace($val)) {
        if ($Default) {
            $val = Read-Host "$Prompt [$Default]"
            if ([string]::IsNullOrWhiteSpace($val)) { $val = $Default }
        } else {
            $val = Read-Host "$Prompt"
        }
        if ([string]::IsNullOrWhiteSpace($val)) {
            Write-Err "$Name is required."
            exit 1
        }
        Set-Variable -Name $Name -Value $val -Scope Script
    }
}

Read-Required -Name 'SubscriptionId' -Prompt 'Azure Subscription ID' -Default ''
Read-Required -Name 'EnvSuffix'      -Prompt 'Environment suffix (dev, staging, prod)' -Default 'dev'

# Derive state storage name if not provided
if ([string]::IsNullOrWhiteSpace($StateStorage)) {
    $StateStorage = "stcoecheckstate$EnvSuffix"
}

# ── Azure login check ────────────────────────────────────────────────────────
Write-Step "Checking Azure authentication"

$loggedIn = $false
try {
    az account show --output none 2>$null
    if ($LASTEXITCODE -eq 0) { $loggedIn = $true }
} catch { }

if ($loggedIn) {
    $acctName = az account show --query name -o tsv 2>$null
    Write-Ok "Already logged in: $acctName"
} else {
    Write-Info "Not logged in — launching az login..."
    Invoke-Checked "az login" { az login }
}

# Auto-detect tenant ID
if ([string]::IsNullOrWhiteSpace($TenantId)) {
    if ($DryRun) {
        $TenantId = "AUTO_DETECTED_TENANT_ID"
        Write-Info "[DRY RUN] Would auto-detect tenant ID"
    } else {
        $TenantId = az account show --subscription $SubscriptionId --query tenantId -o tsv 2>$null
        if ([string]::IsNullOrWhiteSpace($TenantId)) {
            Write-Err "Could not auto-detect tenant ID. Provide it with -TenantId."
            exit 1
        }
        Write-Ok "Auto-detected tenant ID: $TenantId"
    }
}

# ── Set subscription ─────────────────────────────────────────────────────────
Write-Step "Setting Azure subscription"
Write-Info "Subscription: $SubscriptionId"
Invoke-Checked "az account set --subscription $SubscriptionId" {
    az account set --subscription $SubscriptionId | Out-Null
}

# ── Summary ───────────────────────────────────────────────────────────────────
Write-Step "Configuration summary"
Write-Host @"
  Environment suffix:  $EnvSuffix
  Subscription ID:     $SubscriptionId
  Tenant ID:           $TenantId
  Location:            $Location
  State RG:            $StateRG
  State Storage:       $StateStorage
  State Container:     $StateContainer
  State Key:           $StateKey
  Terraform dir:       $TfDir
  Dry run:             $DryRun
"@

if (-not $DryRun) {
    $confirm = Read-Host "`nProceed with these settings? [Y/n]"
    if ([string]::IsNullOrWhiteSpace($confirm)) { $confirm = 'Y' }
    if ($confirm -notin @('Y','y')) {
        Write-Info "Aborted."
        exit 0
    }
}

# ── Step 1: Create state resource group ───────────────────────────────────────
Write-Step "Step 1/6 — Create state resource group"
Write-Info "Resource group: $StateRG in $Location"
Invoke-Checked "az group create -n $StateRG -l $Location" {
    az group create --name $StateRG --location $Location --output none
}
Write-Ok "Resource group ready: $StateRG"

# ── Step 2: Create state storage account ──────────────────────────────────────
Write-Step "Step 2/6 — Create state storage account"
Write-Info "Storage account: $StateStorage"

if ($DryRun) {
    Write-Info "[DRY RUN] Would create storage account $StateStorage (StorageV2, Standard_LRS)"
} else {
    $nameAvailable = az storage account check-name --name $StateStorage --query nameAvailable -o tsv 2>$null
    if ($nameAvailable -eq 'true') {
        az storage account create `
            --name $StateStorage `
            --resource-group $StateRG `
            --location $Location `
            --sku Standard_LRS `
            --kind StorageV2 `
            --output none
        Write-Ok "Storage account created: $StateStorage"
    } else {
        Write-Info "Storage account already exists or name unavailable — skipping create"
    }
}

# ── Step 3: Create blob container ─────────────────────────────────────────────
Write-Step "Step 3/6 — Create blob container"
Write-Info "Container: $StateContainer on $StateStorage"
Invoke-Checked "az storage container create --account-name $StateStorage --name $StateContainer" {
    az storage container create `
        --account-name $StateStorage `
        --name $StateContainer `
        --auth-mode login `
        --output none
}
Write-Ok "Blob container ready: $StateContainer"

# ── Step 4: Assign Storage Blob Data Contributor role ─────────────────────────
Write-Step "Step 4/6 — Assign RBAC for state access"

if ($DryRun) {
    Write-Info "[DRY RUN] Would assign 'Storage Blob Data Contributor' on $StateStorage"
} else {
    $principalId = $null
    try {
        $principalId = az ad signed-in-user show --query id -o tsv 2>$null
    } catch { }

    if ($principalId) {
        $scope = "/subscriptions/$SubscriptionId/resourceGroups/$StateRG/providers/Microsoft.Storage/storageAccounts/$StateStorage"
        Write-Info "Assigning Storage Blob Data Contributor to $principalId"
        try {
            az role assignment create `
                --assignee-object-id $principalId `
                --role "Storage Blob Data Contributor" `
                --scope $scope `
                --output none 2>$null
        } catch { }
        Write-Ok "RBAC role assigned (or already exists)"
    } else {
        Write-Warn "Could not detect signed-in user — assign 'Storage Blob Data Contributor' manually"
    }
}

# ── Step 5: Generate configuration files ──────────────────────────────────────
Write-Step "Step 5/6 — Generate configuration files"

# --- backend.hcl ---
$backendFile = Join-Path $TfDir "backend.hcl"

if (Test-Path $backendFile) {
    Write-Warn "backend.hcl already exists — backing up to backend.hcl.bak"
    if (-not $DryRun) {
        Copy-Item $backendFile "$backendFile.bak" -Force
    }
}

Write-Info "Generating backend.hcl from template"
if ($DryRun) {
    Write-Info "[DRY RUN] Would write backend.hcl with state storage values"
} else {
    @"
# Auto-generated by bootstrap-infra.ps1 — do not commit (gitignored)
# AzureRM backend config via Azure AD (no account keys)

resource_group_name  = "$StateRG"
storage_account_name = "$StateStorage"
container_name       = "$StateContainer"
key                  = "$StateKey"
subscription_id      = "$SubscriptionId"
tenant_id            = "$TenantId"
"@ | Set-Content -Path $backendFile -Encoding UTF8
    Write-Ok "Created: $backendFile"
}

# --- terraform.tfvars ---
$tfvarsExample = Join-Path $TfDir "terraform.tfvars.example"
$tfvarsFile    = Join-Path $TfDir "terraform.tfvars"

if (Test-Path $tfvarsFile) {
    Write-Warn "terraform.tfvars already exists — keeping existing file"
    Write-Info "To regenerate, delete terraform.tfvars and re-run this script"
} else {
    Write-Info "Generating terraform.tfvars from template"
    if ($DryRun) {
        Write-Info "[DRY RUN] Would write terraform.tfvars with environment values"
    } else {
        if (Test-Path $tfvarsExample) {
            $content = Get-Content $tfvarsExample -Raw
            $content = $content -replace 'YOUR_ENV_ID', $EnvSuffix
            $content = $content -replace 'YOURENVID', $EnvSuffix
            $content = $content -replace 'YOUR_SUBSCRIPTION_ID', $SubscriptionId
            $content = $content -replace 'YOUR_TENANT_ID', $TenantId
            if (-not [string]::IsNullOrWhiteSpace($GitHubRepo)) {
                $content = $content -replace 'YOUR_ORG/YOUR_REPO', $GitHubRepo
            }
            Set-Content -Path $tfvarsFile -Value $content -Encoding UTF8
            Write-Ok "Created: $tfvarsFile"
            Write-Warn "Review terraform.tfvars and update remaining YOUR_* placeholders"
        } else {
            Write-Warn "Template not found: $tfvarsExample — skipping terraform.tfvars generation"
        }
    }
}

# ── Step 6: Terraform init ────────────────────────────────────────────────────
Write-Step "Step 6/6 — Initialize Terraform"

if ($SkipInit) {
    Write-Info "Skipping terraform init (-SkipInit flag set)"
} elseif ($DryRun) {
    Write-Info "[DRY RUN] Would run: terraform -chdir=$TfDir init -backend-config=backend.hcl"
} else {
    Write-Info "Running terraform init..."
    terraform "-chdir=$TfDir" init "-backend-config=$backendFile"
    Write-Ok "Terraform initialized"
}

# ── Done ──────────────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host "  Bootstrap complete!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Next steps:" -ForegroundColor White
Write-Host "  1. Review and edit:  iac\TF\terraform.tfvars" -ForegroundColor White
Write-Host "     - Update any remaining YOUR_* placeholders" -ForegroundColor White
Write-Host "     - Verify IP ranges and redirect URIs" -ForegroundColor White
Write-Host "  2. (Optional) Grant deployment permissions:" -ForegroundColor White
Write-Host "     .\scripts\bootstrap-permissions.ps1" -ForegroundColor White
Write-Host "  3. Plan:   terraform -chdir=iac\TF plan" -ForegroundColor White
Write-Host "  4. Apply:  terraform -chdir=iac\TF apply" -ForegroundColor White
Write-Host ""

if ($DryRun) {
    Write-Warn "This was a dry run — no changes were made."
    Write-Host "Re-run without -DryRun to execute."
}
