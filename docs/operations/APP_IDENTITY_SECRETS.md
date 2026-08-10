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
[ ] (optional) Cert/FIC for MSAL app — product backlog
```
