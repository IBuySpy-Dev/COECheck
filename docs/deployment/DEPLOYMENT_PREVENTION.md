# Manual Deployment Control System

This document outlines the improved CI/CD pipeline that separates CI validation from deployments, ensuring controlled and intentional deployments.

## 🚨 Problem We Solved

**Previous Issue**: Automatic deployments were triggered after every CI success, leading to uncontrolled and frequent deployments to production.

**Root Cause**: Lack of separation between CI validation and deployment triggers.

## ✅ Solution Implemented

### 1. Enhanced CI Pipeline (`01-ci.yml`)

**Quality Gates Added**:
- ✅ Unit tests (existing)
- ✅ E2E tests (existing)
- ✅ Quality gate job that requires all tests to pass

**Triggers**:
- ✅ All pushes (for validation)
- ✅ All pull requests (for validation)
- ✅ Manual dispatch (for testing different environments)

**Benefits**:
- Catches authentication issues before deployment
- Validates UI functionality end-to-end
- Prevents broken code from being merged
- **Does NOT trigger deployments**

### 2. Manual Build Workflows

**Container Build** (`30-build-container.yml`):
- ✅ Manual dispatch only
- ✅ Environment-specific builds
- ✅ Tagged image creation

**App Build** (`20-build-zip.yml`):
- ✅ Manual dispatch only
- ✅ Creates deployment artifacts on demand

### 3. Manual Deployment Workflows

**Infrastructure** (`11-infra-apply.yml`):
- ✅ Manual dispatch only
- ✅ Environment protection gates

**App Service (Zip)** (`21a-deploy-appservice-zip.yml`):
- ✅ Manual dispatch only
- ✅ Controlled App Service deployments

**App Service Start/Swap** (`21b-start-swap-appservice.yml`):
- ✅ Manual dispatch only
- ✅ Optional start and slot swap

**Container App** (`32-release-aca-container.yml`):
- ✅ Manual dispatch only
- ✅ Controlled container deployments

**Static Site** (`22-release-static-site.yml`):
- ✅ Manual dispatch only
- ✅ CDN and static content updates

### 4. Auto-Deployment Removed

Automatic post-CI deployments have been removed from this repo to enforce manual, environment-protected releases. If you need an auto-deploy pattern in the future, create a new workflow with explicit environment protections and approvals.

## 🛡️ Controlled Deployment Process

### 1. Development Workflow
```mermaid
graph TD
    A[Push to Branch] --> B[CI: Unit Tests]
    B --> C[CI: E2E Tests] 
    C --> D{All Tests Pass?}
    D -->|No| E[❌ Block Merge]
    D -->|Yes| F[✅ Quality Gate]
    F --> G[Ready for Manual Deployment]
```

### 2. Manual Deployment Workflow
```mermaid
graph TD
    A[Code Ready] --> B[Manual: Build Container]
    B --> C[Manual: Deploy to Environment]
    C --> D[Manual: Run Health Check]
    D --> E[✅ Deployment Complete]
```

## 📋 How to Use

### For Regular Development

1. **Create feature branch**: `git checkout -b feat/your-feature`
2. **Make changes and commit**: Standard development workflow
3. **Push to GitHub**: `git push origin feat/your-feature`
4. **Automatic CI**:
   - ✅ CI runs automatically
   - ✅ Validates code quality
   - ✅ **No automatic deployment**
5. **Manual deployment** (when ready):
   - Choose appropriate build workflow
   - Choose target environment
   - Monitor deployment progress

### For Production Releases

1. **Create PR to main**: `gh pr create --base main`
2. **Review process**:
   - ✅ Required reviews
   - ✅ All CI checks must pass
   - ✅ Branch must be up-to-date
3. **Merge to main**:
   - ✅ **No automatic deployment**
   - ✅ Ready for manual production deployment
4. **Manual production deployment**:
   - Build container for production
   - Deploy to production environment
   - Run health checks

### Manual Deployment Commands

**Step 1: Build Container**
```bash
gh workflow run 30-build-container.yml -f environment=Production
```

**Step 2: Deploy to Container App**
```bash
gh workflow run 32-release-aca-container.yml -f environment=Production
```

**Step 3: Run Health Check**
```bash
gh workflow run 36-health-check.yml -f environment=Production
```

**Alternative: App Service Zip Deployment**
```bash
# Build app zip
gh workflow run 20-build-zip.yml

# Deploy to App Service
gh workflow run 21a-deploy-appservice-zip.yml -f environment=Production -f webapp_name=<your-app-service-name>

# (Optional) Start/Swap slots
gh workflow run 21b-start-swap-appservice.yml -f environment=Production -f webapp_name=<your-app-service-name> -f slot=staging
```

**Alternative: App Service Container Deployment**
```bash
# Build image
gh workflow run 30-build-container.yml -f environment=Production -f image_tag=<tag>

# Configure Web App to new image
gh workflow run 31-release-appservice-container.yml -f environment=Production -f webapp_name=<your-app-service-name> -f image_tag=<tag>

# (Optional) Health check
gh workflow run 36-health-check.yml -f environment=Production -f deployment_url=https://<your-app-service-hostname>
```

## 🔧 Configuration

### Environment Variables / Secrets Required

Each GitHub environment (dev, staging, prod) should provide:
- Azure auth: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`
- Resource scoping: `AZURE_RESOURCE_GROUP`
- Container registry: `ACR_NAME`
- App Service (optional): `APP_SERVICE_NAME`, `APP_SERVICE_URL`
- Container Apps (optional): `ACA_APP_NAME`
- Static + CDN (optional): `MANAGED_STORAGE_ACCOUNT_NAME`, `CDN_PROFILE_NAME`, `CDN_ENDPOINT_NAME`
- Load testing (optional): `LOAD_TEST_RESOURCE_NAME`, `CDN_ENDPOINT_URL`

### Workflow Permissions

```yaml
permissions:
  contents: read
  id-token: write
  deployments: write
```

## 📊 Monitoring & Alerts

### GitHub Actions Dashboard
- Monitor all deployments in real-time
- View health check results
- Get deployment summaries

### Deployment URLs
- Example (ACA): https://<your-container-app>.<your-aca-environment>.<region>.azurecontainerapps.io

Tip: For health checks (36-health-check.yml), provide `-f deployment_url=...` for App Service or CDN targets, or define environment-level defaults.

### Health Check Endpoints
- `GET /` - Main application
- `GET /api/environment` - Environment configuration
- `GET /api/assessment-types/available` - Assessment types

## 🚀 Benefits

1. **Controlled Deployments**: No unexpected production changes
2. **CI Separation**: CI validates code without triggering deployments
3. **Manual Gate**: Human approval required for all deployments
4. **Quality Assurance**: Comprehensive testing before deployment consideration
5. **Audit Trail**: Clear record of who deployed what when
6. **Environment Protection**: GitHub environment protection rules enforced
7. **Rollback Ready**: Failed deployments can be quickly reverted

## 🔮 Future Enhancements

- **Deployment Approval Gates**: Require manual approval for production
- **Blue-Green Deployments**: Zero-downtime production updates
- **Automatic Rollback**: Auto-revert failed deployments
- **Performance Monitoring**: Automated performance regression detection
- **Security Scanning**: Container vulnerability scanning

---

This system ensures **controlled, intentional deployments** because:

1. ✅ **CI Validation**: All changes are tested before merge
2. ✅ **Manual Control**: Deployments require explicit human action
3. ✅ **Environment Protection**: GitHub environment rules enforced
4. ✅ **Quality Gates**: Broken code cannot be merged
5. ✅ **Audit Trail**: Complete deployment history

**Deployments are now controlled, not automatic!** 🎯
