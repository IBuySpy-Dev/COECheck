# Remote State with Azure AD (Terraform >= 1.9)

This project is configured to use the AzureRM backend with Azure AD authentication (no storage keys).

## Prerequisites
- Terraform >= 1.9.0
- Azure CLI logged in (AAD auth): `az login`
- The signed-in principal has RBAC on the state storage account:
  - Role: `Storage Blob Data Contributor` (at storage account or container scope)

## One-time setup (state storage)
1. Create a resource group, storage account (StorageV2), and blob container for state.
2. Assign yourself (or CI principal) `Storage Blob Data Contributor` on that account or container.

## Initialize backend
1. Copy `backend.hcl.example` to `backend.hcl` and edit values. Do not commit backend.hcl; it's gitignored.
2. Initialize:

```pwsh
terraform init -reconfigure -backend-config=backend.hcl
```

If you switch subscriptions/tenants, rerun the same init command.

## Notes
- Backend block is declared in `provider.tf` as `backend "azurerm" {}`; all runtime values come from backend.hcl.
- No account keys are used. Azure CLI / AAD is used for auth.
- Ensure `storage_use_azuread = true` is set in the provider (already configured).
