targetScope = 'subscription'

@minLength(1)
@maxLength(64)
@description('Name of the environment that can be used as part of naming resource convention')
param environmentName string

@minLength(1)
@description('Primary location for all resources')
param location string

@description('Name of the resource group to create resources in')
param resourceGroupName string = 'rg-${environmentName}'

// Environment variables for services
@description('Node.js environment setting')
param nodeEnv string = 'production'

@description('Azure AD Client ID for authentication')
param azureClientId string = ''

@description('Azure AD Tenant ID for authentication')
param azureTenantId string = ''

@secure()
@description('Azure AD Client Secret for authentication')
param azureClientSecret string = ''

// Resource token for unique naming
var resourceToken = uniqueString(subscription().id, location, environmentName)
var resourcePrefix = 'coe'

// Create resource group
resource resourceGroup 'Microsoft.Resources/resourceGroups@2024-03-01' = {
  name: resourceGroupName
  location: location
  tags: {
    'azd-env-name': environmentName
  }
}

// Deploy main resources
module resources 'resources.bicep' = {
  scope: resourceGroup
  name: 'resources'
  params: {
    environmentName: environmentName
    location: location
    resourceToken: resourceToken
    resourcePrefix: resourcePrefix
    nodeEnv: nodeEnv
    azureClientId: azureClientId
    azureTenantId: azureTenantId
    azureClientSecret: azureClientSecret
  }
}

// Outputs
output RESOURCE_GROUP_ID string = resourceGroup.id
output AZURE_CONTAINER_REGISTRY_ENDPOINT string = resources.outputs.AZURE_CONTAINER_REGISTRY_ENDPOINT
output AZURE_CONTAINER_REGISTRY_NAME string = resources.outputs.AZURE_CONTAINER_REGISTRY_NAME
output CONTAINER_APP_ENVIRONMENT_NAME string = resources.outputs.CONTAINER_APP_ENVIRONMENT_NAME
output CONTAINER_APP_NAME string = resources.outputs.CONTAINER_APP_NAME
output APP_SERVICE_NAME string = resources.outputs.APP_SERVICE_NAME
output COSMOS_DB_ENDPOINT string = resources.outputs.COSMOS_DB_ENDPOINT
output KEY_VAULT_NAME string = resources.outputs.KEY_VAULT_NAME
output APPLICATION_INSIGHTS_CONNECTION_STRING string = resources.outputs.APPLICATION_INSIGHTS_CONNECTION_STRING
