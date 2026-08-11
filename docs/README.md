# NextRung Documentation

All project documentation is organized here by category.

## Structure

```
docs/
├── architecture/                    # Canonical system architecture (#597)
│   ├── OVERVIEW.md                  # System context, auth, RBAC, deploy topology
│   └── PLATFORM_EDGE_LAYERS.md      # Platform vs edge (AFD) design debate
├── adr/                             # Architecture decision records
├── GOALS.md                         # Platform mission, vision, strategic goals
├── JOURNEY.md                       # Repository history and evolution narrative
├── ROADMAP.md                       # Phased roadmap with dependency mapping
├── CHANGELOG.md                     # NextRung product changelog (nextrung-v* tags)
├── ROUTES_AND_ROLES.md              # API routes and RBAC permission matrix
├── API_REFERENCE.md                 # API endpoint reference
├── guardrails/                      # Security and operational guardrails
│   ├── secrets-in-workflows.md
│   ├── oidc-federation.md
│   └── pre-commit-secrets.md
├── guides/                          # Development and implementation guides
│   ├── AZURE_SE_SKILLS_IMPLEMENTATION.md
│   ├── CONFIGURABLE_SCORING_GUIDE.md
│   ├── MANAGED_IDENTITY_GUIDE.md
│   ├── MULTI_ASSESSMENT_IMPLEMENTATION_GUIDE.md
│   ├── OIDC_CONFIGURATION_GUIDE.md
│   ├── GITHUB_SECRETS_UPDATE_GUIDE.md
│   └── SECURITY_MIGRATION_GUIDE.md
├── azure-ad/                        # Azure AD configuration and troubleshooting
│   └── AZURE_AD_API_FIX_INSTRUCTIONS.md
├── deployment/                      # CI/CD, branch protection, and deployment guides
│   ├── CI_TESTING_GUIDE.md
│   ├── BRANCH_PROTECTION.md
│   ├── DEPLOYMENT_PREVENTION.md
│   ├── DISABLED_WORKFLOWS.md
│   └── WORKFLOW_MAP.md
├── operations/                      # Incidents, RCAs, disposition notes
│   ├── SENSITIVE_ARTIFACT_DISPOSITION.md
│   ├── ROOT_DOC_DISPOSITION.md
│   ├── GENERATED_ARTIFACTS.md
│   ├── REPO_CLEANUP.md
│   └── ACA_SCALE_AND_LATENCY.md     # FD→ACA warm path / min replicas (#607)
├── reference/                       # Stable audit baselines and profile audits
├── security/                        # CVE / security remediation plans
├── planning/                        # Wave and dependency planning
└── archive/                         # Retired point-in-time reports
```

## Quick Links

| Topic | Document |
|---|---|
| **Architecture overview** | [architecture/OVERVIEW.md](architecture/OVERVIEW.md) |
| **Platform Goals** | [GOALS.md](GOALS.md) |
| **Repository Journey** | [JOURNEY.md](JOURNEY.md) |
| **Platform Roadmap** | [ROADMAP.md](ROADMAP.md) |
| **Routes & Permissions** | [ROUTES_AND_ROLES.md](ROUTES_AND_ROLES.md) |
| **Security Guardrails** | [guardrails/](guardrails/) |
| **Adding Assessment Types** | [guides/MULTI_ASSESSMENT_IMPLEMENTATION_GUIDE.md](guides/MULTI_ASSESSMENT_IMPLEMENTATION_GUIDE.md) |
| **Scoring Configuration** | [guides/CONFIGURABLE_SCORING_GUIDE.md](guides/CONFIGURABLE_SCORING_GUIDE.md) |
| **Azure AD Setup** | [azure-ad/AZURE_AD_API_FIX_INSTRUCTIONS.md](azure-ad/AZURE_AD_API_FIX_INSTRUCTIONS.md) |
| **CI/CD Workflows** | [deployment/WORKFLOW_MAP.md](deployment/WORKFLOW_MAP.md) |
| **CI/CD audit baseline** | [reference/CICD_AUDIT_BASELINE.md](reference/CICD_AUDIT_BASELINE.md) |
| **Root doc disposition** | [operations/ROOT_DOC_DISPOSITION.md](operations/ROOT_DOC_DISPOSITION.md) |
| **Sensitive artifact disposition** | [operations/SENSITIVE_ARTIFACT_DISPOSITION.md](operations/SENSITIVE_ARTIFACT_DISPOSITION.md) |
| **Generated artifact locations** | [operations/GENERATED_ARTIFACTS.md](operations/GENERATED_ARTIFACTS.md) |
| **Repo cleanup tool** | [operations/REPO_CLEANUP.md](operations/REPO_CLEANUP.md) |
| **ACA scale / edge latency** | [operations/ACA_SCALE_AND_LATENCY.md](operations/ACA_SCALE_AND_LATENCY.md) |
| **Performance baselines** | [PERFORMANCE_BASELINES.md](PERFORMANCE_BASELINES.md) |
| **Terraform (IaC)** | [../iac/TF/README.md](../iac/TF/README.md) |
| **GitHub Secrets** | [guides/GITHUB_SECRETS_UPDATE_GUIDE.md](guides/GITHUB_SECRETS_UPDATE_GUIDE.md) |
| **OIDC Federation** | [guardrails/oidc-federation.md](guardrails/oidc-federation.md) |
| **Managed Identity** | [guides/MANAGED_IDENTITY_GUIDE.md](guides/MANAGED_IDENTITY_GUIDE.md) |

## Other Documentation

| Location | Content |
|---|---|
| [app/config/assessment-common/](../app/config/assessment-common/) | Schema specifications, string externalization, standardization guides |
| [app/config/assessment-development-toolkit/](../app/config/assessment-development-toolkit/) | Assessment creation guide, rubric templates |
| [scripts/README.md](../scripts/README.md) | Utility and build scripts reference |
| [tests/README.md](../tests/README.md) | Test suite overview |
| [iac/TF/README.md](../iac/TF/README.md) | Terraform infrastructure configuration |

