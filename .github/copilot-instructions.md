# Copilot Instructions for Milepost

> **Repository**: Milepost (repo: COECheck) — Azure practice maturity & developer productivity assessment platform  
> **Stack**: React 19 / MUI (primary) + AngularJS 1.8.3 (legacy fallback) + Node.js/Express backend  
> **Database**: Azure Cosmos DB with managed identity + local JSON fallbacks  
> **Infrastructure**: Terraform (azurerm/azuread) with remote state in Azure Blob Storage  
> **Authentication**: Azure AD via MSAL (production) / Mock auth (development)  
> **CI/CD**: GitHub Actions with OIDC federated credentials (no stored secrets)

## 📋 Architecture Overview

Milepost is a **dual-frontend assessment platform** with a React/MUI primary UI and AngularJS legacy fallback. The Express server serves the React build from `app/client/dist/` and falls back to AngularJS at `app/public/`. Infrastructure is managed by Terraform with 8 modules.

### Core Components

- **Primary Frontend**: React 19 + MUI (Material Design 3) SPA at `app/client/src/`
- **Legacy Frontend**: AngularJS 1.8.3 at `app/public/` (fallback only — **SCSS changes here do NOT affect what users see**)
- **Backend**: Express.js API with environment-aware routing (`dev-routes.js` vs authenticated routes)
- **Data Layer**: Azure Cosmos DB via managed identity (keys disabled) + local JSON fallbacks
- **Infrastructure**: Terraform in `iac/TF/` — 8 modules (resource_group, security, cosmos_db, app_service, app_service_plan, app_insights, azure_search, apim)
- **Dynamic UI System**: JSON-driven content definitions with API endpoints and fallback mechanisms

### Assessment Types (8)

`coecheck`, `ghskills`, `appseskills`, `dataseskills`, `infraeskills`, `semanagerskills`, `azureseskills`, `devproductivity`

Schemas at `app/config/assessment-types/{type}/schemas/schema.json`.

### React Layout Architecture

- **Theme tokens**: `app/client/src/theme/theme.ts` — `sidebarWidth: 200`, `bottomNavHeight: 64`, `navbarHeight: 60`
- **AppLayout**: `app/client/src/components/layout/AppLayout.tsx` — flex layout, no margin-left (permanent Drawer handles spacing)
- **Sidebar**: MUI Drawer, permanent (desktop) / temporary (mobile), breakpoint at 992px
- **BottomNav**: Mobile only, fixed 64px, z-index 1100

## 🚨 CRITICAL: Working Directory

**ALL development commands must be run from the `app/` directory, not the repository root.**

**🔥 ABSOLUTE RULE: NEVER launch `node server.js` from the workspace root!**

```powershell
# CORRECT ✅
Set-Location F:\Git\COECheck\app
$env:NODE_ENV="development"; $env:PORT="3001"; node server.js

# WRONG ❌ — Will fail with "Cannot find module"
Set-Location F:\Git\COECheck
node server.js
```

## 🔐 SECURITY GUARDRAILS (MANDATORY)

### 🚫 NEVER Expose These Patterns

Copilot must NEVER output, suggest, or include the following in any code, commit message, PR description, issue, comment, or generated content:

| Category | Patterns to Block |
|----------|-------------------|
| **Azure IDs** | Subscription IDs, tenant IDs, resource group names, client IDs, object IDs |
| **Secrets** | Client secrets, Cosmos DB keys, connection strings, SAS tokens, API keys |
| **Resource Names** | Storage account names, Cosmos DB account names, App Service names, ACR names |
| **Endpoints** | Cosmos DB URIs, CDN URLs, App Insights instrumentation keys/connection strings |
| **IP Addresses** | Firewall allow-list IPs, private endpoints |
| **File Contents** | `.env`, `.env.*`, `terraform.tfvars`, `backend.hcl`, `*.tfstate` |

### How to Reference Secrets Safely

```markdown
# ✅ CORRECT — Use placeholders
COSMOS_DB_ENDPOINT=https://<your-cosmos-account>.documents.azure.com:443/
AAD_CLIENT_ID=<your-client-id>
AZURE_SUBSCRIPTION_ID=<your-subscription-id>

# ❌ WRONG — Never use real values
COSMOS_DB_ENDPOINT=https://cosmos-REDACTED.documents.azure.com:443/
```

### Pre-Commit Security Checklist

- [ ] No `.env` files staged (`git diff --cached --name-only | Select-String '\.env'`)
- [ ] No terraform.tfvars or backend.hcl staged
- [ ] No GUIDs matching subscription/tenant/client ID patterns
- [ ] No connection strings or API keys in code
- [ ] Run: `git diff --cached | Select-String -Pattern 'password|secret|key|token|connectionstring' -CaseSensitive:$false`

### Required .gitignore Patterns

```gitignore
# Environment files
.env
.env.*
!.env.example
!.env.docker.example

# Terraform secrets
terraform.tfvars
backend.hcl
*.tfstate
*.tfstate.backup
*.tfplan

# Keys and certificates
*.key
*.pem
*.pfx
*.p12
secrets/

# Azure
.azure/
local.settings.json
```

## ⚡ Quick Start

### Development Setup

```powershell
Set-Location F:\Git\COECheck\app
npm ci
$env:NODE_ENV="development"; $env:PORT="3001"; node server.js
```

### Verify

```powershell
curl http://localhost:3001/health          # Server status
Set-Location F:\Git\COECheck\app; npx jest --no-coverage   # 527+ unit tests
```

### React Frontend Development

```powershell
Set-Location F:\Git\COECheck\app\client
npm run dev      # Vite dev server with HMR
npm run build    # Production build to client/dist/
```

## 🏗️ Infrastructure (Terraform)

### Bootstrap Flow

```
1. az login → set subscription
2. scripts/bootstrap-permissions.ps1        → RBAC grants
3. iac/TF/scripts/run-bootstrap-remote-state.ps1  → create state storage
4. Copy backend.hcl.example → backend.hcl   → fill values
5. iac/TF/scripts/terraform-init.ps1        → init with remote backend
6. terraform plan → terraform apply
7. iac/TF/scripts/set-github-secrets-from-terraform.ps1  → populate GH secrets
8. iac/TF/scripts/generate-env-from-terraform.ps1        → generate app/.env
```

### Key Terraform Files

| File | Purpose |
|------|---------|
| `iac/TF/main.tf` | Root module orchestrating 8 child modules |
| `iac/TF/variables.tf` | All input variables |
| `iac/TF/outputs.tf` | 63 outputs for app config and CI/CD |
| `iac/TF/provider.tf` | azurerm + azuread providers, backend config |
| `iac/TF/terraform.tfvars.example` | Template — copy to `terraform.tfvars` |
| `iac/TF/backend.hcl.example` | Template — copy to `backend.hcl` |

### ⚠️ Terraform Security Rules

- **NEVER** read, output, or reference values from `terraform.tfvars` or `backend.hcl`
- **NEVER** include subscription IDs, tenant IDs, or resource names from tfvars in responses
- Always use `var.subscription_id` references in .tf code, never literal GUIDs
- Use `terraform.tfvars.example` with placeholder values for documentation

## 🔄 Dynamic UI Pattern

Every AngularJS page controller implements this pattern:

```javascript
function fetchUiDefinition() {
  $http.get("/api/ui/page-key")
    .then(function (response) {
      $scope.ui = response.data;
      $scope.loading = false;
    })
    .catch(function (error) {
      $scope.ui = { title: "Default Title" /* full fallback */ };
      $scope.loading = false;
    });
}
```

UI definitions: `config/assessment-types/<type>/ui/[page]-ui.json` (shared: `config/assessment-common/ui/`).

## 🛠️ Development Workflow

### Making Changes

1. **React UI changes**: Edit files in `app/client/src/`, rebuild with `npm run build` in `app/client/`
2. **Legacy SCSS changes**: Edit in `app/public/stylesheets/`, compile with `cd app && npx gulp sass` (affects AngularJS fallback only)
3. **Backend changes**: Edit in `app/routes/`, restart server
4. **Terraform changes**: Edit in `iac/TF/`, run `terraform plan` then `terraform apply`

### CSS Architecture (Dual Frontend)

| Layer | Location | Affects |
|-------|----------|---------|
| React theme tokens | `app/client/src/theme/theme.ts` | **Primary UI** (what users see) |
| MUI component sx props | `app/client/src/components/` | **Primary UI** |
| SCSS source files | `app/public/stylesheets/*.scss` | Legacy AngularJS fallback only |
| Compiled CSS | `app/public/lib/css/main.css` | Auto-generated, gitignored |

**⚠️ CRITICAL**: Editing SCSS files does NOT change the active UI. The React frontend is served from `app/client/dist/`.

### Environment Detection

- `NODE_ENV=development`: Mock auth, `dev-routes.js`, port 3001
- `NODE_ENV=production-local`: Real auth config, local Cosmos, port 3001
- `NODE_ENV=production`: Full Azure AD + managed identity

### Mock User Switching (Dev Mode)

```bash
POST /api/dev/switch-user   { "userType": "admin" | "contributor" | "reader" }
```

## 🧪 Testing

| Type | Command | Count |
|------|---------|-------|
| Unit (Jest) | `cd app && npx jest --no-coverage` | 527+ tests |
| E2E (Playwright) | `cd app && npx playwright test` | Requires running server |
| Scoring | `tests/unit/scoring-calculations.test.js` | Scoring calculations + schema validation |

### Key Test Patterns

- Mock `global.fetch` for UI API calls
- `$scope.$apply()` for Angular digest cycles
- Playwright expects server on `localhost:3001` (dev) or `:3004` (CI)

## 📁 Project Structure

```
app/
├── client/                    # React/MUI primary frontend
│   └── src/
│       ├── components/layout/ # AppLayout, Sidebar, TopNav, BottomNav
│       ├── pages/             # Home, Dashboard, Assessment pages
│       ├── theme/theme.ts     # MUI theme + layout tokens
│       └── auth/              # MSAL authentication provider
├── public/                    # AngularJS legacy fallback
│   ├── app/[module]/          # Controllers + templates
│   └── stylesheets/           # SCSS source (legacy only)
├── config/
│   ├── assessment-types/      # Per-type schemas, UI definitions
│   └── assessment-common/     # Shared UI definitions
├── routes/                    # Express API routes
├── middleware/                # Auth, RBAC middleware
└── server.js                  # Express entry point
iac/TF/                        # Terraform infrastructure
├── main.tf, variables.tf, outputs.tf, provider.tf
├── modules/                   # 8 Terraform modules
└── scripts/                   # Bootstrap & helper scripts
scripts/                       # Repo-level scripts (permissions, SCSS compile)
tests/                         # Unit + E2E tests
docs/                          # Consolidated documentation
```

## 🔌 Integration Points

### Authentication Flow

- **Development**: Mock service returns hardcoded user data, switchable roles
- **Production**: Azure AD via MSAL with JWT validation middleware
- **RBAC**: `admin` (full access), `contributor` (create/edit assessments), `reader` (view only)

### Database Access

- **Primary**: Cosmos DB via managed identity (`USE_MANAGED_IDENTITY=true`)
- **Fallback**: Local JSON files under `config/assessment-types/` hierarchy
- **Connection**: `CosmosConnectionManager` in `app/config/cosmos-connection-manager.js`

### CI/CD Pipeline

| Workflow | Purpose |
|----------|---------|
| `01-ci.yml` | Lint, test, build |
| `10-infra-plan.yml` | Terraform plan |
| `11-infra-apply.yml` | Terraform apply |
| `20-build-zip.yml` | Build deployment package |
| `21a-deploy-appservice-zip.yml` | Deploy to App Service |
| `30-build-container.yml` | Build Docker image |
| `32-release-aca-container.yml` | Deploy to Container Apps |

All workflows use **OIDC federated credentials** — no stored Azure secrets.

## ⚠️ Common Gotchas

1. **Working Directory**: Commands must run from `app/` — "Cannot find module" means wrong directory
2. **React vs SCSS**: Editing SCSS does NOT change what users see — edit React theme/components instead
3. **npm start**: Broken — use `node server.js` directly
4. **Double margin-left**: MUI permanent Drawer already pushes content via flex — do NOT add `ml` on main content
5. **Port conflicts**: Always kill existing processes before starting server
6. **Terraform state**: Backend block in `provider.tf` may be commented out for local dev — uncomment for CI/CD
7. **Secrets in env files**: NEVER commit `.env`, `.env.local`, `.env.production*`, `terraform.tfvars`, or `backend.hcl`

## 🎯 Key Principles

- 🔐 **Security First**: Never commit or expose secrets, IDs, or resource names
- 📁 **Work from app/**: All dev commands run from the app directory
- ⚛️ **React Primary**: All UI changes go to `app/client/src/`, not SCSS
- 🔄 **Dynamic UI**: AngularJS pages implement the UI definition pattern with fallbacks
- 🏗️ **IaC**: All infrastructure managed via Terraform — no manual Azure portal changes
- 🧪 **Test Coverage**: 527+ unit tests, scoring validation, E2E flows
- 🤖 **OIDC**: CI/CD uses federated credentials — no stored secrets in GitHub
