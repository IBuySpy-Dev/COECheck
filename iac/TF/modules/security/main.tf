# Local values for tag management with resource-specific overrides
locals {
  # Base tags from variable input
  base_tags = var.tags

  # Resource-specific tag overrides
  identity_tags = merge(local.base_tags, {
    Purpose = "Managed-Identity"
  })

  # azuread provider requires a trailing slash on root redirect URIs (no path segment).
  ensure_redirect_slash = { for u in distinct(compact(concat(
    [var.app_service_callback_url],
    var.additional_redirect_uris,
    var.spa_redirect_uris
    ))) :
    u => (
      can(regex("https?://[^/]+$", trimsuffix(u, "/")))
      ? "${trimsuffix(u, "/")}/"
      : u
    )
  }

  web_redirect_uris = [
    for u in distinct(compact(concat([var.app_service_callback_url], var.additional_redirect_uris))) :
    local.ensure_redirect_slash[u]
  ]

  spa_redirect_uris_normalized = [
    for u in distinct(compact(var.spa_redirect_uris)) :
    local.ensure_redirect_slash[u]
  ]
}

# Create user-assigned managed identity
resource "azurerm_user_assigned_identity" "app_identity" {
  name                = "id-${var.app_name}"
  resource_group_name = var.resource_group_name
  location            = var.location
  tags                = local.identity_tags
}

# Create Azure AD application registration
# Stable UUIDs for app roles and OAuth2 permission scopes
resource "random_uuid" "app_role_admin" {}
resource "random_uuid" "app_role_contributor" {}
resource "random_uuid" "app_role_reader" {}
resource "random_uuid" "oauth2_permission_scope_access_as_user" {}

resource "azuread_application" "app_registration" {
  display_name = "app-${var.app_name}"

  # Fail apply if another app already uses this display name (orphan duplicates
  # from lost state / greenfield retries). Prefer import of the deploy app over
  # creating a second registration (#577).
  prevent_duplicate_names = true

  # Application ID URI + API permissions are split resources below so we can
  # reference client_id after create. Keep empty/bootstrap values here and
  # ignore drift from the dedicated resources (IaC source of truth — #567).
  identifier_uris = []

  # Layer split (ADR-003 / #569):
  # - Platform owns internal identifiers (URI, api_access, scopes) via split resources.
  # - Edge owns public SPA redirect URIs (azuread_application_redirect_uris in iac/edge).
  # ignore single_page_application so platform apply never wipes AFD/localhost SPA URIs.
  lifecycle {
    ignore_changes = [
      identifier_uris,
      required_resource_access,
      single_page_application,
    ]
  }

  web {
    redirect_uris = local.web_redirect_uris
    implicit_grant {
      access_token_issuance_enabled = true
      id_token_issuance_enabled     = true
    }
  }

  # SPA redirect URIs are owned by iac/edge (azuread_application_redirect_uris)
  # so Front Door / custom-domain URL changes do not require a platform apply.
  # See ADR-003 + manage_entra_spa_redirects on edge root.

  # Expose API for MSAL.js + OBO flow
  api {
    # v2 access tokens align with MSAL browser + jwt middleware issuer validation
    requested_access_token_version = 2

    oauth2_permission_scope {
      admin_consent_description  = "Allow the application to access NextRung on behalf of the signed-in user"
      admin_consent_display_name = "Access NextRung as user"
      enabled                    = true
      id                         = random_uuid.oauth2_permission_scope_access_as_user.result
      type                       = "User"
      user_consent_description   = "Allow the application to access NextRung on behalf of the signed-in user"
      user_consent_display_name  = "Access NextRung as user"
      value                      = "access_as_user"
    }
  }

  # Bootstrap Graph scopes on first create. Ongoing Graph + own-API permissions
  # are owned by azuread_application_api_access.* (required_resource_access ignored).
  required_resource_access {
    resource_app_id = "00000003-0000-0000-c000-000000000000" # Microsoft Graph

    resource_access {
      id   = "e1fe6dd8-ba31-4d61-89e7-88639da4683d" # User.Read
      type = "Scope"
    }

    resource_access {
      id   = "64a6cdd6-aab1-4aaf-94b8-3cc8405e90d0" # User.Read.All
      type = "Scope"
    }

    resource_access {
      id   = "37f7f235-527c-4136-accd-4a02d197296e" # openid
      type = "Scope"
    }

    resource_access {
      id   = "14dad69e-099b-42c9-810b-d002981feec1" # profile
      type = "Scope"
    }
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

# Group → enterprise app role assignments (#604).
# Identifiers come only from Terraform references (no hardcoded object/role IDs).
resource "azuread_app_role_assignment" "assign_admin" {
  count               = var.create_app_role_assignments ? 1 : 0
  app_role_id         = local.app_role_admin_id
  principal_object_id = azuread_group.assessment_admin.object_id
  resource_object_id  = azuread_service_principal.app_sp.object_id

  depends_on = [
    azuread_service_principal.app_sp,
    azuread_group.assessment_admin,
  ]
}

resource "azuread_app_role_assignment" "assign_user_reader" {
  count               = var.create_app_role_assignments ? 1 : 0
  app_role_id         = local.app_role_reader_id
  principal_object_id = azuread_group.assessment_user.object_id
  resource_object_id  = azuread_service_principal.app_sp.object_id

  depends_on = [
    azuread_service_principal.app_sp,
    azuread_group.assessment_user,
  ]
}

# Create service principal for the application
resource "azuread_service_principal" "app_sp" {
  client_id = azuread_application.app_registration.client_id
}

# --- MSAL API exposure (permanent IaC; do not set via CLI) — #567 ---

# Application ID URI required for scope api://{clientId}/access_as_user.
# Empty identifier_uris on the parent app left Entra without a resource principal.
resource "azuread_application_identifier_uri" "app_api" {
  application_id = azuread_application.app_registration.id
  identifier_uri = "api://${azuread_application.app_registration.client_id}"

  depends_on = [azuread_service_principal.app_sp]
}

# SPA must declare delegated permission on its own exposed API (same client).
resource "azuread_application_api_access" "own_api" {
  application_id = azuread_application.app_registration.id
  api_client_id  = azuread_application.app_registration.client_id

  scope_ids = [
    random_uuid.oauth2_permission_scope_access_as_user.result,
  ]

  depends_on = [azuread_application_identifier_uri.app_api]
}

# Microsoft Graph delegated scopes (managed resource; pairs with ignore_changes above).
resource "azuread_application_api_access" "msgraph" {
  application_id = azuread_application.app_registration.id
  api_client_id  = "00000003-0000-0000-c000-000000000000"

  scope_ids = [
    "e1fe6dd8-ba31-4d61-89e7-88639da4683d", # User.Read
    "64a6cdd6-aab1-4aaf-94b8-3cc8405e90d0", # User.Read.All
    "37f7f235-527c-4136-accd-4a02d197296e", # openid
    "14dad69e-099b-42c9-810b-d002981feec1", # profile
  ]
}

# Skip interactive consent for the SPA calling its own API.
resource "azuread_application_pre_authorized" "spa_self" {
  application_id       = azuread_application.app_registration.id
  authorized_client_id = azuread_application.app_registration.client_id

  permission_ids = [
    random_uuid.oauth2_permission_scope_access_as_user.result,
  ]

  depends_on = [azuread_application_api_access.own_api]
}

# Tenant-wide admin consent for access_as_user (AllPrincipals).
resource "azuread_service_principal_delegated_permission_grant" "own_api" {
  service_principal_object_id          = azuread_service_principal.app_sp.object_id
  resource_service_principal_object_id = azuread_service_principal.app_sp.object_id
  claim_values                         = ["access_as_user"]

  depends_on = [
    azuread_application_api_access.own_api,
    azuread_application_identifier_uri.app_api,
  ]
}

# Create a client secret for the application
resource "azuread_application_password" "app_password" {
  application_id = azuread_application.app_registration.id
  display_name   = var.client_secret_display_name
  end_date       = var.client_secret_end_date
}

# GitHub Actions OIDC federated credentials are NOT declared here.
#
# History (#771): they were originally declared at the root in iac/TF/main.tf against
# module.security.app_object_id (this app), named github-oidc-{N}. Commit f383ce19
# (#445/#618) moved that resource to iac/TF/github_oidc.tf and repointed application_id
# at a new dedicated gha-* app, but kept the same resource address. Terraform planned a
# destroy/recreate; the destroy ran, and the recreate was skipped because
# enable_github_oidc resolved false — deleting all four credentials and breaking every
# Azure login in CI.
#
# The four credentials have been restored out-of-band and are currently unmanaged by
# Terraform. Do not re-declare them in this module. See #771 for the two options
# (import at root under a new address, or complete the #445 migration to gha-*).

# Assign Storage Blob Data Contributor role to managed identity
resource "azurerm_role_assignment" "storage_blob_contributor" {
  scope                = var.storage_account_id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = azurerm_user_assigned_identity.app_identity.principal_id
}

# Assign Search Service Contributor role to managed identity
resource "azurerm_role_assignment" "search_contributor" {
  count                = var.enable_search_rbac ? 1 : 0
  scope                = var.search_service_id
  role_definition_name = "Search Service Contributor"
  principal_id         = azurerm_user_assigned_identity.app_identity.principal_id
}

## App roles and assignments defined above



# Note: Cosmos DB role assignments are now handled in the cosmos_db module
# This ensures proper dependency management and uses the custom role definitions

# Include Entra ID groups for assessment management
# These groups provide role-based access control for the assessment system
