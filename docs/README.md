# Milepost Documentation

All project documentation is organized here by category.

## 📁 Structure

```
docs/
├── ROUTES_AND_ROLES.md              # API routes and RBAC permission matrix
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
└── infrastructure/                  # IaC templates (Bicep)
    └── bicep/
```

## Quick Links

| Topic | Document |
|---|---|
| **Routes & Permissions** | [ROUTES_AND_ROLES.md](ROUTES_AND_ROLES.md) |
| **Adding Assessment Types** | [guides/MULTI_ASSESSMENT_IMPLEMENTATION_GUIDE.md](guides/MULTI_ASSESSMENT_IMPLEMENTATION_GUIDE.md) |
| **Scoring Configuration** | [guides/CONFIGURABLE_SCORING_GUIDE.md](guides/CONFIGURABLE_SCORING_GUIDE.md) |
| **Azure AD Setup** | [azure-ad/AZURE_AD_API_FIX_INSTRUCTIONS.md](azure-ad/AZURE_AD_API_FIX_INSTRUCTIONS.md) |
| **CI/CD Workflows** | [deployment/WORKFLOW_MAP.md](deployment/WORKFLOW_MAP.md) |
| **Terraform (IaC)** | [../iac/TF/README.md](../iac/TF/README.md) |
| **GitHub Secrets** | [guides/GITHUB_SECRETS_UPDATE_GUIDE.md](guides/GITHUB_SECRETS_UPDATE_GUIDE.md) |
| **OIDC Federation** | [guides/OIDC_CONFIGURATION_GUIDE.md](guides/OIDC_CONFIGURATION_GUIDE.md) |
| **Managed Identity** | [guides/MANAGED_IDENTITY_GUIDE.md](guides/MANAGED_IDENTITY_GUIDE.md) |

## Other Documentation

| Location | Content |
|---|---|
| [app/config/assessment-common/](../app/config/assessment-common/) | Schema specifications, string externalization, standardization guides |
| [app/config/assessment-development-toolkit/](../app/config/assessment-development-toolkit/) | Assessment creation guide, rubric templates |
| [scripts/README.md](../scripts/README.md) | Utility and build scripts reference |
| [tests/README.md](../tests/README.md) | Test suite overview |
| [iac/TF/README.md](../iac/TF/README.md) | Terraform infrastructure configuration |
