# NextRung

**Multi-Framework Maturity & Skills Assessment Platform**

NextRung helps organizations evaluate and track the maturity of their Azure practices, developer productivity, and engineering skills. Evaluators complete structured assessments across multiple dimensions — from COE readiness to DORA/SPACE/DevEx metrics — then receive personalized recommendations and curated learning paths.

![NextRung Home](media/screenshot-home-desktop.png)

## Features

| Feature | Description |
|---|---|
| **Multiple Assessment Types** | 8 built-in assessment schemas covering COE readiness, GitHub skills, developer productivity (DORA/SPACE/DevEx), SE specializations, and management capabilities |
| **Role-Based Access** | Three roles — Admin, Contributor, Reader — with granular permissions via Azure AD |
| **Dashboard & Tracking** | Track in-progress and completed assessments with summary statistics |
| **Admin Panel** | Manage assessment types, publish/unpublish, set defaults, add/edit types |
| **Responsive Design** | Full desktop, tablet, and mobile layouts with bottom navigation on small screens |
| **Dynamic UI System** | JSON-driven content definitions — customize pages without code changes |
| **Schema-Driven Assessments** | Assessment types follow versioned JSON schemas with built-in scoring rubrics |

### Screenshots

| Home | Dashboard | Assessment Types |
|---|---|---|
| ![Home](media/screenshot-home-desktop.png) | ![Dashboard](media/screenshot-dashboard.png) | ![Assessment Types](media/screenshot-assessment-types.png) |

| Admin Panel | Help |
|---|---|
| ![Admin](media/screenshot-admin.png) | ![Help](media/screenshot-help.png) |

| Mobile | Tablet |
|---|---|
| ![Mobile](media/screenshot-home-mobile.png) | ![Tablet](media/screenshot-home-tablet.png) |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18 · TypeScript · Vite 6 · MUI (Material UI) v6 |
| **Auth** | MSAL-React + MSAL-Browser (Azure AD) · Mock auth for local dev |
| **Backend** | Node.js · Express.js |
| **Database** | Azure Cosmos DB (with local JSON fallbacks) |
| **Monitoring** | Application Insights (OpenTelemetry) |
| **Infrastructure** | Terraform · Docker · GitHub Actions CI/CD |
| **Testing** | Vitest + React Testing Library (unit) · Playwright (E2E + screenshots) · Jest (backend) |

---

## Project Structure

```
COECheck/
├── app/                          # Application root
│   ├── server.js                 # Express entry point
│   ├── config/                   # Assessment schemas, auth, branding
│   │   ├── assessment-types/     # Assessment type definitions (8 types)
│   │   ├── assessment-common/    # Shared schemas, UI configs, branding
│   │   └── dev-fallback/         # Local JSON data for development
│   ├── routes/                   # Express API routes
│   ├── middleware/               # Auth, RBAC, JWT validation
│   ├── client/                   # React frontend (primary UI)
│   │   ├── src/                  # React + TypeScript source
│   │   │   ├── components/       # Layout, navigation, shared components
│   │   │   ├── pages/            # Home, Dashboard, Admin, Help, etc.
│   │   │   ├── auth/             # MSAL auth provider + hooks
│   │   │   └── api/              # Typed API client (Axios)
│   │   ├── tests/                # Vitest unit + Playwright E2E
│   │   └── dist/                 # Production build (served by Express)
│   └── public/                   # Legacy AngularJS app (fallback)
├── docs/                         # Consolidated documentation
│   ├── guides/                   # Development & implementation guides
│   ├── azure-ad/                 # Azure AD configuration
│   ├── deployment/               # CI/CD & deployment guides
│   └── infrastructure/           # Infrastructure documentation
├── iac/                          # Infrastructure as Code
│   └── TF/                       # Terraform for Azure deployment
├── scripts/                      # Build, deploy, and utility scripts
├── tests/                        # Shared test suites (unit, integration, UI)
├── .github/workflows/            # CI/CD pipelines
└── media/                        # Screenshots and branding assets
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v20 or later
- [npm](https://www.npmjs.com/) v9 or later
- [Git](https://git-scm.com/)

### Git Hooks

Enable the repository-managed commit-message checks once after cloning:

```powershell
./scripts/install-git-hooks.ps1
```

On macOS or Linux, run `./scripts/install-git-hooks.sh` instead. The installer
sets `core.hooksPath` only for the current checkout. Commits whose messages
contain likely credentials or common PII patterns are rejected locally.

### Local Development

> **Important**: All commands run from the `app/` directory.

```bash
# 1. Clone and navigate
git clone https://github.com/ivegamsft/COECheck.git
cd COECheck/app

# 2. Create environment file
cp .env.example .env
# Edit .env with your Azure AD client ID and tenant ID

# 3. Install dependencies (backend + React frontend)
npm install
cd client && npm install && cd ..

# 4. Build the React frontend
cd client && npm run build && cd ..

# 5. Start the server in development mode
NODE_ENV=development PORT=3001 node server.js
```

**PowerShell (Windows):**

```powershell
cd COECheck\app
$env:NODE_ENV="development"; $env:PORT="3001"; node server.js
```

The app will be available at **http://localhost:3001**. In development mode, mock authentication is used — no Azure AD configuration required.

### React Frontend Development

For hot-reload during frontend development:

```bash
cd app/client
npm run dev          # Vite dev server on port 5173
npm run build        # Production build → dist/
npm test             # Run Vitest unit tests
npm run test:e2e     # Run Playwright E2E tests
```

---

## Environment Modes

| Mode | `NODE_ENV` | Auth | Database | Use Case |
|---|---|---|---|---|
| **Development** | `development` | Mock (auto-login as Admin) | Local JSON fallbacks | Local development |
| **Production-Local** | `production-local` | Azure AD (MSAL) | Cosmos DB | Testing with real auth locally |
| **Production** | `production` | Azure AD (MSAL) | Cosmos DB | Deployed environment |

---

## CI/CD Pipeline & Workflows

NextRung uses **GitHub Actions** for all CI/CD automation. The workflow system is divided into distinct phases with dependencies and manual gates.

### Workflow Dependency Graph

```
┌─── 01-ci ────────────────────────────────────────────────┐
│     (Dependency & Security Check)                         │
│     Trigger: push (all branches), pull_request            │
│                                                            │
└────→ 02-test ←──────────────────────────────────────────┐ │
       (Unit Tests)                                         │ │
       Trigger: workflow_run (01-ci success), schedule    │ │
                                                            │ │
       ├──→ 04-lint ──────────────────────────────────────┘ │
       │    (ESLint & Type Check)                           │
       │    Trigger: push, pull_request                     │
       │                                                    │
       └──→ 03-build-artifact ──→ 20-build-zip             │
            (Build Artifact)       (Package for Deploy)     │
            Trigger: push          Trigger: workflow_run    │
                                                            │
                          ↓                                 │
                   21a-deploy-appservice-zip               │
                   (Deploy to App Service)                 │
                   Trigger: manual (workflow_dispatch)     │
                          ↓                                │
                   21b-start-swap-appservice               │
                   (Blue-Green Swap)                       │
                   Trigger: manual (workflow_dispatch)     │
                          ↓                                │
                   36-health-check                         │
                   (Post-Deploy Validation)                │
                   Trigger: manual (workflow_dispatch)     │
```

### Workflow Phases

#### Phase 1: CI Gating (Automatic on Push/PR)
| Workflow | Purpose | Triggers | Status Check |
|----------|---------|----------|---|
| **01-ci** | Dependency & security audit | `push`, `pull_request`, `workflow_dispatch` | ✅ npm audit, npm ci, basic build |
| **04-lint** | ESLint & TypeScript type check | `push`, `pull_request`, `workflow_dispatch` | ✅ ESLint, tsc type checking |
| **validate-workflows** | YAML syntax & action pinning | `push` (master), `pull_request`, `workflow_dispatch` | ✅ YAML validation, action pinning audit |

#### Phase 2: Testing (Automatic after CI Passes)
| Workflow | Purpose | Triggers | Status Check |
|----------|---------|----------|---|
| **02-test** | Jest unit tests (backend + React frontend) | `workflow_run` (01-ci), `schedule` (nightly), `workflow_dispatch` | ✅ Jest test suite |
| **05-e2e** | Playwright E2E tests | `schedule` (nightly), `workflow_dispatch` | ✅ Playwright E2E scenarios |

#### Phase 3: Build & Package (Automatic or Manual)
| Workflow | Purpose | Triggers | Status Check |
|----------|---------|----------|---|
| **03-build-artifact** | Build Node.js app + dependencies | `push` (master, app changes), `workflow_dispatch` | ✅ Full build, Vite React build |
| **20-build-zip** | Package artifact for deployment | `workflow_run` (01-ci success on master), `workflow_dispatch` | ✅ ZIP packaging |
| **30-build-container** | Build Docker image to ACR | `workflow_run` (03-build-artifact), `workflow_dispatch` | ✅ Docker build, ACR push |

#### Phase 4: Deployment (Manual Gates)
| Workflow | Purpose | Triggers | Status Check |
|----------|---------|----------|---|
| **21a-deploy-appservice-zip** | Deploy ZIP to App Service | `workflow_dispatch` | Manual release gate |
| **21b-start-swap-appservice** | Blue-green deployment swap | `workflow_dispatch` | Manual release gate |
| **32-release-aca-container** | Deploy container to Container Apps | `workflow_dispatch` | Manual release gate |
| **36-health-check** | Post-deployment smoke tests | `workflow_dispatch` | ✅ Health endpoint validation |

#### Phase 5: Infrastructure (Manual Gates)
| Workflow | Purpose | Triggers |
|----------|---------|----------|
| **10-infra-plan** | Terraform plan | `workflow_dispatch` |
| **11-infra-apply** | Terraform apply | `workflow_dispatch` |
| **database-cicd** | Database migrations & validation | `push` (database/*), `pull_request`, `workflow_dispatch` |

#### Phase 6: Governance (Scheduled + Manual)
| Workflow | Purpose | Triggers |
|----------|---------|----------|
| **action-pinning-audit** | Weekly action pinning compliance check | `schedule` (Mondays 10 AM), `workflow_dispatch` |
| **issue-lifecycle** | Auto-triage, auto-label, backlog transitions | `issues` events, `pull_request` events |
| **validate-bom** | Bill-of-Materials validation | `pull_request`, `workflow_dispatch` |

#### Phase 7: Metrics & Analytics (Scheduled)
| Workflow | Purpose | Triggers |
|----------|---------|----------|
| **50-metrics-sprint** | Daily sprint velocity & burndown | `schedule` (daily 9 AM UTC), `workflow_dispatch` |
| **51-metrics-workflow** | Daily workflow performance & health | `schedule` (daily), `workflow_dispatch` |
| **52-metrics-audit** | Weekly governance & compliance audit | `schedule` (weekly), `workflow_dispatch` |

#### Phase 8: Agent Dispatch (Automatic or Manual)
| Workflow | Purpose | Triggers |
|----------|---------|----------|
| **agent-code-review** | Dispatch code-review agent on PR changes | `pull_request` (opened, synchronize, reopened), `workflow_dispatch` |
| **agent-security-review** | Dispatch security-analyst agent (if labeled) | `pull_request` (labeled, opened, synchronize, reopened), `workflow_dispatch` |
| **agent-sprint-planning** | Manual sprint planning dispatch | `workflow_dispatch` |

#### Phase 9: Release & Hotfix (Manual)
| Workflow | Purpose | Triggers |
|----------|---------|----------|
| **53-hotfix-fast-lane** | Create P0 hotfix issue with fast-track labels | `workflow_dispatch` with inputs |
| **54-release-dispatch** | Release coordination & validation | `workflow_dispatch` with inputs |

### Security & Best Practices

- **Action Pinning**: All GitHub Actions pinned to full commit SHAs (no `@v` tags)
- **OIDC Federated Credentials**: Azure authentication via OIDC, no client secrets stored
- **Secret Scanning**: Workflow files scanned for hardcoded secrets, credentials, and PII
- **Branch Protection**: Master branch requires passing CI checks before merge (enforced via BaseCoat governance rules)
- **Concurrency Control**: Build workflows use concurrency groups to prevent simultaneous deployments

---

| Permission | Admin | Contributor | Reader |
|---|---|---|---|
| View assessments | ✅ | ✅ | ✅ |
| Create assessments | ✅ | ✅ | ❌ |
| Edit own assessments | ✅ | ✅ | ❌ |
| Delete assessments | ✅ | ❌ | ❌ |
| Manage assessment types | ✅ | ❌ | ❌ |
| Admin panel access | ✅ | ❌ | ❌ |
| Export data | ✅ | ❌ | ❌ |

Roles are assigned via Azure AD app roles: `Assessment.Admin`, `Assessment.Contributor`, `Assessment.Reader`.

See [docs/ROUTES_AND_ROLES.md](docs/ROUTES_AND_ROLES.md) for the complete API route and permission matrix.

---

## Deployment

### Azure Deployment with Terraform

```bash
# 1. Deploy infrastructure
cd iac/TF
terraform init && terraform plan && terraform apply

# 2. Set GitHub secrets from Terraform outputs
pwsh -File ./scripts/set-github-secrets-from-terraform.ps1 -Environment prod
```

Required GitHub secrets: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `AZURE_RESOURCE_GROUP`, `ACR_NAME`, `ACR_LOGIN_SERVER`.

### CI/CD Pipelines

| Workflow | Trigger | Description |
|---|---|---|
| `01-ci.yml` | Push / PR | Unit tests, React build, E2E tests, quality gate |
| `20-build-zip.yml` | Manual | Build deployment ZIP with React frontend |
| `build-azure-deployment.yml` | Manual | Build + deploy to Azure App Service |
| `deploy-app-service-direct.yml` | Manual | Direct ZIP deploy to App Service |

### Docker

```bash
cd app
docker build -t nextrung .
docker run -p 3001:3001 -e NODE_ENV=production nextrung
```

The Dockerfile uses a multi-stage build: React frontend is built in a `react-build` stage, then the output is copied into the production Node.js image.

---

## Azure AD App Registration

1. Navigate to **Azure AD → App registrations → New registration**
2. Name: `NextRung` (or your preferred name)
3. Redirect URI: `https://your-app-url` (add `http://localhost:3001` for local dev)
4. Under **API permissions**, add Microsoft Graph `User.Read`
5. Under **App roles**, create: `Assessment.Admin`, `Assessment.Contributor`, `Assessment.Reader`
6. Under **Expose an API**, set App ID URI to `api://<client-id>`
7. Copy the Client ID and Tenant ID to your `.env` file

---

## Assessment Types

NextRung ships with 8 assessment types:

| Assessment | Sections | Description |
|---|---|---|
| COE Readiness | 3 | Organizational, technical, and business development maturity |
| GitHub Skills | 3 | GitHub platform and development practices |
| Developer Productivity | 3 | DORA, SPACE, DevEx & DX Core 4 combined metrics for dev teams |
| Apps SE Skills | 4 | App Solutions Engineer capabilities |
| Data SE Skills | 4 | Data Solutions Engineer expertise |
| Infrastructure SE Skills | 4 | Infrastructure SE cloud architecture and security |
| SE Manager Skills | 4 | Solutions Engineering Manager leadership |
| FY26 Azure SE Skills | 6 | FY26 Azure Solutions Engineering framework |

Assessment schemas support two formats:
- **Levels-based**: Progression through levels (100→200→300→400) with suggested actions and resources
- **Options-based**: Multiple-choice categories with scored options

---

## Sprint 4 Release Summary

**Status**: Wave 3 Governance Integration + Wave 4 QA & Hardening ✅ COMPLETE

### Wave 3 — Governance Integration

**Outcome**: Triaged 10 Basecoat governance issues (#286–295) and customized for NextRung.

| Category | Count | Status |
|----------|-------|--------|
| **Closed** (out-of-scope) | 3 | ✅ #286, #287, #295 |
| **KEEP + Integrated** | 4 | ✅ #288, #289, #290, #291 |
| **Customized** | 3 | ✅ #292, #293, #294 |

**Key Customizations**:
- ✅ Cosmos DB parameterized queries + managed identity patterns → `security.instructions.md`
- ✅ Playwright E2E + Azure Load Testing patterns → `testing.instructions.md`
- ⏳ DDD/CQRS assessment modeling → deferred to Sprint 5

**Details**: See [`docs/SPRINT4_WAVE4_RESULTS.md`](docs/SPRINT4_WAVE4_RESULTS.md)

### Wave 4 — QA & Hardening

**Test Results**:
- **Unit Tests**: 945/945 passing ✅
- **Test Suites**: 51/51 passing ✅
- **Security Audit**: 0 high/critical vulnerabilities ✅ (3 moderate in transitive dependencies)
- **Performance**: All baselines established and passing ✅

**Documentation Updates**:
- Added Cosmos DB security best practices
- Added Playwright E2E test patterns
- Added Azure Load Testing integration guide
- Established performance baselines

---

## Troubleshooting

**Authentication errors** — Ensure your Azure AD app registration has the correct redirect URIs. Add `http://localhost:3001` for local development.

**Blank page after deploy** — Verify the React build (`client/dist/`) is included in the deployment package. Check that the deployment workflow includes the React build step.

**API returns 401** — Check that `AAD_CLIENT_ID` and `AAD_TENANT_ID` are set in the App Service configuration. In development mode, set `NODE_ENV=development` for mock auth.

**Port conflicts** — Check for existing processes: `netstat -ano | findstr :3001`

---

## License

See the [LICENSE](LICENSE) file for license rights and limitations.
