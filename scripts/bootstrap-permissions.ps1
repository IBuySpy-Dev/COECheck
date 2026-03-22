# Bootstrap script to grant necessary permissions for NextRung deployment
# This script must be run by an Azure administrator before running Terraform

param(
    [string]$SubscriptionId = $env:AZURE_SUBSCRIPTION_ID,
    [string]$ServicePrincipalId = $env:AZURE_CLIENT_ID
)

# Function to check if we're authenticated
function Test-AzureAuth {
    try {
        $null = az account show --output none
        return $true
    }
    catch {
        return $false
    }
}

# Function to get current user object ID
function Get-CurrentUserObjectId {
    try {
        $currentUser = az account show --query user.name --output tsv
        if ($currentUser) {
            $objectId = az ad user show --id $currentUser --query id --output tsv 2>$null
            if (-not $objectId) {
                $objectId = az ad signed-in-user show --query id --output tsv 2>$null
            }
            return $objectId
        }
        else {
            return az ad signed-in-user show --query id --output tsv 2>$null
        }
    }
    catch {
        return $null
    }
}

# Function to assign role with error handling
function Set-RoleAssignment {
    param(
        [string]$Assignee,
        [string]$Role,
        [string]$Scope,
        [string]$Description
    )
    
    Write-Host "🔄 Assigning '$Role' to $Description..." -ForegroundColor Cyan
    
    try {
        az role assignment create --assignee $Assignee --role $Role --scope $Scope --output none
        Write-Host "✅ Successfully assigned '$Role' to $Description" -ForegroundColor Green
    }
    catch {
        # Check if assignment already exists
        try {
            $existing = az role assignment list --assignee $Assignee --role $Role --scope $Scope --query "[0].roleDefinitionName" --output tsv
            if ($existing) {
                Write-Host "ℹ️  '$Role' already assigned to $Description" -ForegroundColor Yellow
            }
            else {
                Write-Host "⚠️  Failed to assign '$Role' to $Description (may lack permissions or role already exists)" -ForegroundColor Yellow
            }
        }
        catch {
            Write-Host "⚠️  Failed to assign '$Role' to $Description (may lack permissions or role already exists)" -ForegroundColor Yellow
        }
    }
}

# Function to assign Azure AD directory role
function Set-AzureADRole {
    param(
        [string]$PrincipalId,
        [string]$RoleName,
        [string]$Description
    )
    
    Write-Host "🔄 Assigning Azure AD role '$RoleName' to $Description..." -ForegroundColor Cyan
    
    try {
        # For now, we'll just inform the user to do this manually
        Write-Host "⚠️  Azure AD role assignment requires manual intervention:" -ForegroundColor Yellow
        Write-Host "   1. Go to Azure Portal > Azure Active Directory > Roles and administrators" -ForegroundColor White
        Write-Host "   2. Find '$RoleName' role" -ForegroundColor White
        Write-Host "   3. Add assignment for principal ID: $PrincipalId" -ForegroundColor White
    }
    catch {
        Write-Host "⚠️  Failed to assign Azure AD role '$RoleName' to $Description" -ForegroundColor Yellow
    }
}

# Main function
function Main {
    Write-Host "🚀 NextRung Deployment Permission Bootstrap" -ForegroundColor Blue
    Write-Host "==========================================" -ForegroundColor Blue
    
    # Check authentication
    if (-not (Test-AzureAuth)) {
        Write-Host "❌ Not authenticated to Azure. Please run 'az login' first." -ForegroundColor Red
        exit 1
    }
    
    # Get subscription ID if not provided
    if (-not $SubscriptionId) {
        $SubscriptionId = az account show --query id --output tsv
        Write-Host "ℹ️  Using subscription: $SubscriptionId" -ForegroundColor Yellow
    }
    
    # Get current user object ID
    $CurrentUserObjectId = Get-CurrentUserObjectId
    
    if (-not $CurrentUserObjectId) {
        Write-Host "❌ Could not determine current user object ID" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "ℹ️  Current user object ID: $CurrentUserObjectId" -ForegroundColor Yellow
    
    # Define scopes
    $SubscriptionScope = "/subscriptions/$SubscriptionId"
    
    Write-Host ""
    Write-Host "📋 Granting Azure Resource Management Permissions" -ForegroundColor Blue
    Write-Host "================================================" -ForegroundColor Blue
    
    # Grant current user necessary Azure permissions
    Set-RoleAssignment -Assignee $CurrentUserObjectId -Role "Contributor" -Scope $SubscriptionScope -Description "current user"
    Set-RoleAssignment -Assignee $CurrentUserObjectId -Role "User Access Administrator" -Scope $SubscriptionScope -Description "current user"
    
    # If service principal ID is provided, grant it permissions too
    if ($ServicePrincipalId -and $ServicePrincipalId -ne $CurrentUserObjectId) {
        Write-Host ""
        Write-Host "📋 Granting Service Principal Permissions" -ForegroundColor Blue
        Write-Host "=========================================" -ForegroundColor Blue
        Write-Host "ℹ️  Service Principal ID: $ServicePrincipalId" -ForegroundColor Yellow
        
        Set-RoleAssignment -Assignee $ServicePrincipalId -Role "Contributor" -Scope $SubscriptionScope -Description "service principal"
        Set-RoleAssignment -Assignee $ServicePrincipalId -Role "User Access Administrator" -Scope $SubscriptionScope -Description "service principal"
        
        Write-Host ""
        Write-Host "📋 Azure AD Permissions Required" -ForegroundColor Blue
        Write-Host "===============================" -ForegroundColor Blue
        
        # Inform about Azure AD roles
        Set-AzureADRole -PrincipalId $ServicePrincipalId -RoleName "Application Administrator" -Description "service principal"
        Set-AzureADRole -PrincipalId $CurrentUserObjectId -RoleName "Application Administrator" -Description "current user"
    }
    
    Write-Host ""
    Write-Host "✅ Permission bootstrap completed!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📝 Next Steps:" -ForegroundColor Blue
    Write-Host "1. Run Terraform plan to verify permissions: terraform plan" -ForegroundColor White
    Write-Host "2. Run Terraform apply to deploy infrastructure: terraform apply" -ForegroundColor White
    Write-Host ""
    Write-Host "⚠️  Note: Azure AD Application Administrator role must be assigned manually:" -ForegroundColor Yellow
    Write-Host "   - Go to Azure Portal > Azure Active Directory > Roles and administrators" -ForegroundColor White
    Write-Host "   - Find 'Application Administrator' role and assign to:" -ForegroundColor White
    Write-Host "     - Current user: $CurrentUserObjectId" -ForegroundColor White
    if ($ServicePrincipalId) {
        Write-Host "     - Service principal: $ServicePrincipalId" -ForegroundColor White
    }
}

# Run main function
Main
