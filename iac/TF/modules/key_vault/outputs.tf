output "key_vault_id" {
  description = "Resource ID of the Key Vault. Consumed by the network module to attach a private endpoint."
  value       = azurerm_key_vault.main.id
}

output "key_vault_name" {
  description = "Key Vault name."
  value       = azurerm_key_vault.main.name
}

output "key_vault_uri" {
  description = "Key Vault URI. Non-secret — safe to surface as an app setting."
  value       = azurerm_key_vault.main.vault_uri
}

# App Service Key Vault reference for the AAD client secret.
#
# This is a *pointer*, not the value. It is deliberately not marked sensitive so
# it can be read in plan output and verified. The literal string is useless
# without the managed identity that resolves it.
output "aad_client_secret_reference" {
  description = "App Service Key Vault reference syntax for the AAD client secret, or empty string when the secret is not managed here."
  value = length(azurerm_key_vault_secret.aad_client_secret) > 0 ? format(
    "@Microsoft.KeyVault(SecretUri=%s)",
    azurerm_key_vault_secret.aad_client_secret[0].versionless_id
  ) : ""
}
