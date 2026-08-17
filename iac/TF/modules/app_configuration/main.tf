# App Configuration store for feature flags and non-secret runtime config (#768).
#
# Design constraints enforced here:
#   - Managed identity only. local_auth_enabled = false means there is no
#     connection string, which is what keeps this out of the "a secret to read a
#     secret" trap. The endpoint is a plain URL and is safe as an app setting.
#   - Secret material is never stored here. Where config must reference a secret,
#     this store holds a Key Vault *reference*, and the app identity needs both
#     App Configuration Data Reader and Key Vault Secrets User to resolve it.
#   - Private endpoint is created by the network module so PE/DNS ownership
#     stays in one place.
#
# See docs/reference/configuration-layers.md for the layer contract.

resource "azurerm_app_configuration" "main" {
  name                = var.app_configuration_name
  location            = var.location
  resource_group_name = var.resource_group_name
  tags                = var.tags

  # Standard is required for labels, point-in-time restore, and private
  # endpoints. Free tier supports none of those.
  sku = "standard"

  # No connection strings. Data-plane access is Entra + RBAC only.
  local_auth_enabled = false

  public_network_access = var.enable_private_networking ? "Disabled" : "Enabled"

  # Soft delete so an accidental store deletion does not silently drop every
  # flag into the fallback chain.
  soft_delete_retention_days = var.soft_delete_retention_days

  identity {
    type         = "UserAssigned"
    identity_ids = [var.user_assigned_identity_id]
  }
}

# Application read access to configuration values.
resource "azurerm_role_assignment" "app_data_reader" {
  scope                = azurerm_app_configuration.main.id
  role_definition_name = "App Configuration Data Reader"
  principal_id         = var.app_principal_id
}

# Deployment identity needs write access to seed keys and bump the sentinel.
resource "azurerm_role_assignment" "deployer_data_owner" {
  count                = var.deployer_principal_id != "" ? 1 : 0
  scope                = azurerm_app_configuration.main.id
  role_definition_name = "App Configuration Data Owner"
  principal_id         = var.deployer_principal_id
}

# Feature flags seeded as plain key-values.
#
# Terraform seeds initial state only. Day-to-day flag flips are az CLI writes
# against the store (see docs/operations/KEY_VAULT_AND_APP_CONFIG.md) so a
# kill-switch does not require an infrastructure apply. lifecycle.ignore_changes
# on value prevents Terraform from reverting an operator flip on the next apply.
resource "azurerm_app_configuration_key" "flags" {
  for_each = var.feature_flags

  configuration_store_id = azurerm_app_configuration.main.id
  key                    = "nextrung/flags/${each.key}"
  label                  = var.environment
  value                  = tostring(each.value)
  content_type           = "application/json"

  lifecycle {
    ignore_changes = [value]
  }

  depends_on = [azurerm_role_assignment.deployer_data_owner]
}

# Non-secret runtime configuration.
resource "azurerm_app_configuration_key" "config" {
  for_each = var.config_values

  configuration_store_id = azurerm_app_configuration.main.id
  key                    = "nextrung/config/${each.key}"
  label                  = var.environment
  value                  = each.value

  depends_on = [azurerm_role_assignment.deployer_data_owner]
}

# Key Vault references. These hold a secret URI, never a secret value — the
# value is resolved at read time by the caller's managed identity.
resource "azurerm_app_configuration_key" "secret_references" {
  for_each = var.key_vault_secret_references

  configuration_store_id = azurerm_app_configuration.main.id
  key                    = "nextrung/secrets/${each.key}"
  label                  = var.environment
  type                   = "vault"
  vault_key_reference    = each.value

  depends_on = [azurerm_role_assignment.deployer_data_owner]
}

# Refresh sentinel. Clients watch this single key rather than registering every
# key individually — per-key refresh multiplies request volume and can trip
# throttling, turning the config store into a new failure source.
resource "azurerm_app_configuration_key" "sentinel" {
  configuration_store_id = azurerm_app_configuration.main.id
  key                    = "nextrung/sentinel"
  label                  = var.environment
  value                  = "initial"

  lifecycle {
    ignore_changes = [value]
  }

  depends_on = [azurerm_role_assignment.deployer_data_owner]
}
