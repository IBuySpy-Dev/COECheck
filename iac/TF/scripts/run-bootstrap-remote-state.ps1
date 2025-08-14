param(
  [Parameter(Mandatory=$false)][string]$TfVarsPath = "..\terraform.tfvars",
  [Parameter(Mandatory=$false)][string]$ContainerName = 'tfstate',
  [switch]$AssignRole
)

$ErrorActionPreference = 'Stop'

function Get-TfVarValue([string]$content, [string]$name) {
  $pattern = "^\s*$name\s*=\s*`"([^`"]+)`""
  $m = [regex]::Match($content, $pattern, [System.Text.RegularExpressions.RegexOptions]::Multiline)
  if ($m.Success) { return $m.Groups[1].Value }
  return $null
}

$tfvarsFull = Resolve-Path -LiteralPath $TfVarsPath
$content = Get-Content -Raw -LiteralPath $tfvarsFull

$subscriptionId = Get-TfVarValue $content 'subscription_id'
$tenantId       = Get-TfVarValue $content 'tenant_id'
$rgName         = Get-TfVarValue $content 'resource_group_name'
$location       = Get-TfVarValue $content 'location'

if (-not $subscriptionId -or -not $tenantId -or -not $rgName -or -not $location) {
  throw "Missing required values in $tfvarsFull. Ensure subscription_id, tenant_id, resource_group_name, and location are set."
}

$slug = ($rgName.ToLower() -replace '[^a-z0-9]','')
# Build two names: 'st' + slugTrunc + 'state01'/'state02' (<=24 chars, lowercase alnum)
$suffix1 = 'state01'
$suffix2 = 'state02'
$prefix  = 'st'
$maxSlugLen = 24 - $prefix.Length - $suffix1.Length
if ($slug.Length -gt $maxSlugLen) { $slug = $slug.Substring(0,$maxSlugLen) }
$sa1 = "$prefix$slug$suffix1"
$sa2 = "$prefix$slug$suffix2"

Write-Host "Using RG=$rgName, LOC=$location, SUB=$subscriptionId, TEN=$tenantId" -ForegroundColor Cyan
Write-Host "State accounts: $sa1, $sa2" -ForegroundColor Cyan

$bootstrapPath = Join-Path $PSScriptRoot 'bootstrap-remote-state.ps1'
${argsForBootstrap} = @{
  SubscriptionId      = $subscriptionId
  TenantId            = $tenantId
  ResourceGroupName   = $rgName
  Location            = $location
  StorageAccountNames = @($sa1, $sa2)
  ContainerName       = $ContainerName
}
if ($AssignRole) { $argsForBootstrap.AssignRole = $true }
& $bootstrapPath @argsForBootstrap

