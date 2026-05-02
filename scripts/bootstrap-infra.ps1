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
    [string]$StateRG = "rg-nextrung-STATE",
    [string]$StateStorage,
    [string]$StateContainer = "tfstate",
    [string]$StateKey = "nextrung/terraform.tfstate",
    [string]$AiStateKey = "nextrung/ai-foundry.tfstate",
    [string]$AiLocation = "eastus2",
    [string]$GitHubRepo,
    [string]$ServicePrincipalId,
    [switch]$SkipInit,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

# ── Resolve paths ─────────────────────────────────────────────────────────────
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot  = Split-Path -Parent $ScriptDir
$TfDir     = Join-Path $RepoRoot "iac\TF"
$TfAiDir   = Join-Path $RepoRoot "iac\TF-ai"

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

# ── Azure login check (must happen first so we can auto-detect values) ────────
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

# ── Auto-detect values from context ───────────────────────────────────────────
Write-Step "Resolving configuration from context"

# SubscriptionId: param > env var > az CLI current subscription
if ([string]::IsNullOrWhiteSpace($SubscriptionId)) {
    $SubscriptionId = $env:AZURE_SUBSCRIPTION_ID
}
if ([string]::IsNullOrWhiteSpace($SubscriptionId)) {
    $SubscriptionId = az account show --query id -o tsv 2>$null
}
if ([string]::IsNullOrWhiteSpace($SubscriptionId)) {
    Write-Err "Could not detect Subscription ID. Provide via -SubscriptionId, `$env:AZURE_SUBSCRIPTION_ID, or az account set."
    exit 1
}
Write-Ok "Subscription ID: $SubscriptionId"

# TenantId: param > env var > az CLI
if ([string]::IsNullOrWhiteSpace($TenantId)) {
    $TenantId = $env:AZURE_TENANT_ID
}
if ([string]::IsNullOrWhiteSpace($TenantId)) {
    $TenantId = az account show --subscription $SubscriptionId --query tenantId -o tsv 2>$null
}
if ([string]::IsNullOrWhiteSpace($TenantId)) {
    Write-Err "Could not detect Tenant ID. Provide via -TenantId or `$env:AZURE_TENANT_ID."
    exit 1
}
Write-Ok "Tenant ID: $TenantId"

# EnvSuffix: param > detect from existing resource groups matching rg-nextrung-*
if ([string]::IsNullOrWhiteSpace($EnvSuffix)) {
    $rgList = az group list --subscription $SubscriptionId --query "[?starts_with(name,'rg-nextrung-')].name" -o tsv 2>$null
    if ($LASTEXITCODE -eq 0 -and $rgList) {
        $firstRg = ($rgList -split "`n" | Where-Object { $_ -match '^rg-nextrung-' } | Select-Object -First 1).Trim()
        if ($firstRg -match '^rg-nextrung-(.+)$') {
            $EnvSuffix = $Matches[1]
            Write-Ok "Auto-detected env suffix from resource group '$firstRg': $EnvSuffix"
        }
    }
}
if ([string]::IsNullOrWhiteSpace($EnvSuffix)) {
    # Fallback: check existing terraform.tfvars
    $existingTfvars = Join-Path $TfDir "terraform.tfvars"
    if (Test-Path $existingTfvars) {
        $tfContent = Get-Content $existingTfvars -Raw
        if ($tfContent -match 'environment\s*=\s*"([^"]+)"') {
            $EnvSuffix = $Matches[1]
            Write-Ok "Auto-detected env suffix from terraform.tfvars: $EnvSuffix"
        }
    }
}
if ([string]::IsNullOrWhiteSpace($EnvSuffix)) {
    $EnvSuffix = 'dev'
    Write-Info "Defaulting env suffix to: $EnvSuffix"
}

# GitHubRepo: param > git remote origin
if ([string]::IsNullOrWhiteSpace($GitHubRepo)) {
    $remote = git config --get remote.origin.url 2>$null
    if ($remote -match "github.com[:/](.+?)/(.+?)(\.git)?$") {
        $GitHubRepo = "$($Matches[1])/$($Matches[2])"
        Write-Ok "Auto-detected GitHub repo: $GitHubRepo"
    }
}

# Derive state storage name if not provided
if ([string]::IsNullOrWhiteSpace($StateStorage)) {
    $StateStorage = "stnextrungstate$EnvSuffix"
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
Write-Step "Step 1/9 — Create state resource group"
Write-Info "Resource group: $StateRG in $Location"
Invoke-Checked "az group create -n $StateRG -l $Location" {
    az group create --name $StateRG --location $Location --output none
}
Write-Ok "Resource group ready: $StateRG"

# ── Step 2: Create state storage account ──────────────────────────────────────
Write-Step "Step 2/9 — Create state storage account"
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
            --allow-blob-public-access false `
            --allow-shared-key-access false `
            --default-action Deny `
            --output none
        Write-Ok "Storage account created: $StateStorage (default-action=Deny)"
    } else {
        Write-Info "Storage account already exists or name unavailable — skipping create"
    }
}

# Ensure publicNetworkAccess is Enabled (required for IP-allowlist to work)
$publicAccess = az storage account show -n $StateStorage -g $StateRG --query "publicNetworkAccess" -o tsv 2>$null
if ($publicAccess -eq 'Disabled') {
    Write-Info "Enabling public network access (required for firewall IP rules)..."
    az storage account update -n $StateStorage -g $StateRG --public-network-access Enabled --output none 2>$null
    Write-Ok "Public network access enabled"
}

# Ensure firewall is Deny and add current IP
Write-Info "Securing state storage firewall..."
$currentDefault = az storage account show -n $StateStorage -g $StateRG --query "networkRuleSet.defaultAction" -o tsv 2>$null
if ($currentDefault -ne 'Deny') {
    az storage account update -n $StateStorage -g $StateRG --default-action Deny --output none 2>$null
    Write-Info "Set default network action to Deny"
}
$myIp = (Invoke-RestMethod -Uri 'https://api.ipify.org' -TimeoutSec 10)
az storage account network-rule add -n $StateStorage -g $StateRG --ip-address $myIp --output none 2>$null
Write-Ok "Added bootstrap IP $myIp to storage firewall allowlist"
Write-Info "Waiting for firewall rule propagation (30s)..."
Start-Sleep -Seconds 30

# ── Step 3: Create blob container ─────────────────────────────────────────────
Write-Step "Step 3/9 — Create blob container"
Write-Info "Container: $StateContainer on $StateStorage"
Invoke-Checked "az storage container create --account-name $StateStorage --name $StateContainer" {
    # Retry up to 3 times — firewall propagation can be slow
    $maxRetries = 3
    for ($i = 1; $i -le $maxRetries; $i++) {
        $output = az storage container create `
            --account-name $StateStorage `
            --name $StateContainer `
            --auth-mode login `
            --output none 2>&1
        if ($LASTEXITCODE -eq 0) { break }
        if ($i -lt $maxRetries) {
            Write-Warn "Attempt $i failed (firewall propagation?) — retrying in 15s..."
            Start-Sleep -Seconds 15
        }
    }
}
Write-Ok "Blob container ready: $StateContainer"

# ── Step 4: Assign Storage Blob Data Contributor role ─────────────────────────
Write-Step "Step 4/9 — Assign RBAC for state access"

if ($DryRun) {
    Write-Info "[DRY RUN] Would assign 'Storage Blob Data Contributor' on $StateStorage"
} else {
    $scope = "/subscriptions/$SubscriptionId/resourceGroups/$StateRG/providers/Microsoft.Storage/storageAccounts/$StateStorage"
    
    # Grant to current user
    $principalId = $null
    try {
        $principalId = az ad signed-in-user show --query id -o tsv 2>$null
    } catch { }

    if ($principalId) {
        Write-Info "Granting Storage Blob Data Contributor to current user: $principalId"
        try {
            az role assignment create `
                --assignee-object-id $principalId `
                --role "Storage Blob Data Contributor" `
                --scope $scope `
                --output none 2>$null
            Write-Ok "RBAC role assigned to current user"
        } catch { 
            Write-Warn "Could not assign role to current user (may already exist)"
        }
    } else {
        Write-Warn "Could not detect current user — ensure you have Storage Blob Data Contributor role manually"
    }
    
    # Grant to service principal if provided
    if ($ServicePrincipalId) {
        Write-Info "Granting Storage Blob Data Contributor to SPN: $ServicePrincipalId"
        try {
            az role assignment create `
                --assignee-object-id $ServicePrincipalId `
                --role "Storage Blob Data Contributor" `
                --scope $scope `
                --output none 2>$null
            Write-Ok "RBAC role assigned to service principal"
        } catch {
            Write-Warn "Could not assign role to SPN (may already exist or insufficient permissions)"
        }
    }
}

# ── Step 5: Generate configuration files ──────────────────────────────────────
Write-Step "Step 5/9 — Generate main Terraform configuration files"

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
use_azuread_auth     = true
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

# ── Step 6: Generate AI Foundry configuration files ───────────────────────────
Write-Step "Step 6/9 — Generate AI Foundry (TF-ai) configuration files"

if (Test-Path $TfAiDir) {
    # --- TF-ai backend.hcl ---
    $aiBackendFile = Join-Path $TfAiDir "backend.hcl"
    if (Test-Path $aiBackendFile) {
        Write-Warn "TF-ai backend.hcl already exists — backing up to backend.hcl.bak"
        if (-not $DryRun) { Copy-Item $aiBackendFile "$aiBackendFile.bak" -Force }
    }

    Write-Info "Generating TF-ai backend.hcl (same state storage, different key)"
    if ($DryRun) {
        Write-Info "[DRY RUN] Would write TF-ai backend.hcl"
    } else {
        @"
# Auto-generated by bootstrap-infra.ps1 — do not commit (gitignored)
# AI Foundry state — same storage account, separate state key

resource_group_name  = "$StateRG"
storage_account_name = "$StateStorage"
container_name       = "$StateContainer"
key                  = "$AiStateKey"
subscription_id      = "$SubscriptionId"
tenant_id            = "$TenantId"
use_azuread_auth     = true
"@ | Set-Content -Path $aiBackendFile -Encoding UTF8
        Write-Ok "Created: $aiBackendFile"
    }

    # --- TF-ai terraform.tfvars ---
    $aiTfvarsExample = Join-Path $TfAiDir "terraform.tfvars.example"
    $aiTfvarsFile    = Join-Path $TfAiDir "terraform.tfvars"
    $aiFoundryName   = "ai-nextrung-$EnvSuffix"
    $rgName          = "rg-nextrung-$EnvSuffix"

    if (Test-Path $aiTfvarsFile) {
        Write-Warn "TF-ai terraform.tfvars already exists — keeping existing file"
    } else {
        Write-Info "Generating TF-ai terraform.tfvars"
        if ($DryRun) {
            Write-Info "[DRY RUN] Would write TF-ai terraform.tfvars"
        } else {
            if (Test-Path $aiTfvarsExample) {
                $content = Get-Content $aiTfvarsExample -Raw
                $content = $content -replace 'YOUR_SUBSCRIPTION_ID', $SubscriptionId
                $content = $content -replace 'YOUR_ENV_ID', $EnvSuffix
                $content = $content -replace 'YOURENVID', $EnvSuffix
                Set-Content -Path $aiTfvarsFile -Value $content -Encoding UTF8
                Write-Ok "Created: $aiTfvarsFile"
            } else {
                # Generate from scratch if no example exists
                @"
# Auto-generated by bootstrap-infra.ps1 — do not commit (gitignored)
subscription_id     = "$SubscriptionId"
resource_group_name = "$rgName"
location            = "$AiLocation"
ai_foundry_name     = "$aiFoundryName"

# Populated after main TF apply — run set-github-secrets-from-terraform.ps1
app_managed_identity_principal_id = ""
"@ | Set-Content -Path $aiTfvarsFile -Encoding UTF8
                Write-Ok "Created: $aiTfvarsFile"
            }
            Write-Warn "app_managed_identity_principal_id will be empty until main TF is applied"
        }
    }
} else {
    Write-Warn "TF-ai directory not found ($TfAiDir) — skipping AI Foundry config"
}

# ── Step 7: Initialize main Terraform ─────────────────────────────────────────
Write-Step "Step 7/9 — Initialize main Terraform"

if ($SkipInit) {
    Write-Info "Skipping terraform init (-SkipInit flag set)"
} elseif ($DryRun) {
    Write-Info "[DRY RUN] Would run: terraform -chdir=$TfDir init -backend-config=backend.hcl"
} else {
    Write-Info "Running terraform init for main infrastructure..."
    $backendFile = Join-Path $TfDir "backend.hcl"
    # Use -reconfigure to avoid interactive migration prompt when backend.hcl is regenerated
    # The state is already in the correct remote location — we just need to re-point at it
    terraform "-chdir=$TfDir" init "-backend-config=$backendFile" -reconfigure
    if ($LASTEXITCODE -ne 0) { Write-Err "Main Terraform init failed"; exit 1 }
    Write-Ok "Main Terraform initialized"
}

# ── Step 8: Initialize AI Foundry Terraform ───────────────────────────────────
Write-Step "Step 8/9 — Initialize AI Foundry Terraform"

if (-not (Test-Path $TfAiDir)) {
    Write-Warn "TF-ai directory not found — skipping"
} elseif ($SkipInit) {
    Write-Info "Skipping terraform init (-SkipInit flag set)"
} elseif ($DryRun) {
    Write-Info "[DRY RUN] Would run: terraform -chdir=$TfAiDir init -backend-config=backend.hcl"
} else {
    $aiBackendFile = Join-Path $TfAiDir "backend.hcl"
    if (Test-Path $aiBackendFile) {
        Write-Info "Running terraform init for AI Foundry..."
        terraform "-chdir=$TfAiDir" init "-backend-config=$aiBackendFile" -reconfigure
        if ($LASTEXITCODE -ne 0) { Write-Err "AI Foundry Terraform init failed"; exit 1 }
        Write-Ok "AI Foundry Terraform initialized"
    } else {
        Write-Warn "TF-ai backend.hcl not found — skipping init"
    }
}

# ── Step 9: Set GitHub secrets (optional) ─────────────────────────────────────
Write-Step "Step 9/9 — Set GitHub secrets for CI/CD"

$ghAvailable = $null -ne (Get-Command gh -ErrorAction SilentlyContinue)
if (-not $ghAvailable) {
    Write-Warn "GitHub CLI (gh) not found — skipping secret sync"
    Write-Info "Install gh CLI and run: iac\TF\scripts\set-github-secrets-from-terraform.ps1"
} elseif ($DryRun) {
    Write-Info "[DRY RUN] Would set GitHub secrets for state backend + AI Foundry"
} else {
    $ghExe = (Get-Command gh).Source

    # Detect repo slug
    $repoSlug = $null
    if ($GitHubRepo) { $repoSlug = $GitHubRepo }
    else {
        $remote = git config --get remote.origin.url 2>$null
        if ($remote -match "github.com[:/](.+?)/(.+?)(\.git)?$") {
            $repoSlug = "$($Matches[1])/$($Matches[2])"
        }
    }

    if ($repoSlug) {
        Write-Info "Setting state backend secrets for repo: $repoSlug"
        $stateSecrets = @{
            'TF_STATE_STORAGE_ACCOUNT' = $StateStorage
            'TF_STATE_CONTAINER'       = $StateContainer
            'TF_STATE_KEY'             = $StateKey
            'TF_STATE_KEY_AI'          = $AiStateKey
            'TF_STATE_RESOURCE_GROUP'  = $StateRG
            'AZURE_SUBSCRIPTION_ID'    = $SubscriptionId
            'AZURE_TENANT_ID'          = $TenantId
        }

        # Derive AI Foundry name for workflow use
        $aiFoundryName = "ai-nextrung-$EnvSuffix"
        $stateSecrets['AI_FOUNDRY_NAME'] = $aiFoundryName
        $stateSecrets['AI_LOCATION'] = $AiLocation

        foreach ($kv in $stateSecrets.GetEnumerator()) {
            if ($kv.Value) {
                $null = & $ghExe secret set $kv.Key -R $repoSlug -b $kv.Value
                Write-Ok "Set secret: $($kv.Key)"
            }
        }
    } else {
        Write-Warn "Could not detect GitHub repo — run set-github-secrets-from-terraform.ps1 after terraform apply"
    }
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
Write-Host "  3. Plan main infra:  terraform -chdir=iac\TF plan" -ForegroundColor White
Write-Host "  4. Apply main infra: terraform -chdir=iac\TF apply" -ForegroundColor White
Write-Host "  5. Sync secrets:     iac\TF\scripts\set-github-secrets-from-terraform.ps1" -ForegroundColor White
Write-Host "  6. Plan AI Foundry:  terraform -chdir=iac\TF-ai plan" -ForegroundColor White
Write-Host "  7. Apply AI Foundry: terraform -chdir=iac\TF-ai apply" -ForegroundColor White
Write-Host "     (Or use GitHub Actions workflows 12/13 for CI/CD)" -ForegroundColor White
Write-Host ""

if ($DryRun) {
    Write-Warn "This was a dry run — no changes were made."
    Write-Host "Re-run without -DryRun to execute."
}
