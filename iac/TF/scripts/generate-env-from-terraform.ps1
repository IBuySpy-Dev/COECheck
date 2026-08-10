#Requires -Version 5.1
<#!
.SYNOPSIS
Generates app/.env from Terraform root outputs (MI-first, no secrets committed).

.DESCRIPTION
Reads `terraform output -json` from the Terraform directory and writes a local .env file
for the Node/Express app under app/.env. Values are mapped from known outputs and
reasonable defaults. Sensitive values like app_client_secret are never written.

.PARAMETER TerraformDir
Path to the Terraform working directory containing state (default: script parent ..\).

.PARAMETER AITerraformDir
Path to the AI Foundry Terraform directory (default: ..\TF-ai). If this directory
exists and has state, AI Foundry outputs will be included in the .env file.

.PARAMETER AppDir
Path to the app directory containing server.js (default: ..\..\app).

.PARAMETER OutputPath
Explicit path for the .env file (default: <AppDir>\ .env).

.EXAMPLE
PS> ./generate-env-from-terraform.ps1

.EXAMPLE
PS> ./generate-env-from-terraform.ps1 -AITerraformDir ..\..\TF-ai

.EXAMPLE
!#>
[CmdletBinding()]
param(
    [string]$TerraformDir,
    [string]$AITerraformDir,
    [string]$AppDir,
    [string]$OutputPath
)

function Write-Info($msg) { Write-Host "[env-gen] $msg" -ForegroundColor Cyan }
function Write-Warn($msg) { Write-Warning "[env-gen] $msg" }

try {
    # Resolve directories
    $ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
    if (-not $TerraformDir) { $TerraformDir = Resolve-Path (Join-Path $ScriptDir "..") }
    if (-not $AppDir) {
        $repoRoot = Resolve-Path (Join-Path $ScriptDir "..\..\..")
        $AppDir = Join-Path $repoRoot "app"
    }
    if (-not $OutputPath) { $OutputPath = Join-Path $AppDir ".env" }

    Write-Info "TerraformDir: $TerraformDir"
    Write-Info "AppDir: $AppDir"
    Write-Info ".env path: $OutputPath"

    if (-not (Test-Path $TerraformDir)) { throw "TerraformDir not found: $TerraformDir" }
    if (-not (Test-Path $AppDir)) { throw "AppDir not found: $AppDir" }

    Push-Location $TerraformDir
    try {
        # Query root outputs as JSON
        $tfJson = & terraform output -json 2>$null
        if (-not $tfJson) {
            throw "No Terraform outputs found. Run 'terraform output -json' after a successful apply."
        }
        $outputs = $tfJson | ConvertFrom-Json
    } finally {
        Pop-Location
    }

    # Helper to fetch output value safely
    function Get-OutVal([string]$name) {
        if ($outputs.PSObject.Properties.Name -contains $name) {
            return $outputs.$name.value
        }
        return $null
    }

    # Attempt to fetch tenant id via Azure CLI (optional)
    $tenantId = $null
    try {
        $azPath = Get-Command az -ErrorAction SilentlyContinue
        if ($azPath) {
            $tenantId = az account show --query tenantId -o tsv 2>$null
        }
    } catch { }

    # Compose env map from outputs
    $deploymentSummary = Get-OutVal -name 'deployment_summary'

    $envMap = [ordered]@{}
    $envMap.AZURE_STORAGE_ACCOUNT = Get-OutVal 'managed_storage_account_name'
    $envMap.AZURE_STORAGE_URL     = Get-OutVal 'managed_storage_url'
    $envMap.AZURE_CDN_URL         = Get-OutVal 'cdn_endpoint_url'

    # App Insights (sensitive in TF, but local .env is gitignored). Wire same component
    # used by App Service + ACA so local production-like runs emit to the shared resource.
    $envMap.APPLICATIONINSIGHTS_CONNECTION_STRING = Get-OutVal 'app_insights_connection_string'
    $envMap.APPINSIGHTS_INSTRUMENTATIONKEY        = Get-OutVal 'app_insights_instrumentation_key'
    $envMap.APPINSIGHTS_CLOUD_ROLE_NAME           = 'nextrung-local'

    # Azure Search name may not be exported at root – leave blank if missing
    $envMap.AZURE_SEARCH_NAME     = Get-OutVal 'search_service_name'

    # App Service
    $envMap.WEBSITE_NODE_DEFAULT_VERSION = '~20'

    # Cosmos DB
    $cosmosEndpoint = (Get-OutVal 'cosmos_db_endpoint')
    if (-not $cosmosEndpoint -and $deploymentSummary) { $cosmosEndpoint = $deploymentSummary.cosmos_db_endpoint }
    $envMap.COSMOS_DB_ENDPOINT = $cosmosEndpoint

    $cosmosDbName = (Get-OutVal 'cosmos_database_name')
    if (-not $cosmosDbName -and $deploymentSummary) { $cosmosDbName = $deploymentSummary.cosmos_database_name }
    $envMap.COSMOS_DB_DATABASE = $cosmosDbName
    $envMap.COSMOS_DB_CONTAINER = 'assessments'

    # MI-first posture
    $envMap.USE_MANAGED_IDENTITY = 'true'
    $envMap.ALLOW_COSMOS_KEY_FALLBACK = 'false'

    # Managed identity client id (for DefaultAzureCredential if UAMI is used)
    $envMap.AZURE_CLIENT_ID = (Get-OutVal 'user_assigned_identity_client_id')

    # AAD app registration client id (if app auth is used somewhere)
    $envMap.AAD_CLIENT_ID = (Get-OutVal 'app_client_id')
    $envMap.AAD_TENANT_ID = if ($tenantId) { $tenantId } else { '<your-tenant-id-guid>' }
    # Intentionally exclude AAD_CLIENT_SECRET

    # Optional base URL for app references
    $envMap.APP_BASE_URL = (Get-OutVal 'app_service_url')

    # AI Foundry — values come from the SEPARATE iac/TF-ai deployment
    # If AITerraformDir is provided (or exists at default location), read outputs from there
    if (-not $AITerraformDir) { $AITerraformDir = Resolve-Path (Join-Path $ScriptDir "..\..\TF-ai") -ErrorAction SilentlyContinue }
    $aiOutputs = $null
    if ($AITerraformDir -and (Test-Path $AITerraformDir)) {
        Write-Info "Reading AI Foundry outputs from: $AITerraformDir"
        Push-Location $AITerraformDir
        try {
            $aiJson = & terraform output -json 2>$null
            if ($aiJson) { $aiOutputs = $aiJson | ConvertFrom-Json }
        } catch {
            Write-Warn "Could not read AI Foundry outputs (TF-ai may not be deployed yet)"
        } finally {
            Pop-Location
        }
    } else {
        Write-Info "AI Foundry directory not found — skipping AI vars (deploy iac/TF-ai/ first)"
    }

    function Get-AIOutVal([string]$name) {
        if ($aiOutputs -and $aiOutputs.PSObject.Properties.Name -contains $name) {
            return $aiOutputs.$name.value
        }
        return $null
    }

    $aiEndpoint = Get-AIOutVal 'ai_services_endpoint'
    if ($aiEndpoint) {
        $envMap.AZURE_AI_ENDPOINT   = $aiEndpoint
        $envMap.AZURE_AI_DEPLOYMENT = (Get-AIOutVal 'gpt_deployment_name')
        $envMap.USE_AI_FOUNDRY      = 'true'
    } else {
        # Leave placeholders so the user knows these exist
        $envMap.AZURE_AI_ENDPOINT   = ''
        $envMap.AZURE_AI_DEPLOYMENT = ''
        $envMap.USE_AI_FOUNDRY      = 'false'
    }

    # Server defaults
    $envMap.PORT = '1337'
    $envMap.NODE_ENV = 'production'

    # Render .env content
    $lines = @()
    $lines += "# Generated by scripts/generate-env-from-terraform.ps1 on $(Get-Date -Format o)"
    foreach ($k in $envMap.Keys) {
        $v = $envMap[$k]
        if ($null -eq $v -or "$v" -eq '') {
            $lines += "$k="
        } else {
            # Escape any newlines
            $val = "$v" -replace "`r?`n", ''
            $lines += "$k=$val"
        }
    }

    # Ensure directory exists and write as CRLF (Windows)
    $null = New-Item -ItemType Directory -Force -Path $AppDir | Out-Null
    Set-Content -Path $OutputPath -Value ($lines -join "`r`n") -NoNewline -Encoding UTF8
    Write-Info "Wrote $(Split-Path -Leaf $OutputPath) with $(($envMap.Keys | Measure-Object).Count) entries."

    # Helpful hints
    Write-Host "`nNext steps:" -ForegroundColor Green
    Write-Host "  - Verify values, especially AAD_TENANT_ID and any blanks left for non-exported outputs (e.g., AZURE_SEARCH_NAME)." -ForegroundColor Gray
    Write-Host "  - Start the app from app/: node server.js" -ForegroundColor Gray
}
catch {
    Write-Error $_
    exit 1
}
