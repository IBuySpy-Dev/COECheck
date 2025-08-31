# Branch Protection Configuration
# Apply these rules in GitHub repository settings under Settings > Branches

## Main/Master Branch Protection
- **Branch**: `main` or `master`
- **Protect matching branches**: ✅
- **Require a pull request before merging**: ✅
  - Required approving reviews: 1
  - Dismiss stale reviews: ✅
  - Require review from code owners: ✅
- **Require status checks to pass before merging**: ✅
  - Required checks:
    - `01 - CI (Build and Test) / unit-tests`
    - `01 - CI (Build and Test) / e2e-tests`
    - `01 - CI (Build and Test) / quality-gate`
- **Require branches to be up to date before merging**: ✅
- **Require conversation resolution before merging**: ✅
- **Include administrators**: ✅

## Develop Branch Protection (if used)
- **Branch**: `develop`
- **Protect matching branches**: ✅
- **Require status checks to pass before merging**: ✅
  - Required checks:
    - `01 - CI (Build and Test) / unit-tests`
    - `01 - CI (Build and Test) / e2e-tests`
    - `01 - CI (Build and Test) / quality-gate`

## Feature Branch Pattern
- **Branch**: `feat/*`
- **Require status checks to pass before merging**: ✅
  - Required checks:
    - `01 - CI (Build and Test) / unit-tests`
    - `01 - CI (Build and Test) / e2e-tests`

---

## Auto-Deployment Flow

### Current Implementation
1. **Push to protected branch** → Triggers CI workflow
2. **CI Success** → Triggers auto-deployment workflow
3. **Auto-deployment** → Builds container and deploys to appropriate environment

### Branch → Environment Mapping
- `main`/`master` → Production environment
- `develop` → Staging environment  
- `feat/*` → Development environment

### Quality Gates
- Unit tests must pass
- E2E tests must pass
- Container build must succeed
- Previous deployment must complete successfully

This ensures that only validated, tested code reaches production automatically.
