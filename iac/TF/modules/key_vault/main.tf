# Key Vault for application secret containment (#767).
#
# Design constraints enforced here:
#   - RBAC only. No access policies, no shared keys, no SAS.
#     (basecoat-50-security-rbac-authentication.instructions.md)
#   - Public network access disabled when private networking is on; the private
#     endpoint is created by the network module to keep PE/DNS ownership in one place.
#   - Purge protection on, so a deleted secret cannot be permanently destroyed
#     inside the retention window.
#
# Bootstrap note: nothing in this module consumes a secret in order to read a
# secret. App Service resolves @Microsoft.KeyVault(...) references using its
# user-assigned managed identity, which the platform issues. The chain roots in
# platform identity, never in another credential.

data "azurerm_client_config" "current" {}

resource "azurerm_key_vault" "main" {
  name                = var.key_vault_name
  location            = var.location
  resource_group_name = var.resource_group_name
  tenant_id           = data.azurerm_client_config.current.tenant_id
  sku_name            = "standard"
  tags                = var.tags

  # RBAC authorization only — access policies are forbidden by repo policy.
  rbac_authorization_enabled = true

  # Soft delete is always on in current API versions; purge protection is the
  # part that must be explicitly requested. Note this is irreversible.
  soft_delete_retention_days = var.soft_delete_retention_days
  purge_protection_enabled   = true

  public_network_access_enabled = !var.enable_private_networking

  network_acls {
    # Deny by default. When private networking is enabled the only path in is
    # the private endpoint. AzureServices bypass is required for App Service
    # Key Vault reference resolution, which happens platform-side.
    default_action = var.enable_private_networking ? "Deny" : "Allow"
    bypass         = "AzureServices"
    ip_rules       = var.allowed_ip_rules
  }
}

# Application identity read access. Secrets User grants get on secret values
# only — not list/set/delete, and no access to keys or certificates.
resource "azurerm_role_assignment" "app_secrets_user" {
  scope                = azurerm_key_vault.main.id
  role_definition_name = "Key Vault Secrets User"
  principal_id         = var.app_principal_id
}

# Deployment identity needs write access to seed and rotate secret values.
resource "azurerm_role_assignment" "deployer_secrets_officer" {
  count                = var.deployer_principal_id != "" ? 1 : 0
  scope                = azurerm_key_vault.main.id
  role_definition_name = "Key Vault Secrets Officer"
  principal_id         = var.deployer_principal_id
}

# AAD client secret moves here from the plaintext App Service app setting.
# The value still originates from azuread_application_password in the security
# module; this resource only changes where it comes to rest.
#
# #769 removes the need for this entirely by replacing the shared secret with a
# federated credential or certificate. Until that lands, this is containment.
resource "azurerm_key_vault_secret" "aad_client_secret" {
  count = var.aad_client_secret != "" ? 1 : 0

  name         = "aad-client-secret"
  value        = var.aad_client_secret
  key_vault_id = azurerm_key_vault.main.id
  content_type = "application/x-entra-client-secret"
  tags         = var.tags

  depends_on = [azurerm_role_assignment.deployer_secrets_officer]
}
