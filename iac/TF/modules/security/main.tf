# Create user-assigned managed identity
resource "azurerm_user_assigned_identity" "app_identity" {
  name                = "id-${var.app_name}"
  resource_group_name = var.resource_group_name
  location            = var.location
  tags = {
    application = var.app_name
  }
}

# Create Azure AD application registration
resource "azuread_application" "app_registration" {
  display_name = "app-${var.app_name}"
  
  web {
    redirect_uris = ["https://${var.app_name}.azurewebsites.net/.auth/login/aad/callback"]
    implicit_grant {
      access_token_issuance_enabled = true
      id_token_issuance_enabled     = true
    }
  }
}

# Create service principal for the application
resource "azuread_service_principal" "app_sp" {
  client_id = azuread_application.app_registration.client_id
}

# Create a client secret for the application
resource "azuread_application_password" "app_password" {
  application_id = azuread_application.app_registration.id
  display_name   = "coecheck-app-secret"
  end_date       = "2099-01-01T00:00:00Z"
}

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
