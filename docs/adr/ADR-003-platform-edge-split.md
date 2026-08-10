# ADR-003: Platform vs edge IaC split (Front Door / DNS)

## Status

Accepted

## Context

NextRung needs a static frontend (Model B) and ACA API (Model C) while keeping
data-plane resources private and RBAC-only. Today a single Terraform root
(`iac/TF`) owns app resources **and** optional classic CDN (`azurerm_cdn_*`,
`Standard_Microsoft`, deprecated path). That couples:

- **Slow platform change** (Cosmos, identity, ACA, storage, ACR) to
- **Faster edge change** (CDN/Front Door, custom domains, TLS, WAF, cache purge)

Opening the static storage account to the public internet solely so browsers can
hit `*.web.core.windows.net` also fights BaseCoat RBAC/network posture and the
shearing-layers rule: edge concerns must not force platform to stay public.

## Decision

We will split Azure IaC into **two roots with separate state and apply cadence**:

| Root | Path | Owns | Public internet |
|------|------|------|-----------------|
| **Platform** | `iac/TF/` | RG, identity/OIDC, Cosmos, ACR, ACA/App Service plan, App Insights, **private** static storage (`$web` origin), optional AI modules | No (Deny + PNA disabled or PE-only) |
| **Edge** | `iac/edge/` | Azure Front Door (Standard/Premium), WAF policy, custom domains/DNS mappings, cache rules, purge identity wiring | Yes (only edge endpoints) |

Contracts:

1. **Edge reads platform via remote state** (`data.terraform_remote_state.platform`)
   — storage account id/name, web host name, resource group, optional ACA FQDN.
2. **Platform never creates CDN/Front Door/DNS** after this ADR (classic CDN
   resources in `iac/TF` are removed or left `count = 0` deprecated).
3. **GitHub secrets/vars for public URLs** come from **edge outputs**
   (`STATIC_SITE_URL`, custom domain) via `set-github-secrets-from-terraform.ps1`
   edge counterpart (`set-github-secrets-from-edge.ps1`) — not hand-authored CI tfvars. Edge also owns Entra SPA redirect URI updates for the public FE URL.
4. **CI upload to `$web`** uses OIDC + RBAC; network path is PE/VNet runner or
   temporary FW IP **only while** platform still has a transitional public path —
   durable IP allowlists remain forbidden.
5. **Apply order:** platform apply → edge apply. Destroy order reverse.
6. **Entra chicken-egg (internal vs public identifiers) — #569:**

   | Concern | Root | Resources |
   |---------|------|-----------|
   | **Internal** API exposure | Platform `iac/TF` `module.security` | App registration, app roles, OAuth scopes, `azuread_application_identifier_uri` (`api://{clientId}`), `azuread_application_api_access` (own + Graph), pre-authorized, delegated permission grant |
   | **Public** SPA redirects | Edge `iac/edge` `entra.tf` | `azuread_application_redirect_uris` (SPA) for localhost + AFD/custom domain + public ACA + App Service hosts |
   | **App Insights** | Platform `iac/TF` `module.app_insights` | One component; `APPLICATIONINSIGHTS_CONNECTION_STRING` + `APPINSIGHTS_INSTRUMENTATIONKEY` + `APPINSIGHTS_CLOUD_ROLE_NAME` on App Service and ACA |

   - Platform creates the app **without** needing the AFD hostname.
   - Edge reads `app_application_id` from platform remote state and attaches SPA URIs after AFD exists.
   - Platform `azuread_application` **must** `ignore_changes` on `single_page_application` so platform apply never wipes edge SPA URIs.
   - After any platform Entra change, re-run **edge apply** if SPA redirects drift.
   - Do not set identifier URI or SPA redirects permanently via CLI.

## Consequences

### Positive

- Platform can stay private; only Front Door is the public surface.
- Edge (certs, domains, WAF) can ship without risking Cosmos/ACA plans.
- Aligns with BaseCoat shearing layers (Structure vs Skin/Services).
- Replaces deprecated classic CDN with Front Door as the supported product.

### Negative

- Two state files, two plan/apply workflows, two secret-sync scripts.
- Local/dev must document “platform only” vs “full stack with edge”.
- Private origin to storage requires AFD Premium + Private Link **or** a
  deliberate transitional public origin (see design debate).

### Risks

| Risk | Mitigation |
|------|------------|
| Edge apply without fresh platform state | Edge plan fails closed if remote state outputs missing |
| Split-brain URLs (App Service CORS vs AFD host) | Single `STATIC_SITE_URL` from edge; platform CORS list consumes it as input var later |
| Classic CDN left enabled in old state | Platform plan destroys `count=0` CDN; document one-time cleanup |

## Alternatives Considered

See `docs/architecture/PLATFORM_EDGE_LAYERS.md`.

## Related

- Issue #543 (implementation tracking)
- Issue #541 (FE B + ACA C target; platform skeleton)
- Parent #531 environment platform plan

