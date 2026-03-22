param(
  [Parameter(Mandatory=$true)][string]$SubscriptionId,
  [Parameter(Mandatory=$true)][string]$TenantId,
  [Parameter(Mandatory=$true)][string]$ResourceGroupName,
  [Parameter(Mandatory=$true)][string]$Location,
  [Parameter(Mandatory=$true)][string[]]$StorageAccountNames,
  [Parameter(Mandatory=$false)][string]$ContainerName = 'tfstate',
  [Parameter(Mandatory=$false)][string]$PrincipalObjectId,
  [switch]$AssignRole
)

$ErrorActionPreference = 'Stop'

function Assert-AzCli {
  if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
    throw 'Azure CLI (az) is required but not found in PATH.'
  }
}

Assert-AzCli

Write-Host "Setting subscription context..." -ForegroundColor Cyan
az account set --subscription $SubscriptionId | Out-Null

if (-not $PrincipalObjectId) {
  try {
    $signedInObjId = az ad signed-in-user show --query id -o tsv 2>$null
    if ($signedInObjId) { $PrincipalObjectId = $signedInObjId }
  } catch {
    Write-Warning "Could not resolve signed-in user object id. Skipping RBAC unless -AssignRole with -PrincipalObjectId is provided."
  }
}

Write-Host "Ensuring resource group $ResourceGroupName in $Location" -ForegroundColor Cyan
az group create -n $ResourceGroupName -l $Location -o none

foreach ($acct in $StorageAccountNames) {
  Write-Host "Ensuring storage account $acct" -ForegroundColor Cyan
  $exists = $false
  try {
    az storage account show -n $acct -g $ResourceGroupName -o none 2>$null
    $exists = $LASTEXITCODE -eq 0
  } catch { $exists = $false }

  if (-not $exists) {
    az storage account create -n $acct -g $ResourceGroupName -l $Location --sku Standard_LRS --kind StorageV2 -o none
  }

  Write-Host "Ensuring blob container $ContainerName on $acct" -ForegroundColor Cyan
  az storage container create --account-name $acct --name $ContainerName --auth-mode login -o none

  if ($AssignRole.IsPresent) {
    if ($PrincipalObjectId) {
      $scope = "/subscriptions/$SubscriptionId/resourceGroups/$ResourceGroupName/providers/Microsoft.Storage/storageAccounts/$acct"
      Write-Host "Granting Storage Blob Data Contributor on $acct to $PrincipalObjectId" -ForegroundColor Cyan
      az role assignment create --assignee-object-id $PrincipalObjectId --role "Storage Blob Data Contributor" --scope $scope -o none
    } else {
      Write-Warning "-AssignRole specified but PrincipalObjectId not resolved/provided. Skipping RBAC for $acct."
    }
  }

  Write-Host "--- backend.hcl snippet for $acct ---" -ForegroundColor Green
  Write-Host "resource_group_name  = '$ResourceGroupName'"
  Write-Host "storage_account_name = '$acct'"
  Write-Host "container_name       = '$ContainerName'"
  Write-Host "key                  = 'nextrung/terraform.tfstate'"
  Write-Host "subscription_id      = '$SubscriptionId'"
  Write-Host "tenant_id            = '$TenantId'"
}

Write-Host "Bootstrap complete." -ForegroundColor Green
