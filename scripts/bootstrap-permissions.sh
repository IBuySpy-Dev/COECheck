#!/bin/bash
# Bootstrap script to grant necessary permissions for NextRung deployment
# This script must be run by an Azure administrator before running Terraform

set -e

# Configuration
SUBSCRIPTION_ID="${AZURE_SUBSCRIPTION_ID:-}"
SERVICE_PRINCIPAL_ID="${AZURE_CLIENT_ID:-}"
CURRENT_USER=$(az account show --query user.name -o tsv 2>/dev/null || echo "")

# Function to check if we're authenticated
check_auth() {
    if ! az account show >/dev/null 2>&1; then
        echo "❌ Not authenticated to Azure. Please run 'az login' first."
        exit 1
    fi
}

# Function to get current user object ID
get_current_user_object_id() {
    if [[ -n "$CURRENT_USER" ]]; then
        az ad user show --id "$CURRENT_USER" --query id -o tsv 2>/dev/null || \
        az ad signed-in-user show --query id -o tsv 2>/dev/null || \
        echo ""
    else
        az ad signed-in-user show --query id -o tsv 2>/dev/null || echo ""
    fi
}

# Function to assign role with error handling
assign_role() {
    local assignee="$1"
    local role="$2"
    local scope="$3"
    local description="$4"
    
    echo "🔄 Assigning '$role' to $description..."
    
    if az role assignment create \
        --assignee "$assignee" \
        --role "$role" \
        --scope "$scope" \
        --output none 2>/dev/null; then
        echo "✅ Successfully assigned '$role' to $description"
    else
        # Check if assignment already exists
        if az role assignment list \
            --assignee "$assignee" \
            --role "$role" \
            --scope "$scope" \
            --query "[0].roleDefinitionName" -o tsv >/dev/null 2>&1; then
            echo "ℹ️  '$role' already assigned to $description"
        else
            echo "⚠️  Failed to assign '$role' to $description (may lack permissions or role already exists)"
        fi
    fi
}

# Function to assign Azure AD directory role
assign_ad_role() {
    local principal_id="$1"
    local role_name="$2"
    local description="$3"
    
    echo "🔄 Assigning Azure AD role '$role_name' to $description..."
    
    # Get role template ID
    local role_template_id=$(az ad sp list --display-name "$role_name" --query "[0].appId" -o tsv 2>/dev/null || echo "")
    
    if [[ -z "$role_template_id" ]]; then
        echo "⚠️  Could not find Azure AD role '$role_name'"
        return 1
    fi
    
    # Try to assign the role (this requires high privileges)
    if command -v az rest >/dev/null 2>&1; then
        # Use REST API for directory role assignment
        local body=$(cat <<EOF
{
    "roleDefinitionId": "$role_template_id",
    "principalId": "$principal_id",
    "directoryScopeId": "/"
}
EOF
)
        
        if echo "$body" | az rest \
            --method POST \
            --url "https://graph.microsoft.com/v1.0/roleManagement/directory/roleAssignments" \
            --body @- \
            --headers "Content-Type=application/json" \
            --output none 2>/dev/null; then
            echo "✅ Successfully assigned Azure AD role '$role_name' to $description"
        else
            echo "⚠️  Failed to assign Azure AD role '$role_name' to $description (requires Global Administrator privileges)"
        fi
    else
        echo "⚠️  Azure CLI REST command not available for Azure AD role assignment"
    fi
}

main() {
    echo "🚀 NextRung Deployment Permission Bootstrap"
    echo "=========================================="
    
    # Check authentication
    check_auth
    
    # Get subscription ID if not provided
    if [[ -z "$SUBSCRIPTION_ID" ]]; then
        SUBSCRIPTION_ID=$(az account show --query id -o tsv)
        echo "ℹ️  Using subscription: $SUBSCRIPTION_ID"
    fi
    
    # Get current user object ID
    CURRENT_USER_OBJECT_ID=$(get_current_user_object_id)
    
    if [[ -z "$CURRENT_USER_OBJECT_ID" ]]; then
        echo "❌ Could not determine current user object ID"
        exit 1
    fi
    
    echo "ℹ️  Current user object ID: $CURRENT_USER_OBJECT_ID"
    
    # Define scopes
    SUBSCRIPTION_SCOPE="/subscriptions/$SUBSCRIPTION_ID"
    
    echo ""
    echo "📋 Granting Azure Resource Management Permissions"
    echo "================================================"
    
    # Grant current user necessary Azure permissions
    assign_role "$CURRENT_USER_OBJECT_ID" "Contributor" "$SUBSCRIPTION_SCOPE" "current user"
    assign_role "$CURRENT_USER_OBJECT_ID" "User Access Administrator" "$SUBSCRIPTION_SCOPE" "current user"
    
    # If service principal ID is provided, grant it permissions too
    if [[ -n "$SERVICE_PRINCIPAL_ID" ]] && [[ "$SERVICE_PRINCIPAL_ID" != "$CURRENT_USER_OBJECT_ID" ]]; then
        echo ""
        echo "📋 Granting Service Principal Permissions"
        echo "========================================="
        echo "ℹ️  Service Principal ID: $SERVICE_PRINCIPAL_ID"
        
        assign_role "$SERVICE_PRINCIPAL_ID" "Contributor" "$SUBSCRIPTION_SCOPE" "service principal"
        assign_role "$SERVICE_PRINCIPAL_ID" "User Access Administrator" "$SUBSCRIPTION_SCOPE" "service principal"
        
        echo ""
        echo "📋 Granting Azure AD Permissions"
        echo "==============================="
        
        # Try to assign Azure AD roles (requires high privileges)
        assign_ad_role "$SERVICE_PRINCIPAL_ID" "Application Administrator" "service principal"
        assign_ad_role "$CURRENT_USER_OBJECT_ID" "Application Administrator" "current user"
    fi
    
    echo ""
    echo "✅ Permission bootstrap completed!"
    echo ""
    echo "📝 Next Steps:"
    echo "1. Run Terraform plan to verify permissions: terraform plan"
    echo "2. Run Terraform apply to deploy infrastructure: terraform apply"
    echo ""
    echo "⚠️  Note: If Azure AD role assignments failed, you may need to:"
    echo "   - Have a Global Administrator run this script"
    echo "   - Manually assign 'Application Administrator' role in Azure Portal"
    echo "   - Use Azure CLI: az ad app create, az ad sp create commands"
}

# Run main function
main "$@"
