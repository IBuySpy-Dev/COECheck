# Key Vault and App Configuration operations

Process runbook for seeding, rotating, verifying, and troubleshooting the
configuration and secret layers.

Specification: [configuration-layers](../reference/configuration-layers.md).
Decision: [ADR-007](../adr/ADR-007-configuration-and-secret-layering.md).

## Ordering constraint

Apply in this order. Steps 1–3 must all be in place before any Key Vault
reference is introduced, or the reference resolves against a principal that does
not exist and fails silently at request time.

| Step | Change | Why it must come first |
|---|---|---|
| 1 | Private DNS zones for `vaultcore` and `azconfig` | Reference resolution needs private DNS before public access is disabled |
| 2 | `key_vault_reference_identity_id` on the web app | Site currently requests system-assigned resolution and has no system-assigned identity |
| 3 | Role assignments (both roles per identity) | Partial grants produce empty secrets rather than clean denials |
| 4 | Key Vault reference replaces the plaintext app setting | Safe only after 1–3 |
| 5 | App Configuration store and flag source | Depends on the same identity and DNS work |

Steps 1–3 are non-breaking on their own and can ship independently of step 4.

## Seeding a secret

Secrets are seeded by Terraform, never by hand. Manual portal edits are
overwritten on the next apply and cause the copies to diverge.

```powershell
Set-Location F:\Git\COECheck\iac\TF
terraform plan -target=module.key_vault
terraform apply -target=module.key_vault
```

Verify the secret exists without printing its value:

```powershell
az keyvault secret show --vault-name <vault> --name aad-client-secret `
  --query "{name:name, enabled:attributes.enabled, updated:attributes.updated}" -o table
```

## Rotation

The AAD client secret exists in three places until #769 removes the shared
secret entirely: the App Service configuration (as a reference), Key Vault (the
value), and GitHub Secrets (for workflows that cannot reach a private vault).

Rotation must be driven end to end by Terraform plus the synchronization script.
Editing any single surface by hand causes drift.

```powershell
# 1. Rotate the underlying Entra credential and store the new value
Set-Location F:\Git\COECheck\iac\TF
terraform apply -target=module.security -target=module.key_vault

# 2. Re-sync GitHub Secrets from Terraform outputs
.\scripts\set-github-secrets-from-terraform.ps1 -Environment dev

# 3. Confirm the app picked up the new version
az webapp restart --name <app> --resource-group <rg>
```

Key Vault references use a **versionless** secret URI, so a new secret version is
picked up without a Terraform change to the app settings. The restart forces
immediate re-resolution rather than waiting for the platform cache to expire.

Log the rotation in the append-only table in
[CREDENTIAL_ROTATION](./CREDENTIAL_ROTATION.md). Record the date, actor, and
secret class — never the value.

## Why the value stays in GitHub Secrets

Once the vault is private-endpoint-only, GitHub-hosted runners cannot reach it.
Without a copy in GitHub Secrets, every workflow needing the value would have to
open and close a runner IP allowlist on the vault firewall, which is a durable
public allowlist pattern that ADR-003 rules out.

This does not conflict with the repository OIDC policy. That policy targets
`AZURE_CLIENT_SECRET` for service-principal login, which this repository does not
use — confirmed by the absence of that secret in `gh secret list`.
`AAD_CLIENT_SECRET` is an *application* credential for the on-behalf-of flow, a
different class.

The `app_client_secret` Terraform output must be **retained**. It is consumed by
`iac/TF/scripts/set-github-secrets-from-terraform.ps1`; removing it breaks the
synchronization path. The output is already marked sensitive.

## Changing a feature flag

Flag changes are App Configuration key writes and require no deployment.

```powershell
# Set a flag for one environment
az appconfig kv set --name <store> --key "nextrung/flags/<flag-name>" `
  --label dev --value "true" --auth-mode login

# Trigger refresh across running instances
az appconfig kv set --name <store> --key "nextrung/sentinel" `
  --label dev --value "$(Get-Date -Format o)" --auth-mode login
```

Rollback is deleting the key, which drops resolution to the next source in the
chain:

```powershell
az appconfig kv delete --name <store> --key "nextrung/flags/<flag-name>" `
  --label dev --auth-mode login --yes
```

Use `--auth-mode login` on every command. Local authentication is disabled on the
store, so connection-string based commands fail by design.

## Verification checklist

Run after any change to the configuration layers.

```text
[ ] keyVaultReferenceIdentity resolves to the user-assigned identity
[ ] Both private DNS zones exist and are linked to the VNet
[ ] App identity holds App Configuration Data Reader AND Key Vault Secrets User
[ ] No app setting contains a literal secret value
[ ] App Service health endpoint returns 200
[ ] A protected endpoint returns 401 (auth working) rather than 500 (config broken)
```

Identity check — the property that is invisible in the portal:

```powershell
az webapp show --name <app> --resource-group <rg> `
  --query "{kvRefIdentity:keyVaultReferenceIdentity, vnetRouteAll:siteConfig.vnetRouteAllEnabled}" -o table
```

Confirm no plaintext secret remains in configuration. A Key Vault reference
appears as the literal `@Microsoft.KeyVault(...)` string, which is the expected
result:

```powershell
az webapp config appsettings list --name <app> --resource-group <rg> `
  --query "[?name=='AAD_CLIENT_SECRET'].{name:name, isReference:starts_with(value,'@Microsoft.KeyVault')}" -o table
```

To distinguish a client ID from a secret without printing either, compare
lengths. A GUID client ID is 36 characters; an Entra client secret is 40:

```powershell
az webapp config appsettings list --name <app> --resource-group <rg> `
  --query "[?starts_with(name,'AAD_')].{name:name, valueLength:length(value)}" -o table
```

## Troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| Secret resolves to empty string | `keyVaultReferenceIdentity` points at a missing identity | Set `key_vault_reference_identity_id` in Terraform; not settable in the portal |
| Literal `@Microsoft.KeyVault(...)` reaches application code | Reference syntax invalid, or identity lacks `Key Vault Secrets User` | Validate the reference syntax and the role assignment |
| Reference resolution times out | Missing `privatelink.vaultcore.azure.net` zone or VNet link | Verify DNS zone and VNet link exist |
| Config loads but secrets are empty | Only `App Configuration Data Reader` granted | Also grant `Key Vault Secrets User` on the vault |
| Flags all disabled after deploy | Full resolution chain failed through to `denyAllFlags()` | Check App Configuration reachability, then Cosmos |
| Throttling on the config store | Per-key refresh registration | Register the sentinel key only, ≥30s interval |
| `terraform destroy` leaves the vault | Purge protection enabled | Expected. Wait out the retention window or use a new name |

Purge protection is irreversible once enabled. A vault name cannot be reused
until the soft-delete retention window expires.

## Failure mode inherited from the flag chain

If every source in the resolution chain fails, `denyAllFlags()` hides all gated
capability. This is deliberate fail-closed behavior, but it presents to users as
a blank interface rather than an error — the same signature as the outage in
#764.

Diagnose by walking the chain in order rather than assuming the last source
failed. The health endpoint remains available in this state because core routes
are not flag-gated.

## Related

- [configuration-layers](../reference/configuration-layers.md) — layer spec and key naming
- [ADR-007](../adr/ADR-007-configuration-and-secret-layering.md) — decision and alternatives
- [APP_IDENTITY_SECRETS](./APP_IDENTITY_SECRETS.md) — managed identity vs client secret split
- [CREDENTIAL_ROTATION](./CREDENTIAL_ROTATION.md) — cadence by secret class
- [PLATFORM_RUNBOOK](./PLATFORM_RUNBOOK.md) — platform operations
- [oidc-federation](../guardrails/oidc-federation.md) — why deploy uses no client secret
