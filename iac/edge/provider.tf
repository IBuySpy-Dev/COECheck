terraform {
  required_version = ">= 1.9.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "5.0.0"
    }
    azuread = {
      source  = "hashicorp/azuread"
      version = "3.9.0"
    }
  }

  # Distinct state from platform (iac/TF). Values via -backend-config=backend.hcl only.
  backend "azurerm" {}
}

provider "azurerm" {
  features {}
  subscription_id     = var.subscription_id
  storage_use_azuread = true
}

provider "azuread" {
  # OIDC via ARM_* in CI. Prefer explicit tenant when TF_VAR_tenant_id is set.
  tenant_id = var.tenant_id != "" ? var.tenant_id : null
}
