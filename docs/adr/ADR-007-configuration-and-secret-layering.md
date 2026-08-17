# ADR-007: Layer Configuration and Secrets by Ownership

## Status

Proposed

## Context

NextRung stores runtime configuration across four surfaces with no single owner
and no drift detection. Terraform app settings carry infrastructure-derived
endpoints, `app/.env.example` documents developer defaults, a Cosmos DB
`SystemConfig` document holds feature flags, and a dev fallback JSON file
mirrors those flags for local work. Nothing reconciles them, so a value can be
correct in one surface and stale in another without any signal.

Two consequences of that sprawl are already visible. The Entra confidential
client secret used by the on-behalf-of flow is materialized as a plaintext App
Service application setting, readable by anyone with Reader on the site. Feature
flags resolve exclusively from Cosmos DB and deny every gated capability when
that read fails, so a transient database fault blanks the interface rather than
degrading it. The same Cosmos dependency caused a production outage tracked in
ADR-004's follow-up work.

Azure offers two managed services that address different halves of the problem.
Key Vault stores secret material with RBAC, soft delete, and purge protection.
App Configuration stores non-secret keys and feature flags with labels, point-in-time
history, and a sentinel-based refresh model. Choosing only one forces a
compromise: Key Vault alone treats every flag as a secret and loses labels and
cheap refresh, while App Configuration alone stores secret material in a service
without purge protection or a secrets-specific access model.

A hard constraint applies to any option. No configuration source may require a
secret in order to retrieve a secret. Introducing a store whose own credential
must be distributed would relocate the exposure rather than remove it.

## Decision

Split configuration by ownership across four layers, each with one authority.

Key Vault owns secret material and nothing else. App Service reads it through
`@Microsoft.KeyVault` references resolved by the platform, so secret values never
appear in application settings, Terraform plan output, or process environment
listings. App Configuration owns feature flags and non-secret runtime
configuration, and stores Key Vault references rather than secret values wherever
the two must be combined. Terraform application settings continue to own
infrastructure-derived endpoints, which are already correct and need no
indirection. Cosmos DB continues to own tenant and assessment data.

Every retrieval path authenticates with the application's user-assigned managed
identity, which the platform issues. No layer holds a credential that unlocks
another layer, which satisfies the bootstrap constraint. The App Configuration
endpoint and the Key Vault URI are both non-secret URLs and are supplied as
ordinary Terraform-managed application settings.

Feature flag resolution becomes an additive chain. App Configuration is
consulted first, Cosmos `SystemConfig` second, catalog defaults third, and the
existing deny-all behavior remains only as the terminal case. The chain degrades
into current behavior when App Configuration is unreachable, so adoption carries
no availability regression and a bad flag value is reverted by deleting a key.

The existing `feature-flag-catalog.js` contract is retained unchanged. Its
fail-closed defaults and degrade modes are the mechanism that makes a config
store outage safe, so only the storage backend moves.

The `app_client_secret` Terraform output is retained. It feeds the GitHub secret
synchronization script, and GitHub Actions runners cannot reach a
private-endpoint-only vault, so workflows that need the value continue to read it
from GitHub Secrets.

## Consequences

Secret material stops appearing in application settings and acquires soft delete,
purge protection, and per-identity RBAC. Flag changes stop requiring a Cosmos
write and gain labels, history, and revert-by-deletion. A Cosmos fault no longer
blanks gated capability, because App Configuration and catalog defaults sit ahead
of the deny-all case.

The change adds two Azure resources, two private DNS zones, and two role
assignments that must both be present before Key Vault references resolve
through App Configuration. Granting only the App Configuration role produces a
partial failure in which configuration loads and secrets return empty, which is
harder to diagnose than a clean denial.

Retaining the value in GitHub Secrets means the client secret exists in three
places until the shared secret is eliminated. Rotation must therefore stay driven
by `terraform apply` followed by the synchronization script, never by manual edits
in any one surface, or the copies will diverge.

Unresolved Key Vault references fail at request time rather than at startup,
because App Service substitutes an empty value and the application only reads it
when a token exchange occurs. Startup validation is required to convert this into
an immediate, obvious failure.

The App Service `keyVaultReferenceIdentity` property must be set to the
user-assigned identity. The site currently requests system-assigned resolution
while having no system-assigned identity, so any reference added before this is
corrected resolves against a principal that does not exist. This property cannot
be set in the Azure portal, which reinforces the requirement that it live in
Terraform.

This decision reduces but does not remove the shared Entra secret. The follow-up
work to replace it with a certificate or federated credential supersedes the Key
Vault containment described here, at which point the vault retains only
non-Entra secret material.

## Alternatives Considered

- Key Vault only, with flags stored as secrets: rejected because it charges
  secret-grade cost and latency for non-secret values, loses environment labels
  and sentinel refresh, and gives flag changes the same blast radius as
  credential changes.
- App Configuration only, with secrets stored as regular keys: rejected because
  App Configuration provides no purge protection and no secrets-specific access
  model, so it weakens the posture it was introduced to improve.
- Keep flags in Cosmos DB and add Key Vault only: rejected because it leaves the
  availability coupling that already caused an outage, and leaves flag changes as
  data writes against the tenant database.
- Environment variables managed solely through Terraform: rejected because every
  flag change would require an infrastructure apply, which is too slow for the
  kill-switch use case the flags exist to serve.
- Store the App Configuration connection string as a bootstrap secret: rejected
  because it violates the constraint that no secret may be required to retrieve a
  secret. Local authentication is disabled on the store for the same reason.
