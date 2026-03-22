# NextRung Workflow Map

This reference lists each workflow, its purpose, triggers, key inputs, and required secrets/variables so you can run any deployment target confidently.

## CI & Tests
- 01 - CI (Build and Test) — `01-ci.yml`
  - Triggers: push, pull_request, workflow_dispatch
  - Inputs (dispatch): test_environment, custom_url, custom_port, skip_local_server
  - Secrets used: AZURE_CLIENT_ID, AZURE_TENANT_ID, COSMOS_DB_ENDPOINT, COSMOS_DB_DATABASE, APPLICATIONINSIGHTS_CONNECTION_STRING, USER_ASSIGNED_IDENTITY_CLIENT_ID
  - Vars used: NODE_VERSION (default 20)

## Infrastructure
- 10 - Infra Plan — `10-infra-plan.yml`
  - Triggers: pull_request (iac/TF/**), workflow_dispatch
  - Inputs: tf_working_dir, terraform_version
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID
- 11 - Infra Apply — `11-infra-apply.yml`
  - Triggers: workflow_dispatch
  - Inputs: environment, tf_working_dir, terraform_version
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP
  - Optional secrets (backend): TF_STATE_STORAGE_ACCOUNT, TF_STATE_CONTAINER, TF_STATE_KEY

## App Service (Zip) Path
- 20 - Build App — `20-build-zip.yml`
  - Triggers: workflow_dispatch
  - Inputs: artifact_name (default app-zip)
  - Vars: ARTIFACT_NAME (derived)
- 21a - Deploy App Service (Zip) — `21a-deploy-appservice-zip.yml`
  - Triggers: workflow_dispatch
  - Inputs: environment, webapp_name, artifact_name (default app-zip)
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID
- 21b - Start/Swap App Service — `21b-start-swap-appservice.yml`
  - Triggers: workflow_dispatch
  - Inputs: environment, webapp_name, slot (optional)
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP

## App Service (Container) Path
- 30 - Build Container (ACR) — `30-build-container.yml`
  - Triggers: workflow_dispatch
  - Inputs: environment, image_tag (optional)
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, ACR_NAME
  - Vars: IMAGE_NAME (default nextrung)
- 31 - Release App Service Container — `31-release-appservice-container.yml`
  - Triggers: workflow_dispatch
  - Inputs: environment, webapp_name, image_name (optional, default nextrung), image_tag
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP, ACR_NAME, USER_ASSIGNED_IDENTITY_CLIENT_ID

## Azure Container Apps Path
- 32 - Release Container App — `32-release-aca-container.yml`
  - Triggers: workflow_dispatch
  - Inputs: environment, aca_app_name (optional), image_name (default nextrung), image_tag (default sha)
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP, ACR_NAME

## Static Site + CDN
- 22 - Release Static Site + CDN — `22-release-static-site.yml`
  - Triggers: workflow_dispatch
  - Inputs: environment, source_path (default app/public), purge_paths (default /*)
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, MANAGED_STORAGE_ACCOUNT_NAME, CDN_PROFILE_NAME, CDN_ENDPOINT_NAME, AZURE_RESOURCE_GROUP
  - Vars: NODE_VERSION (default 20)

## Health, Load, Chaos
- 36 - Post-Deployment Health Check — `36-health-check.yml`
  - Triggers: workflow_dispatch
  - Inputs: environment, deployment_url (optional), timeout_minutes (default 5), max_attempts (default 30)
  - Note: Pass deployment_url for App Service/CDN targets or define env defaults.
- 40 - Run Azure Load Test — `40-run-load-test.yml`
  - Triggers: workflow_dispatch
  - Inputs: environment, test_url (optional)
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP, LOAD_TEST_RESOURCE_NAME, (optional) CDN_ENDPOINT_URL
- 45 - Chaos Lite - Restart App Service — `45-chaos-lite-restart-app.yml`
  - Triggers: workflow_dispatch
  - Inputs: environment, check_url (optional)
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP, APP_SERVICE_NAME, (optional) APP_SERVICE_URL

## Direct Alternative
- Deploy App Service Direct — `deploy-app-service-direct.yml`
  - Triggers: workflow_dispatch
  - Inputs: webapp_name (optional; falls back to APP_SERVICE_NAME secret)
  - Secrets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP
  - Vars: NODE_VERSION (default 20)

## Notes
- Auto-deploy workflows have been removed to prevent unintended production changes. Use the manual workflows above with environment protections.

---

Tips
- Use GitHub Environments (dev/staging/prod) for per-env secrets like AZURE_RESOURCE_GROUP, APP_SERVICE_NAME, ACA_APP_NAME, CDN values.
- Set repo or environment variable IMAGE_NAME if you want a non-default image repository name.
- Health checks: For non-ACA targets, provide deployment_url explicitly.

---

## Runbook (copy/paste)

App Service (Zip)
```bash
# Build zip
gh workflow run 20-build-zip.yml -f artifact_name=app-zip

# Deploy zip
gh workflow run 21a-deploy-appservice-zip.yml -f environment=Production -f webapp_name=<app-service-name> -f artifact_name=app-zip

# (Optional) Start/Swap slots
gh workflow run 21b-start-swap-appservice.yml -f environment=Production -f webapp_name=<app-service-name> -f slot=staging

# Health check
gh workflow run 36-health-check.yml -f environment=Production -f deployment_url=https://<app-service-hostname>
```

App Service (Container)
```bash
# Build image (tag defaults to commit SHA if omitted)
gh workflow run 30-build-container.yml -f environment=Production -f image_tag=<tag>

# Release container to App Service
gh workflow run 31-release-appservice-container.yml -f environment=Production -f webapp_name=<app-service-name> -f image_tag=<tag>

# Health check
gh workflow run 36-health-check.yml -f environment=Production -f deployment_url=https://<app-service-hostname>
```

Azure Container Apps (ACA)
```bash
# Build image
gh workflow run 30-build-container.yml -f environment=Production -f image_tag=<tag>

# Release to ACA (uses input or environment secret ACA_APP_NAME)
gh workflow run 32-release-aca-container.yml -f environment=Production -f aca_app_name=<optional-app-name> -f image_tag=<tag>

# Health check (use the app's FQDN)
gh workflow run 36-health-check.yml -f environment=Production -f deployment_url=https://<aca-fqdn>
```

Static + CDN
```bash
# Upload to $web and purge CDN
gh workflow run 22-release-static-site.yml -f environment=Production -f source_path=app/public -f purge_paths="/*,/index.html"
```

Load Testing
```bash
# Test a URL (or set CDN_ENDPOINT_URL secret)
gh workflow run 40-run-load-test.yml -f environment=Production -f test_url=https://<target-url>
```

Chaos (Restart App Service)
```bash
# Restart and probe (uses APP_SERVICE_NAME secret; pass check_url to override)
gh workflow run 45-chaos-lite-restart-app.yml -f environment=Production -f check_url=https://<app-service-hostname>
```

Infrastructure
```bash
# Plan (also runs automatically on PRs touching iac/TF/**)
gh workflow run 10-infra-plan.yml -f tf_working_dir=iac/TF -f terraform_version=1.9.5

# Apply
gh workflow run 11-infra-apply.yml -f environment=Production -f tf_working_dir=iac/TF -f terraform_version=1.9.5
```
