# ADR-002: Use Managed Identity for Cosmos DB Access

## Status

Accepted

## Context

Azure Cosmos DB can be accessed via connection strings with keys or via Azure AD authentication with managed identity. Key-based access requires rotating secrets and storing them securely. The application already runs on Azure App Service which supports system-assigned managed identity.

## Decision

Use Azure AD authentication via managed identity for all Cosmos DB access in production. Cosmos DB account keys are disabled. The `CosmosConnectionManager` (`app/config/cosmos-connection-manager.js`) uses `DefaultAzureCredential` when `USE_MANAGED_IDENTITY=true`. Local development falls back to JSON files.

## Consequences

**Positive:**
- No secrets to rotate or store for database access
- Follows Azure security best practices and zero-trust principles
- Audit trail via Azure AD logs
- Eliminates key leakage risk

**Negative:**
- Local development cannot use managed identity — requires JSON fallback or Cosmos emulator
- Slightly more complex initial setup (RBAC role assignments on Cosmos account)

**Neutral:**
- Terraform manages the role assignments automatically via the `cosmos_db` module

## Alternatives Considered

| Option | Rejected Because |
|--------|-----------------|
| Connection string with key | Requires secret rotation, storage in Key Vault, and key leak risk |
| Key Vault-stored connection string | Adds dependency on Key Vault; managed identity is simpler for Cosmos |

## Follow-up Actions

- None — implementation complete via Terraform module and `CosmosConnectionManager`
