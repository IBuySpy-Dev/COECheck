<#!
.SYNOPSIS
  Imports existing Azure Role Assignments into Terraform state to resolve 409 RoleAssignmentExists conflicts.

.DESCRIPTION
  Looks up role assignments for:
    - module.security.azurerm_role_assignment.storage_blob_contributor
    - module.security.azurerm_role_assignment.search_contributor
    - module.cosmos_db.azurerm_role_assignment.user_account_reader

  It discovers scopes and principals using your current Azure context and the names defined by this repo's Terraform modules.

.PARAMETER ResourceGroupName
  The resource group containing the COECheck resources.

.PARAMETER AppName
  The App Service name (used to derive the user-assigned identity name: id-<AppName>).

.PARAMETER ManagedStorageAccountName
  The managed storage account name (scope for Storage Blob Data Contributor).

.PARAMETER SearchServiceName
  The Azure Cognitive Search service name.

.PARAMETER CosmosAccountName
  The Cosmos DB account name.

.PARAMETER TerraformDir
  Path to the Terraform working directory (contains .tf files).

.EXAMPLE
  ./import-existing-role-assignments.ps1 -ResourceGroupName rg-REDACTED -AppName app-REDACTED -ManagedStorageAccountName st-REDACTEDmi -SearchServiceName srch-coecheck-44729 -CosmosAccountName cosmos-REDACTED
#>

[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)] [string] $ResourceGroupName,
  [Parameter(Mandatory = $true)] [string] $AppName,
  [Parameter(Mandatory = $true)] [string] $ManagedStorageAccountName,
  [Parameter(Mandatory = $true)] [string] $SearchServiceName,
  [Parameter(Mandatory = $true)] [string] $CosmosAccountName,
  [Parameter(Mandatory = $false)] [string] $TerraformDir = "f:\\Git\\COECheck\\iac\\TF"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Assert-Tool {
  param([string] $Name)
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "Required tool not found on PATH: $Name"
  }
}

Assert-Tool az
Assert-Tool terraform

# Resolve resource IDs
Write-Host "Resolving resource IDs..."
$storageId = az storage account show -g $ResourceGroupName -n $ManagedStorageAccountName --query id -o tsv
# Resolve Search service using az resource show (works without requiring extra extensions)
$searchId  = az resource show -g $ResourceGroupName -n $SearchServiceName --resource-type Microsoft.Search/searchServices --query id -o tsv
# Use generic resource show for Cosmos DB to avoid extension-specific command issues
$cosmosId  = az resource show -g $ResourceGroupName -n $CosmosAccountName --resource-type Microsoft.DocumentDB/databaseAccounts --query id -o tsv

if (-not $storageId) { throw "Storage account not found: $ManagedStorageAccountName in RG $ResourceGroupName" }
if (-not $searchId)  { throw "Search service not found: $SearchServiceName in RG $ResourceGroupName" }
if (-not $cosmosId)  { throw "Cosmos DB account not found: $CosmosAccountName in RG $ResourceGroupName" }

Write-Host "  Storage: $storageId"
Write-Host "  Search:  $searchId"
Write-Host "  Cosmos:  $cosmosId"

# Resolve principals
$identityName = "id-$AppName"
$miPrincipalId = az identity show -g $ResourceGroupName -n $identityName --query principalId -o tsv
if (-not $miPrincipalId) { throw "Managed Identity principal not found: $identityName in RG $ResourceGroupName" }
$userObjectId = az ad signed-in-user show --query id -o tsv
if (-not $userObjectId) { throw "Unable to resolve signed-in user's objectId via 'az ad signed-in-user show'" }

Write-Host "Principals:"
Write-Host "  Managed Identity principalId: $miPrincipalId"
Write-Host "  Current User objectId      : $userObjectId"

# Query existing role assignments
Write-Host "Querying existing role assignments..."
$raStorage = az role assignment list --assignee-object-id $miPrincipalId --role "Storage Blob Data Contributor" --scope $storageId --query "[0].id" -o tsv
$raSearch  = az role assignment list --assignee-object-id $miPrincipalId --role "Search Service Contributor" --scope $searchId  --query "[0].id" -o tsv
$raCosUsr  = az role assignment list --assignee-object-id $userObjectId --role "Cosmos DB Account Reader Role" --scope $cosmosId --query "[0].id" -o tsv

Write-Host "Found IDs (blank means not found):"
Write-Host "  Storage Blob Data Contributor: $raStorage"
Write-Host "  Search Service Contributor   : $raSearch"
Write-Host "  Cosmos User Account Reader   : $raCosUsr"

# Import into Terraform state
Push-Location $TerraformDir
try {
  if ($raStorage) {
    Write-Host "Importing module.security.azurerm_role_assignment.storage_blob_contributor..."
    terraform import "module.security.azurerm_role_assignment.storage_blob_contributor" $raStorage
  } else {
    Write-Host "Skip: No existing Storage Blob Data Contributor role assignment found."
  }

  if ($raSearch) {
    Write-Host "Importing module.security.azurerm_role_assignment.search_contributor..."
    terraform import "module.security.azurerm_role_assignment.search_contributor" $raSearch
  } else {
    Write-Host "Skip: No existing Search Service Contributor role assignment found."
  }

  if ($raCosUsr) {
    Write-Host "Importing module.cosmos_db.azurerm_role_assignment.user_account_reader..."
    terraform import "module.cosmos_db.azurerm_role_assignment.user_account_reader" $raCosUsr
  } else {
    Write-Host "Skip: No existing Cosmos DB Account Reader (user) role assignment found."
  }

  Write-Host "Running terraform plan to verify state after imports..."
  terraform plan -out tfplan_after_import
}
finally {
  Pop-Location
}

Write-Host "Done. Review output above. If no errors, run: terraform apply tfplan_after_import" -ForegroundColor Green
