# Local values for tag management with resource-specific overrides
locals {
  # Base tags from variable input
  base_tags = var.tags

  # Resource-specific tag overrides
  apim_tags = merge(local.base_tags, {
    Purpose = "API-Management"
  })
}

resource "azurerm_api_management" "apim" {
  name                = var.apim_name
  location            = var.location
  resource_group_name = var.resource_group_name
  publisher_name      = var.publisher_name
  publisher_email     = var.publisher_email
  sku_name            = var.sku_name

  identity {
    type = "SystemAssigned"
  }

  tags = local.apim_tags
}

# Create API for COECheck backend
resource "azurerm_api_management_api" "coecheck_api" {
  name                = var.api_name
  resource_group_name = var.resource_group_name
  api_management_name = azurerm_api_management.apim.name
  revision            = "1"
  display_name        = var.api_display_name
  path                = "api"
  protocols           = ["https"]
  description         = var.api_description

  service_url = var.backend_url

  import {
    content_format = "swagger-json"
    content_value = jsonencode({
      swagger = "2.0"
      info = {
        title   = var.api_title
        version = "1.0"
      }
      host     = var.apim_gateway_url
      basePath = "/api"
      schemes  = ["https"]
      consumes = ["application/json"]
      produces = ["application/json"]
      paths = {
        "/assessments" = {
          get = {
            operationId = "get-assessments"
            summary     = "Get all assessments"
            responses = {
              "200" = {
                description = "Success"
              }
            }
          }
          post = {
            operationId = "create-assessment"
            summary     = "Create new assessment"
            responses = {
              "201" = {
                description = "Created"
              }
            }
          }
        }
        "/groups" = {
          get = {
            operationId = "get-groups"
            summary     = "Get all groups"
            responses = {
              "200" = {
                description = "Success"
              }
            }
          }
        }
        "/ui/{pageKey}" = {
          get = {
            operationId = "get-ui-definition"
            summary     = "Get UI definition"
            parameters = [
              {
                name     = "pageKey"
                in       = "path"
                required = true
                type     = "string"
              }
            ]
            responses = {
              "200" = {
                description = "Success"
              }
            }
          }
        }
      }
    })
  }
}

# Create backend for the App Service
resource "azurerm_api_management_backend" "coecheck_backend" {
  name                = var.backend_name
  resource_group_name = var.resource_group_name
  api_management_name = azurerm_api_management.apim.name
  protocol            = "http"
  url                 = var.backend_url

  credentials {
    header = {
      "X-API-Source" = "APIM"
    }
  }
}

# CORS Policy for the API
resource "azurerm_api_management_api_policy" "coecheck_api_policy" {
  api_name            = azurerm_api_management_api.coecheck_api.name
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = var.resource_group_name

  xml_content = <<XML
<policies>
  <inbound>
    <cors allow-credentials="true">
      <allowed-origins>
        <origin>https://${var.frontend_domain}</origin>
        <origin>https://${var.cdn_domain}</origin>
      </allowed-origins>
      <allowed-methods>
        <method>GET</method>
        <method>POST</method>
        <method>PUT</method>
        <method>DELETE</method>
        <method>OPTIONS</method>
      </allowed-methods>
      <allowed-headers>
        <header>*</header>
      </allowed-headers>
    </cors>
    <base />
  </inbound>
  <backend>
    <base />
  </backend>
  <outbound>
    <base />
  </outbound>
  <on-error>
    <base />
  </on-error>
</policies>
XML
}

# Product for API access control
resource "azurerm_api_management_product" "coecheck_product" {
  product_id            = var.product_id
  api_management_name   = azurerm_api_management.apim.name
  resource_group_name   = var.resource_group_name
  display_name          = var.product_display_name
  description           = var.product_description
  published             = true
  approval_required     = false
  subscription_required = false
}

# Associate API with Product
resource "azurerm_api_management_product_api" "coecheck_product_api" {
  api_name            = azurerm_api_management_api.coecheck_api.name
  product_id          = azurerm_api_management_product.coecheck_product.product_id
  api_management_name = azurerm_api_management.apim.name
  resource_group_name = var.resource_group_name
}
