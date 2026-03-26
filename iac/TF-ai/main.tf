# -------------------------
# AI Foundry — Standalone Deployment
# -------------------------
# This deployment is independent of the main iac/TF infrastructure.
# It references the EXISTING resource group and creates its own
# storage account + Application Insights to break the chicken-egg
# dependency on the main deployment.

# Reference the existing resource group (created by main iac/TF)
data "azurerm_resource_group" "existing" {
  name = var.resource_group_name
}

# Consistent tagging
locals {
  common_tags = merge(var.tags, {
    Purpose = "AI-Foundry"
  })

  # Derive a short suffix from the foundry name for companion resources
  name_suffix = replace(lower(var.ai_foundry_name), "/[^a-z0-9]/", "")
}

# -------------------------
# Companion resources (owned by this deployment, not shared with main)
# -------------------------

# Storage account dedicated to the AI Foundry workspace
resource "azurerm_storage_account" "ai_storage" {
  name                     = "st${substr(local.name_suffix, 0, min(20, length(local.name_suffix)))}ai"
  resource_group_name      = data.azurerm_resource_group.existing.name
  location                 = var.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
  account_kind             = "StorageV2"
  min_tls_version          = "TLS1_2"

  tags = merge(local.common_tags, {
    Purpose = "AI-Foundry-Storage"
  })
}

# Application Insights dedicated to the AI Foundry workspace
resource "azurerm_application_insights" "ai_insights" {
  name                = "${var.ai_foundry_name}-insights"
  location            = var.location
  resource_group_name = data.azurerm_resource_group.existing.name
  application_type    = "web"

  tags = merge(local.common_tags, {
    Purpose = "AI-Foundry-Insights"
  })
}

# -------------------------
# AI Foundry module (source shared with main TF, no code duplication)
# -------------------------

module "ai_foundry" {
  source = "../TF/modules/azure_foundry"

  foundry_name        = var.ai_foundry_name
  location            = var.location
  resource_group_name = data.azurerm_resource_group.existing.name

  # Use the locally-created companion resources (breaks main-infra dependency)
  application_insights_id = azurerm_application_insights.ai_insights.id
  storage_account_id      = azurerm_storage_account.ai_storage.id

  app_managed_identity_principal_id = var.app_managed_identity_principal_id

  model_name     = var.ai_model_name
  model_version  = var.ai_model_version
  model_sku      = var.ai_model_sku
  model_capacity = var.ai_model_capacity

  tags = local.common_tags
}
