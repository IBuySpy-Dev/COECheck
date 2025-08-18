# COECheck Environment Configuration
# Generated from Terraform deployment outputs
# Date: 2025-08-17

# ===== AZURE RESOURCES =====
# Storage Account for static content and assets
AZURE_STORAGE_ACCOUNT=st-REDACTEDmi
AZURE_STORAGE_URL=https://st-REDACTEDmi.z1.web.core.windows.net/

# Content Delivery Network
AZURE_CDN_URL=https://cdne-coecheck-86950.azureedge.net

# ===== APPLICATION INSIGHTS =====
# Application monitoring and telemetry
APPLICATIONINSIGHTS_CONNECTION_STRING=InstrumentationKey=7d029760-c01d-4054-af54-163341f084c4;IngestionEndpoint=https://swedencentral-0.in.applicationinsights.azure.com/;LiveEndpoint=https://swedencentral.livediagnostics.monitor.azure.com/;ApplicationId=6e583abf-2dc6-4856-9a7d-5e77bd0ff81a

# ===== AZURE AI SEARCH =====
# Search service for content indexing
AZURE_SEARCH_NAME=srch-coecheck-44729

# ===== WEB APPLICATION SETTINGS =====
# Node.js runtime version
WEBSITE_NODE_DEFAULT_VERSION=~20

# ===== AZURE COSMOS DB =====
# Document database configuration
COSMOS_DB_ENDPOINT=https://cosmos-REDACTED.documents.azure.com:443/
COSMOS_DB_DATABASE=coecheck
COSMOS_DB_CONTAINER=assessments

# ===== MANAGED IDENTITY & AUTHENTICATION =====
# Use Azure Managed Identity for secure access (recommended for production)
USE_MANAGED_IDENTITY=true
ALLOW_COSMOS_KEY_FALLBACK=false

# User-assigned managed identity client ID
AZURE_CLIENT_ID=REDACTED-MANAGED-IDENTITY-CLIENT-ID

# ===== AZURE AD APPLICATION AUTHENTICATION =====
# Azure AD app registration for user authentication
AAD_CLIENT_ID=REDACTED-CLIENT-ID
# Tenant ID: REDACTED-TENANT-ID (update as needed)
AAD_TENANT_ID=REDACTED-TENANT-ID

# NOTE: AAD_CLIENT_SECRET is managed through Azure Key Vault or App Service settings
# Do not store client secrets in environment files for production deployments

# ===== SERVER CONFIGURATION =====
PORT=1337
NODE_ENV=production
LOG_LEVEL=info

# ===== DEPLOYMENT TARGETS =====
# App Service URL: https://app-REDACTED.azurewebsites.net
# Container App URL: https://aca-REDACTED--0000001.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io
# API Management: https://apim-REDACTED.azure-api.net

# ===== RESOURCE IDENTIFIERS =====
# Resource Group: rg-REDACTED
# Container Registry: acr-REDACTED.azurecr.io
# Load Test Service: alt-COECheck-Production
