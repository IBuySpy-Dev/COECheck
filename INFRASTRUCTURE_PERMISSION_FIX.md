# 🔧 Infrastructure Apply Permission Issues - Resolution Guide

## 📋 **ROOT CAUSE ANALYSIS**

### ✅ **INFRASTRUCTURE STATUS** 
- **Terraform State**: All 40 resources exist in local state
- **Resource Group**: Already created and managed by Terraform
- **Azure AD Applications**: Already created locally
- **Container Registry**: Working and accessible

### ❌ **PERMISSION GAPS**
GitHub Actions OIDC service principal lacks:

1. **Azure Resource Manager Permissions:**
   - `Microsoft.Resources/subscriptions/resourcegroups/read` (Resource Group Reader)
   - Resource modification permissions for existing resources

2. **Azure Active Directory Permissions:**
   - Application creation/modification rights
   - Service principal management rights

## 🛠️ **IMMEDIATE SOLUTIONS**

### **Option 1: Manual Permission Assignment (Recommended)**

Run these Azure CLI commands to grant the required permissions to the GitHub OIDC service principal:

```bash
# Get the GitHub OIDC service principal ID (this is the client ID from errors)
GITHUB_SP_ID="fb708398-194a-41ea-993e-72e8350fa4b6"
SUBSCRIPTION_ID="<your-subscription-id>"
RESOURCE_GROUP="rgcoeche86950"

# Grant Contributor access to the subscription (for resource management)
az role assignment create \
  --assignee $GITHUB_SP_ID \
  --role "Contributor" \
  --scope "/subscriptions/$SUBSCRIPTION_ID"

# Grant Application Administrator role in Azure AD (for app registrations)
az ad directory-role member add \
  --role "Application Administrator" \
  --member-id $GITHUB_SP_ID
```

### **Option 2: Use Existing State (Quick Fix)**

Since the infrastructure already exists, we can:

1. **Skip problematic resources** in GitHub Actions
2. **Use import-only mode** for existing resources
3. **Focus on deployment workflows** instead of infrastructure provisioning

### **Option 3: Terraform Backend Migration**

Move Terraform state to Azure Storage Account so GitHub Actions can share state:

```bash
# Create storage account for Terraform backend
az storage account create \
  --name "stterraform86950" \
  --resource-group $RESOURCE_GROUP \
  --location "swedencentral" \
  --sku "Standard_LRS"

# Create container for state files
az storage container create \
  --name "tfstate" \
  --account-name "stterraform86950"
```

## 🎯 **RECOMMENDED ACTION PLAN**

### **Phase 1: Permission Assignment (High Priority)**
1. ✅ Grant **Contributor** role to GitHub OIDC service principal at subscription level
2. ✅ Grant **Application Administrator** role in Azure AD
3. ✅ Test Infrastructure Apply workflow

### **Phase 2: Workflow Optimization (Medium Priority)**  
1. ✅ Configure Terraform backend in Azure Storage
2. ✅ Test all deployment workflows (App Service, Container Apps, Static Site)
3. ✅ Verify Load Testing permissions

### **Phase 3: Security Hardening (Low Priority)**
1. ✅ Scope down permissions to resource group level where possible
2. ✅ Implement least-privilege access for production
3. ✅ Review and document all service principal permissions

## 🔍 **VERIFICATION COMMANDS**

After applying permissions, verify with:

```bash
# Check role assignments
az role assignment list --assignee $GITHUB_SP_ID --output table

# Check Azure AD roles  
az ad user list --filter "userPrincipalName eq '$GITHUB_SP_ID'" --query "[].assignedRoles"

# Test resource group access
az group show --name $RESOURCE_GROUP
```

## 📊 **CURRENT WORKFLOW STATUS**

| Workflow | Status | Blocker | Solution |
|----------|--------|---------|-----------|
| Infrastructure Plan | ✅ SUCCESS | None | Working correctly |
| Infrastructure Apply | ❌ FAILED | **Permissions** | Grant Contributor + App Admin |
| Build App | ✅ SUCCESS | None | Working correctly |
| Build Container | ✅ SUCCESS | None | Working correctly |
| App Service Release | ❌ FAILED | **Depends on Infra** | Fix permissions first |
| Static Site Release | ❌ FAILED | **Depends on Infra** | Fix permissions first |
| Container App Release | ❌ FAILED | **Depends on Infra** | Fix permissions first |
| Load Testing | ❌ FAILED | **Depends on Infra** | Fix permissions first |

## 🚀 **NEXT ACTIONS**

1. **IMMEDIATE**: Assign Contributor and Application Administrator roles to GitHub OIDC SP
2. **TEST**: Re-run Infrastructure Apply workflow  
3. **VALIDATE**: Test deployment workflows once infrastructure is stable
4. **OPTIMIZE**: Configure remote Terraform backend for team collaboration

Once permissions are granted, all dependent workflows should start working correctly since the core authentication and container builds are already functional.
