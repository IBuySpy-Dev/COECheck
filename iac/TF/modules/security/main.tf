# Local values for tag management with resource-specific overrides
locals {
  # Base tags from variable input
  base_tags = var.tags

  # Resource-specific tag overrides
  identity_tags = merge(local.base_tags, {
    Purpose = "Managed-Identity"
  })
}

# Create user-assigned managed identity
resource "azurerm_user_assigned_identity" "app_identity" {
  name                = "id-${var.app_name}"
  resource_group_name = var.resource_group_name
  location            = var.location
  tags                = local.identity_tags
}

# Create Azure AD application registration
resource "azuread_application" "app_registration" {
  display_name = "app-${var.app_name}"

  web {
    redirect_uris = concat([
      "https://${var.app_name}.azurewebsites.net/.auth/login/aad/callback"
    ], var.additional_redirect_uris)
    implicit_grant {
      access_token_issuance_enabled = true
      id_token_issuance_enabled     = true
    }
  }
  
  # Add SPA configuration for MSAL.js cross-origin token redemption
  single_page_application {
    redirect_uris = var.spa_redirect_uris
  }
}

# Create service principal for the application
resource "azuread_service_principal" "app_sp" {
  client_id = azuread_application.app_registration.client_id
}

# Create a client secret for the application
resource "azuread_application_password" "app_password" {
  application_id = azuread_application.app_registration.id
  display_name   = var.client_secret_display_name
  end_date       = var.client_secret_end_date
}

# Optionally create GitHub OIDC federated credentials for workload identity federation

# Assign Storage Blob Data Contributor role to managed identity
resource "azurerm_role_assignment" "storage_blob_contributor" {
  scope                = var.storage_account_id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = azurerm_user_assigned_identity.app_identity.principal_id
}

# Assign Search Service Contributor role to managed identity
resource "azurerm_role_assignment" "search_contributor" {
  scope                = var.search_service_id
  role_definition_name = "Search Service Contributor"
  principal_id         = azurerm_user_assigned_identity.app_identity.principal_id
}

# Note: Cosmos DB role assignments are now handled in the cosmos_db module
# This ensures proper dependency management and uses the custom role definitions

# Include Entra ID groups for assessment management
# These groups provide role-based access control for the assessment system
