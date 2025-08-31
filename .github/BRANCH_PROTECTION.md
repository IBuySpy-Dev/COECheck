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

## Manual Deployment Flow

### Current Implementation (UPDATED)
1. **Push to protected branch** → Triggers CI workflow (validation only)
2. **CI Success** → ✅ Code quality validated, ready for manual deployment
3. **Manual deployment** → Developer manually triggers build and deployment workflows

### Branch Protection Only
- No automatic deployments after CI
- CI validates code quality for merge approval
- Deployments require explicit manual action

### Quality Gates for Merging
- Unit tests must pass
- E2E tests must pass
- Pull request reviews required
- Branch must be up-to-date

### Manual Deployment Process
1. **Validate**: CI ensures code quality
2. **Merge**: Manual merge after review and CI success
3. **Build**: Manual trigger of build workflows
4. **Deploy**: Manual trigger of deployment workflows
5. **Verify**: Manual health check validation

This ensures that merges are validated but deployments are controlled and intentional.
