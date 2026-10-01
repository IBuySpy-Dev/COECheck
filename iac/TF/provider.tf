terraform {
  required_version = ">= 1.9.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "5.0.0"
    }
    azuread = {
      source  = "hashicorp/azuread"
      version = "3.10.0"
    }
    random = {
      source  = "hashicorp/random"
      version = ">= 3.5.1"
    }
    # Service Connector (Microsoft.ServiceLinker/linkers) — PE is separate in modules/network (#552)
    azapi = {
      source  = "Azure/azapi"
      version = "~> 2.2"
    }
  }

  # Remote state backend (Azure Storage) — values supplied via -backend-config=backend.hcl
  # Do NOT hardcode secrets or IDs here. Create a backend.hcl (see backend.hcl.example)
  # and run: terraform init -reconfigure -backend-config=backend.hcl
  backend "azurerm" {}
}

provider "azurerm" {
  features {
    resource_group {
      prevent_deletion_if_contains_resources = false
    }
  }
  subscription_id     = var.subscription_id
  storage_use_azuread = true
}

provider "azuread" {
  # No specific configuration needed
}

provider "azapi" {
  # Uses same ARM credentials as azurerm (OIDC in CI / az login locally)
}
