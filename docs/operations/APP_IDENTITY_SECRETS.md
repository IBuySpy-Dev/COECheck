# App identity: managed identity vs Entra client secret (#460 / AUDIT-018)

## Audit claim

Terraform injects an Azure AD **client secret** into the app host, diluting managed-identity posture.

## Split responsibilities

| Concern | Mechanism | Secret? |
|---------|-----------|---------|
| Cosmos / Storage / ACR / Azure data plane | **User-assigned managed identity** + RBAC | **No** — keys disabled on Cosmos/Storage |
| Deploy from GitHub Actions | **OIDC federated credential** on deploy SP | **No** client secret |
| Entra **OBO / confidential client** (MSAL server) | App registration **client secret** (`AAD_CLIENT_SECRET`) | **Yes** — required today for OBO token exchange |

Code paths:

- `app/middleware/obo-auth.js`, `app/config/msal-auth.js` → `AAD_CLIENT_SECRET`
- TF: `main.tf` app settings `AAD_CLIENT_SECRET = module.security.app_client_secret`
- Data plane: `USE_MANAGED_IDENTITY=true`, Cosmos keys off

## Conclusion for AUDIT-018

- **Azure resource access anti-pattern is already remediated** (MI + RBAC, no Cosmos/Storage keys in app settings).
- **Remaining secret** is Entra confidential-client material for OBO, not Azure control-plane keys.
- Rotation: [CREDENTIAL_ROTATION.md](./CREDENTIAL_ROTATION.md) (90-day Entra secret).
- Follow-up (not blocking): replace app client secret with **certificate** or **federated credentials** on the MSAL app registration (Entra workload identity for apps). Track separately if product prioritizes secretless OBO.

## Verification checklist

```text
[x] Cosmos account keys disabled / SQL RBAC on app UAMI
[x] Storage shared_access_key_enabled = false
[x] GHA deploy via OIDC (no AZURE_CLIENT_SECRET)
[x] AAD_CLIENT_SECRET only for Entra MSAL confidential client
[ ] AAD_CLIENT_SECRET moved from plaintext app setting to Key Vault reference (#767)
[ ] Cert/FIC for MSAL app — supersedes the above (#769)
```

## Update: containment and elimination

The "remaining secret" above is still materialized as a **plaintext App Service
app setting** (`main.tf` → `AAD_CLIENT_SECRET`), readable by anyone with Reader
on the site. Two tracked follow-ups address this:

- **#767** — move the value into Key Vault and replace the app setting with an
  `@Microsoft.KeyVault` reference. Containment only; the shared secret still exists.
- **#769** — replace the shared secret with a certificate or federated
  credential, which removes the need for a vault entry at all. This supersedes #767.

The follow-up marked "optional / product backlog" above is now **#769** and is
the higher priority of the two, because containment does not reduce the number of
credentials in circulation.

See [ADR-007](../adr/ADR-007-configuration-and-secret-layering.md) for the
layering decision and
[KEY_VAULT_AND_APP_CONFIG](./KEY_VAULT_AND_APP_CONFIG.md) for the rotation and
verification process.
