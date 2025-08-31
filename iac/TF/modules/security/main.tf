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
# Stable UUIDs for app roles
resource "random_uuid" "app_role_admin" {}
resource "random_uuid" "app_role_contributor" {}
resource "random_uuid" "app_role_reader" {}

resource "azuread_application" "app_registration" {
  display_name = "app-${var.app_name}"

  web {
    redirect_uris = concat([
      var.app_service_callback_url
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

  # Define app roles for role-based access control
  app_role {
    allowed_member_types = ["User"]
    description          = "Assessment administrators with full management permissions"
    display_name         = "Admin"
    enabled              = true
  id                   = random_uuid.app_role_admin.result
  value                = "Assessment.Admin"
  }

  app_role {
    allowed_member_types = ["User"]
    description          = "Assessment contributors with read-write permissions"
    display_name         = "Contributor"
    enabled              = true
  id                   = random_uuid.app_role_contributor.result
  value                = "Assessment.Contributor"
  }

  app_role {
    allowed_member_types = ["User"]
    description          = "Assessment readers with read-only permissions"
    display_name         = "Reader"
    enabled              = true
  id                   = random_uuid.app_role_reader.result
  value                = "Assessment.Reader"
  }
}

# Resolve app role IDs from the created application roles
locals {
  app_role_admin_id       = one([for r in azuread_application.app_registration.app_role : r.id if r.value == "Assessment.Admin"])
  app_role_contributor_id = one([for r in azuread_application.app_registration.app_role : r.id if r.value == "Assessment.Contributor"])
  app_role_reader_id      = one([for r in azuread_application.app_registration.app_role : r.id if r.value == "Assessment.Reader"])
}

# Optionally assign roles to Entra ID groups
resource "azuread_app_role_assignment" "assign_admin" {
  count               = var.create_app_role_assignments ? 1 : 0
  app_role_id         = local.app_role_admin_id
  principal_object_id = azuread_group.assessment_admin.id
  resource_object_id  = azuread_service_principal.app_sp.object_id
}

resource "azuread_app_role_assignment" "assign_user_reader" {
  count               = var.create_app_role_assignments ? 1 : 0
  app_role_id         = local.app_role_reader_id
  principal_object_id = azuread_group.assessment_user.id
  resource_object_id  = azuread_service_principal.app_sp.object_id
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

## App roles and assignments defined above



# Note: Cosmos DB role assignments are now handled in the cosmos_db module
# This ensures proper dependency management and uses the custom role definitions

# Include Entra ID groups for assessment management
# These groups provide role-based access control for the assessment system
