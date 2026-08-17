# GitHub Actions OIDC deploy identity — per environment stack (#445 / AUDIT-003)
# Separate from the user-facing MSAL app registration (module.security).
# Each env apply creates gha-{workload}-{env} with RG-scoped RBAC only.
#
# WARNING (#771): this migration is INCOMPLETE. These resources were moved here from
# iac/TF/main.tf, where they targeted module.security.app_object_id (the MSAL app).
# The resource address was reused, so the move planned a destroy/recreate. With
# enable_github_oidc false the destroy ran and the recreate did not — deleting the four
# live github-oidc-{N} credentials and breaking Azure login in CI.
#
# Those credentials have been restored out-of-band on the MSAL app and are NOT in state.
#
# The four live credentials (recovered from Entra audit logs, byte-identical to originals):
#   github-oidc-0  repo:IBuySpy-Dev/COECheck:environment:prod
#   github-oidc-1  repo:IBuySpy-Dev/COECheck:environment:dev
#   github-oidc-2  repo:IBuySpy-Dev/COECheck:ref:refs/heads/master
#   github-oidc-3  repo:IBuySpy-Dev/COECheck:pull_request
#
# Note these four reflect the PRE-#445 design (all environments on one app). The config
# below deliberately produces THREE per stack (environment:{env}, master, pull_request)
# because #445 scopes each lane to its own identity. Re-enabling will NOT reproduce the
# four above — plan accordingly if importing.
#
# Before enabling this: CI currently authenticates via the MSAL app, so turning this on
# creates a second identity without repointing AZURE_CLIENT_ID. Enabling it is a
# credential cutover — create the identity, repoint the AZURE_CLIENT_ID secret, verify a
# login, then remove the MSAL-app credentials. See #771.

locals {
  github_oidc_enabled = var.enable_github_oidc

  # Prefer lane-scoped subjects when callers leave the list unset/empty.
  github_oidc_subjects_effective = length(var.github_oidc_subjects) > 0 ? var.github_oidc_subjects : [
    "repo:${var.github_repository}:environment:${local.env}",
    "repo:${var.github_repository}:ref:refs/heads/master",
    "repo:${var.github_repository}:pull_request",
  ]

  github_oidc_display_name = "gha-${local.workload}-${local.env}"

  github_oidc_directory_role_template_ids = {
    none                      = null
    application_developer     = "cf1c38e5-3621-4004-a7cb-879624dced7c"
    application_administrator = "9b895d92-2cd3-44c7-9d02-a6ac2d5ea5c3"
  }

  github_oidc_directory_role_id = lookup(
    local.github_oidc_directory_role_template_ids,
    var.github_oidc_directory_role,
    null
  )
}

resource "azuread_application" "github_actions" {
  count        = local.github_oidc_enabled ? 1 : 0
  display_name = local.github_oidc_display_name

  # Deploy identity only — no public client / SPA surface.
  sign_in_audience = "AzureADMyOrg"

  tags = [
    "github-actions",
    "oidc",
    "environment:${local.env}",
    "workload:${local.workload}",
  ]
}

resource "azuread_service_principal" "github_actions" {
  count     = local.github_oidc_enabled ? 1 : 0
  client_id = azuread_application.github_actions[0].client_id

  tags = [
    "github-actions",
    "oidc",
    "environment:${local.env}",
  ]
}

resource "azuread_application_federated_identity_credential" "github" {
  count          = local.github_oidc_enabled ? length(local.github_oidc_subjects_effective) : 0
  application_id = azuread_application.github_actions[0].id
  display_name   = "github-oidc-${count.index}"
  audiences      = var.github_oidc_audiences
  issuer         = var.github_oidc_issuer
  subject        = local.github_oidc_subjects_effective[count.index]
}

# RG-scoped Owner: Contributor cannot create roleAssignments used elsewhere in this stack.
# Scope is the env resource group only — not the subscription (#445).
resource "azurerm_role_assignment" "rg_owner_oidc" {
  count                = local.github_oidc_enabled ? 1 : 0
  scope                = module.resource_group.resource_group_id
  role_definition_name = "Owner"
  principal_id         = azuread_service_principal.github_actions[0].object_id
}

# Optional legacy subscription Contributor (default off).
resource "azurerm_role_assignment" "subscription_contributor_oidc" {
  count                = local.github_oidc_enabled && var.github_oidc_subscription_contributor ? 1 : 0
  scope                = "/subscriptions/${var.subscription_id}"
  role_definition_name = "Contributor"
  principal_id         = azuread_service_principal.github_actions[0].object_id
}

# Directory role for Entra app registration management during terraform apply.
# Default: Application Developer (create/own apps only). App Admin is opt-in.
# role_id uses the built-in role template ID (same pattern as pre-#445 App Admin).
resource "azuread_directory_role_assignment" "github_oidc" {
  count               = local.github_oidc_enabled && local.github_oidc_directory_role_id != null ? 1 : 0
  role_id             = local.github_oidc_directory_role_id
  principal_object_id = azuread_service_principal.github_actions[0].object_id
}