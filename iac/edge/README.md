# Edge stack (Front Door / DNS)

**Layer:** Skin + edge Services (see `docs/architecture/PLATFORM_EDGE_LAYERS.md`, ADR-003)  
**Tracking:** #543  

This root is **separate** from `iac/TF` (platform). It must not recreate Cosmos, ACA, identity, or storage accounts. It **references platform remote state** and publishes the only intended public HTTPS surface for the static frontend (and optional API routes later).

## Layout

| File | Purpose |
|------|---------|
| `provider.tf` | azurerm + remote backend (distinct state key) |
| `variables.tf` | SKU, domains, feature flags |
| `main.tf` | Remote state data + Front Door resources |
| `outputs.tf` | `static_site_url`, AFD hosts, DNS validation |
| `backend.hcl.example` | State key `edge.tfstate` (example only) |
| `scripts/set-github-secrets-from-edge.ps1` | Push edge outputs → GH secrets/vars |

## Apply order

```text
1. iac/TF     terraform apply   # platform
2. iac/edge   terraform apply   # edge (needs platform state)
```

## Backend

Use the **same storage account** as platform state if desired, **different key**:

```hcl
# backend.hcl (gitignored) — placeholders only
resource_group_name  = "<tfstate-rg>"
storage_account_name = "<tfstate-sa>"
container_name       = "tfstate"
key                  = "nextrung-edge.tfstate"
use_azuread_auth     = true
```

## Platform remote state contract

Required platform outputs:

- `managed_storage_account_name`
- `managed_storage_url` (web endpoint; may be private)
- `resource_group_name`
- `location` (optional)
- Later: ACA FQDN for `/api` origin

## Security

- No shared keys. OIDC/RBAC only.
- No durable public IP allowlists on origin storage.
- Secrets only via GitHub Secrets; sync scripts push TF outputs.

## Status

Scaffold / contract only until W1 (`var.enable_front_door = true` + origin/route resources).
