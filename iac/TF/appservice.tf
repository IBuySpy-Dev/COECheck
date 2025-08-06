module "app_service_plan" {
  source = "./modules/app_service_plan"

  app_service_plan_name = var.app_service_plan_name
  location              = var.location
  resource_group_name   = module.resource_group.resource_group_name
}

module "app_service" {
  source = "./modules/app_service"

  app_service_name     = var.app_service_name
  location             = var.location
  resource_group_name  = module.resource_group.resource_group_name
  app_service_plan_id  = module.app_service_plan.app_service_plan_id
  
  # Added user-assigned identity parameters - these depend on the security module
  # so there's a dependency between the modules
  user_assigned_identity_id = module.security.user_assigned_identity_id
  managed_identity_client_id = module.security.user_assigned_identity_client_id
  
  app_settings = {
    "WEBSITE_NODE_DEFAULT_VERSION" = "~18"
    "WEBSITE_RUN_FROM_PACKAGE" = "1"
    "WEBSITES_ENABLE_APP_SERVICE_STORAGE" = "true"
    "SCM_DO_BUILD_DURING_DEPLOYMENT" = "true"
    
    # Azure AD Authentication
    "AZURE_AD_CLIENT_ID" = module.security.app_client_id
    "AZURE_AD_CLIENT_SECRET" = module.security.app_client_secret
    "AZURE_AD_TENANT_ID" = var.tenant_id
    
    # Cosmos DB Configuration with Managed Identity
    "USE_MANAGED_IDENTITY" = "true"
    "COSMOS_DB_ENDPOINT" = module.cosmos_db.cosmos_db_endpoint
    "COSMOS_DB_DATABASE" = module.cosmos_db.cosmos_database_name
    "NODE_ENV" = "production"
    
    # Application Insights
    "APPINSIGHTS_INSTRUMENTATIONKEY" = module.app_insights.instrumentation_key
  }
  
  cors_allowed_origins = [
    "https://st-REDACTED.z1.web.core.windows.net",
    "https://cdne-coecheck-86950.azureedge.net"
  ]
}
