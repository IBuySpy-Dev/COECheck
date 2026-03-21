# CI/CD Testing Guide

## Manual Testing Dispatch

The CI workflow now supports manual dispatch with different testing environments. This allows you to run E2E tests against various deployments.

### Test Environment Options

#### 1. Local Testing (`local`)
- **Description**: Runs tests against a locally started server
- **URL**: `http://localhost:[custom_port]`
- **Default Port**: 3004
- **Use Case**: Development and feature testing

#### 2. Production Testing (`production`)
- **Description**: Tests against the production App Service
- **URL**: Uses `APP_SERVICE_URL` secret
- **Use Case**: Production validation and smoke testing

#### 3. Container App Testing (`container_app`)
- **Description**: Tests against the Azure Container App deployment
- **URL**: Uses `ACA_APP_HOSTNAME` secret
- **Use Case**: Container deployment validation

#### 4. Custom URL Testing (`custom`)
- **Description**: Tests against any custom URL
- **URL**: User-provided custom URL
- **Use Case**: Testing staging environments, PR previews, or external deployments

### How to Run Manual Tests

#### Using GitHub Actions UI
1. Go to the **Actions** tab in GitHub
2. Select **"01 - CI (Build and Test)"** workflow
3. Click **"Run workflow"**
4. Select your options:
   - **Test Environment**: Choose from local, production, container_app, or custom
   - **Custom URL**: (Only for custom environment) Enter the full URL
   - **Custom Port**: (For local/custom) Specify the port number
   - **Skip Local Server**: Check if testing external URL

#### Using GitHub CLI
```bash
# Test against production
gh workflow run "01-ci.yml" \
  --field test_environment=production

# Test against container app
gh workflow run "01-ci.yml" \
  --field test_environment=container_app

# Test against custom URL
gh workflow run "01-ci.yml" \
  --field test_environment=custom \
  --field custom_url=https://my-staging-app.azurewebsites.net \
  --field skip_local_server=true

# Test locally with custom port
gh workflow run "01-ci.yml" \
  --field test_environment=local \
  --field custom_port=8080
```

### Environment Variables and Secrets

The workflow automatically configures the following environment variables for testing:

#### Secrets Used
- `AZURE_CLIENT_ID` - Azure AD Client ID
- `AZURE_TENANT_ID` - Azure AD Tenant ID
- `COSMOS_DB_ENDPOINT` - Cosmos DB endpoint
- `COSMOS_DB_DATABASE` - Cosmos DB database name
- `APPLICATIONINSIGHTS_CONNECTION_STRING` - Application Insights connection
- `USER_ASSIGNED_IDENTITY_CLIENT_ID` - Managed identity client ID
- `APP_SERVICE_URL` - Production App Service URL
- `ACA_APP_HOSTNAME` - Container App hostname

#### Environment Variables Set
- `NODE_ENV=test` - Test environment
- `CI=true` - CI environment flag
- `PLAYWRIGHT_BASE_URL` - Dynamic base URL based on test environment

### Test Artifacts

Test results are uploaded as artifacts with environment-specific names:
- `e2e-test-results-local`
- `e2e-test-results-production`
- `e2e-test-results-container_app`
- `e2e-test-results-custom`

### Health Check Tests

The `environment-health.spec.js` test suite includes:
- Homepage loading verification
- Navigation functionality
- Resource loading (JS/CSS)
- API endpoint accessibility
- Authentication state handling
- Responsive design testing
- Environment information logging

### Best Practices

1. **Production Testing**: Use sparingly to avoid impacting users
2. **Container App Testing**: Good for validating container deployments
3. **Custom URL Testing**: Useful for staging environments and PR previews
4. **Local Testing**: Primary method for development validation

### Troubleshooting

- **External URL Not Accessible**: Check if the target environment is running and accessible
- **Authentication Issues**: Verify Azure AD configuration in the target environment
- **Resource Loading Failures**: Check CDN and static asset configurations
- **Timeout Issues**: Increase timeout values for slower environments

### Security Considerations

- Secrets are only available in the CI environment
- Production testing should be limited to read-only operations
- Authentication tokens are not persisted in test artifacts
