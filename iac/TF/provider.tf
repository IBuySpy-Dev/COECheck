terraform {
  required_version = ">= 1.9.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "4.65.0"
    }
    azuread = {
      source  = "hashicorp/azuread"
      version = "3.8.0"
    }
    random = {
      source  = "hashicorp/random"
      version = ">= 3.5.1"
    }
  }

  # Remote state backend (Azure Storage) — values supplied via -backend-config=backend.hcl
  # Do NOT hardcode secrets or IDs here. Create a backend.hcl (see backend.hcl.example)
  # and run: terraform init -reconfigure -backend-config=backend.hcl
  # NOTE: Disabled for local test apply; uncomment for pipeline/remote state usage.
  # backend "azurerm" {}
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
