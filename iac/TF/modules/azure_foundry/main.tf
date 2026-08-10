# Get current client configuration
data "azurerm_client_config" "current" {}

# Local values for tag management with resource-specific overrides
locals {
  # Base tags that apply to all resources
  base_tags = var.tags

  # Resource-specific tag overrides
  key_vault_tags = merge(local.base_tags, {
    Purpose = "AI-Foundry-KeyVault"
  })

  ai_services_tags = merge(local.base_tags, {
    Purpose = "AI-Foundry-Services"
  })

  ai_foundry_workspace_tags = merge(local.base_tags, {
    Purpose = "AI-Foundry-Workspace"
  })

  ai_foundry_project_tags = merge(local.base_tags, {
    Purpose = "AI-Foundry-Project"
  })
}

# Create a Key Vault for AI Foundry (required dependency)
resource "azurerm_key_vault" "ai_foundry_kv" {
  name                = "${var.foundry_name}-kv"
  location            = var.location
  resource_group_name = var.resource_group_name
  tenant_id           = data.azurerm_client_config.current.tenant_id
  sku_name            = "standard"

  # Enable Azure services to access the key vault
  enabled_for_deployment          = true
  enabled_for_disk_encryption     = true
  enabled_for_template_deployment = true

  # Required for AI Foundry
  purge_protection_enabled   = false # Set to true in production
  soft_delete_retention_days = 7

  network_acls {
    default_action = "Allow"
    bypass         = "AzureServices"
  }

  tags = local.key_vault_tags
}

# Azure AI Services (Cognitive Services) for AI Foundry
resource "azurerm_ai_services" "ai_foundry" {
  name                = var.foundry_name
  location            = var.location
  resource_group_name = var.resource_group_name
  sku_name            = "S0" # Standard pricing tier

  # Required for Entra ID (managed identity) token auth. Regional endpoints
  # (*.api.cognitive.microsoft.com) reject bearer tokens without a subdomain.
  custom_subdomain_name = lower(replace(var.foundry_name, "/[^a-zA-Z0-9-]/", ""))

  # Keyless: app + operators use RBAC (Cognitive Services OpenAI User)
  local_authentication_enabled = false

  # Identity configuration for secure access
  identity {
    type = "SystemAssigned"
  }

  tags = local.ai_services_tags
}

# GPT model deployment on the AI Services account
resource "azurerm_cognitive_deployment" "gpt_model" {
  name                 = "${var.foundry_name}-${var.model_name}"
  cognitive_account_id = azurerm_ai_services.ai_foundry.id

  model {
    format  = "OpenAI"
    name    = var.model_name
    version = var.model_version
  }

  sku {
    name     = var.model_sku
    capacity = var.model_capacity
  }
}

# Grant the app's managed identity "Cognitive Services OpenAI User" on the AI Services account
resource "azurerm_role_assignment" "ai_openai_user" {
  count                = var.app_managed_identity_principal_id != "" ? 1 : 0
  scope                = azurerm_ai_services.ai_foundry.id
  role_definition_name = "Cognitive Services OpenAI User"
  principal_id         = var.app_managed_identity_principal_id
}

# Grant the deploying user "Cognitive Services OpenAI User" for local development
resource "azurerm_role_assignment" "ai_openai_user_current" {
  scope                = azurerm_ai_services.ai_foundry.id
  role_definition_name = "Cognitive Services OpenAI User"
  principal_id         = data.azurerm_client_config.current.object_id
}

# Azure AI Foundry workspace/project
resource "azurerm_ai_foundry" "ai_foundry_workspace" {
  name                = "${var.foundry_name}-workspace"
  location            = var.location
  resource_group_name = var.resource_group_name

  # Required dependencies
  application_insights_id = var.application_insights_id
  storage_account_id      = var.storage_account_id
  key_vault_id            = azurerm_key_vault.ai_foundry_kv.id

  # Identity configuration
  identity {
    type = "SystemAssigned"
  }

  tags = local.ai_foundry_workspace_tags

  depends_on = [azurerm_ai_services.ai_foundry, azurerm_key_vault.ai_foundry_kv]
}

# Azure AI Foundry Project for specific AI workloads
resource "azurerm_ai_foundry_project" "ai_foundry_project" {
  name     = "${var.foundry_name}-project"
  location = var.location

  # Link to the AI Foundry workspace (hub)
  ai_services_hub_id = azurerm_ai_foundry.ai_foundry_workspace.id

  # Identity configuration
  identity {
    type = "SystemAssigned"
  }

  tags = local.ai_foundry_project_tags

  depends_on = [azurerm_ai_foundry.ai_foundry_workspace]
}