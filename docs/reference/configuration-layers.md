# Configuration and Secret Layers

Reference specification for where every runtime value lives, how it is
retrieved, and what happens when retrieval fails.

Decision record: [ADR-007](../adr/ADR-007-configuration-and-secret-layering.md).
Tracking: #767 (Key Vault), #768 (App Configuration), #769 (secretless OBO).

## Layer ownership

Each value has exactly one authoritative layer. If a value appears in two
layers, one of them is drift.

| Layer | Owns | Retrieved by | Example |
|---|---|---|---|
| **Key Vault** | Secret material only | App Service `@Microsoft.KeyVault` reference, resolved platform-side | `aad-client-secret` |
| **App Configuration** | Feature flags, non-secret runtime config | App SDK via `DefaultAzureCredential` | `nextrung/flags/assessment-export` |
| **Terraform `app_settings`** | Infrastructure-derived endpoints | Set directly at apply time | `COSMOS_DB_ENDPOINT`, `AZURE_CLIENT_ID` |
| **Cosmos DB** | Tenant and assessment data | Data-plane RBAC via managed identity | Assessment documents |

Never place secret material in App Configuration, Terraform `app_settings`, or
Cosmos DB. Never place tenant data in App Configuration.

## Bootstrap chain

The governing rule: **no configuration source may require a secret in order to
retrieve a secret.**

| Retrieval path | Root of trust | Holds a credential? |
|---|---|---|
| App Service → Key Vault reference | Platform-issued managed identity | No |
| App runtime → App Configuration | Platform-issued managed identity | No |
| App Configuration → Key Vault reference | Platform-issued managed identity | No |
| GitHub Actions → Azure | OIDC federated credential | No |

Both bootstrap seeds are non-secret URLs supplied as ordinary application
settings, so nothing needs to be unlocked before configuration can be read:

| Setting | Value | Secret? |
|---|---|---|
| `AZURE_APPCONFIG_ENDPOINT` | App Configuration store URL | No |
| `AZURE_KEY_VAULT_URI` | Key Vault URI | No |
| `AZURE_CLIENT_ID` | User-assigned identity client ID | No |

Local authentication is disabled on App Configuration (`local_auth_enabled = false`)
and Key Vault uses RBAC authorization only. There is no connection string or
access policy anywhere in the chain.

## Required role assignments

App Configuration stores Key Vault *references*, not secret values. Resolving
that chain requires the application identity to hold **both** roles. Granting
only the first produces a partial failure in which configuration loads and
secrets return empty.

| Identity | Role | Scope |
|---|---|---|
| App user-assigned identity | `App Configuration Data Reader` | App Configuration store |
| App user-assigned identity | `Key Vault Secrets User` | Key Vault |
| Deployment identity | `App Configuration Data Owner` | App Configuration store |
| Deployment identity | `Key Vault Secrets Officer` | Key Vault |

## Key naming

App Configuration keys use a three-segment hierarchy. Environment is expressed
as a **label**, never as a separate store or a key prefix.

```text
nextrung/{component}/{key}
```

| Rule | Value |
|---|---|
| Case | kebab-case throughout |
| Flags | `nextrung/flags/{flag-name}` |
| Config | `nextrung/config/{setting-name}` |
| Secret references | `nextrung/secrets/{name}` → Key Vault reference content type |
| Environment | Label: `dev`, `staging`, `prod` |
| Refresh sentinel | `nextrung/sentinel` |

Key Vault secret names use kebab-case with no prefix: `aad-client-secret`.

## Flag resolution chain

Resolution is **additive**. Each source is consulted in order and the first hit
wins. The chain degrades into pre-existing behavior, so adoption carries no
availability regression.

```text
App Configuration  →  Cosmos SystemConfig  →  catalog defaults  →  deny-all
```

| Stage | Source | Behavior on failure |
|---|---|---|
| 1 | App Configuration | Fall through, serve last-known-good cache |
| 2 | Cosmos `SystemConfig` | Fall through |
| 3 | `feature-flag-catalog.js` defaults | Fall through |
| 4 | `denyAllFlags()` | Terminal — gated capability hidden |

`app/config/feature-flag-catalog.js` remains the authoritative contract. Its
fail-closed defaults and degrade modes (`hide`, `disable`, `readonly`,
`fallback`, `hard-block`) are what make a config-store outage safe. Only the
storage backend changes.

Rollback for a bad flag value is deleting the App Configuration key, which drops
resolution back to the previous source. No deployment is required.

## Refresh behavior

Register **only** the sentinel key for refresh, with an interval of at least
30 seconds. Registering every key individually multiplies request volume against
the store and can trip throttling, turning a configuration service into a new
failure source.

Cache last-known-good values. Stale configuration is safer than an unavailable
application.

## Private networking

Both stores sit behind private endpoints when `enable_private_networking` is
true (the default). Required private DNS zones, owned by `modules/network`:

| Zone | For |
|---|---|
| `privatelink.vaultcore.azure.net` | Key Vault |
| `privatelink.azconfig.io` | App Configuration |

Prerequisites, both satisfied by the VNet integration work in #764:

- App Service regional VNet integration on `snet-appsvc`
- `vnet_route_all_enabled = true`

Without these, platform-side Key Vault reference resolution falls back to public
DNS and fails once public network access is disabled.

## Known failure modes

| Failure | Symptom | Mitigation |
|---|---|---|
| `keyVaultReferenceIdentity` points at a missing identity | Reference resolves to empty string; token exchange fails at request time | Set `key_vault_reference_identity_id` to the user-assigned identity in Terraform. Not settable in the portal. |
| Missing private DNS zone | Reference resolution times out | Zones defined in `modules/network` `local.private_dns_zones` |
| Only one of the two roles granted | Config loads, secrets empty | Assign both roles per the table above |
| Unresolved reference reaches the app | Runtime failure in `obo-auth.js`, not at boot | Startup validation rejects empty or literal `@Microsoft.KeyVault(...)` values |
| Per-key refresh registration | Throttling under load | Sentinel key only, ≥30s interval |

## Module interfaces

| Module | Key inputs | Key outputs |
|---|---|---|
| `modules/key_vault` | `app_principal_id`, `deployer_principal_id`, `enable_private_networking`, `aad_client_secret` | `key_vault_id`, `key_vault_uri`, `aad_client_secret_reference` |
| `modules/app_configuration` | `app_principal_id`, `deployer_principal_id`, `enable_private_networking`, `key_vault_secret_references` | `endpoint`, `app_configuration_id` |
| `modules/network` | `key_vault_id`, `app_configuration_id` | Private endpoints, DNS zones |

Private endpoints are created by `modules/network`, not by the store modules, so
private endpoint and DNS ownership stays in one place. The `key_vault_id` and
`app_configuration_id` inputs default to empty string, which disables the
corresponding endpoint and avoids a create-order cycle on first apply.

The `aad_client_secret_reference` output is a **pointer, not a value**. It is
deliberately not marked sensitive so it can be verified in plan output; the
literal string is useless without the managed identity that resolves it.

## Related

- [ADR-007](../adr/ADR-007-configuration-and-secret-layering.md) — decision and alternatives
- [ADR-002](../adr/ADR-002-cosmos-managed-identity.md) — identity-based data access
- [ADR-004](../adr/ADR-004-private-link-service-connector.md) — private link topology
- [Key Vault and App Configuration operations](../operations/KEY_VAULT_AND_APP_CONFIG.md) — seeding, rotation, verification
- [APP_IDENTITY_SECRETS](../operations/APP_IDENTITY_SECRETS.md) — managed identity vs client secret split
- [CREDENTIAL_ROTATION](../operations/CREDENTIAL_ROTATION.md) — rotation cadence by secret class
