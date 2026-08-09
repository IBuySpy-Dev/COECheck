# ADR-002: Use Identity-Based Access for Cosmos DB

## Status

Accepted

## Context

Azure Cosmos DB supports key-based connection strings and Microsoft Entra ID
authentication. Shared keys require secure storage and rotation and create a
larger credential exposure risk. NextRung runs on Azure services that support
managed identity and can use developer Azure CLI credentials locally.

## Decision

Use role-based access control for Cosmos DB and do not provide a key-based
fallback. `CosmosConnectionManager` uses `AzureCliCredential` for development
and production-local modes, `ManagedIdentityCredential` when a managed identity
client is configured in Azure, and `DefaultAzureCredential` otherwise. Terraform
owns the required role assignments.

## Consequences

The application does not need to store or rotate Cosmos DB account keys, and
access is attributable through Microsoft Entra ID. Developers must authenticate
with Azure CLI when exercising Cosmos DB locally, and deployed identities must
receive the required data-plane role before startup. Identity or RBAC
misconfiguration fails closed instead of falling back to shared credentials.

## Alternatives Considered

- Store a Cosmos DB key in application configuration: rejected because it adds
  secret storage, distribution, and rotation requirements.
- Store a connection string in Key Vault: rejected because managed identity can
  authenticate directly without introducing a shared database credential.
- Use a key only for local development: rejected because environment-specific
  authentication paths increase drift and key leakage risk.
