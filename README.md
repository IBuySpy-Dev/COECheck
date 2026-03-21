# COECheck 

## A tool for evaluating the maturity of an Azure practice

The COECheck tool was created to aid in the regular evaluation of Azure practices at solutions integrators around the world. It is a web application that when deployed to Azure will allow an evaluator to complete regular snapshots of a given practice's maturity level.

![COECheck Screenshot](https://github.com/ivegamsft/COECheck/raw/master/media/coecheck-screenshot-02.png)

# Project Structure

COECheck has recently been restructured for better maintainability:

- **`app/`**: Contains all Node.js backend application code
  - `server.js`: Main application entry point
  - `config/`: Application configuration files
  - `routes/`: Express route handlers
  - `utility/`: Helper functions and utilities
  - **`client/`**: React frontend application (primary UI)
    - `src/`: React + TypeScript source code (MUI, MSAL-React)
    - `dist/`: Production build output (served by Express)
    - `tests/`: Vitest unit tests and Playwright E2E tests
  - `public/`: Legacy AngularJS application (fallback during migration)
    - `app/`: AngularJS components and modules
    - `lib/`: Compiled legacy frontend assets
    - `stylesheets/`: SCSS source files
- **`iac/`**: Infrastructure as Code
  - `TF/`: Terraform configuration files for Azure deployment
  - `_ARMTemplate/`: Legacy ARM templates (deprecated)

# Deployment Options

COECheck can be deployed in two ways:

1. **Modern Deployment (Recommended)**: Using Terraform to deploy both the backend API (App Service) and frontend (Static Website + CDN)
2. **Legacy Deployment**: Using the ARM Template (deprecated)

## Modern Deployment with Terraform

### Prerequisites

- [Terraform](https://www.terraform.io/downloads.html) v1.0.0 or later
- [Azure CLI](https://docs.microsoft.com/en-us/cli/azure/install-azure-cli) v2.30.0 or later
- [Node.js](https://nodejs.org/) v18 or later
- An Azure subscription

### Step 1: Create an application in Azure AD

1. Sign in to the Azure management portal.
2. Navigate to Azure Active Directory > App registrations.
3. Click "New registration".
4. Enter a friendly name for the application, for example "COECheck".
5. Select "Web" as the platform type.
6. For the redirect URI, enter the base URL for the app, which is by default `https://localhost:1337`.
7. For the App ID URI, enter `https://<your_tenant_name>/COECheck`, replacing `<your_tenant_name>` with the name of your Azure AD tenant.
8. Save the configuration and note the Client ID (Application ID) for the next step.

### Step 2: Configure Environment Variables

1. Create a `.env` file in the root directory based on the provided `.env.example`:

```bash
# Copy the example file
cp .env.example .env

# Edit the file with your values
```

2. Create a `.env` file in the app directory based on the provided `.env.example` in that directory:

```bash
# Copy the example file
cp app/.env.example app/.env

# Edit the file with your values
```

### Step 3: Deploy Infrastructure with Terraform

1. Navigate to the Terraform directory:

```bash
cd iac/TF
```

2. Initialize Terraform:

```bash
terraform init
```

3. Review the deployment plan:

```bash
terraform plan
```

4. Apply the configuration to create the Azure resources:

```bash
terraform apply
```

5. After deployment completes, Terraform will output the URLs and keys needed for your application. Save these values to update your environment files:

```bash
terraform output
```

### Step 4: Configure and Deploy the Application

1. Install dependencies for the backend:

```bash
cd app
npm install
```

2. Install dependencies for the frontend:

```bash
cd ../public
npm install
```

3. Build the frontend assets:

```bash
cd ..
npm run build
```

4. Deploy the backend to App Service using Azure CLI:

```bash
cd app
zip -r ../app.zip .
az webapp deployment source config-zip --resource-group <your-resource-group> --name <your-app-service-name> --src ../app.zip
```

5. Deploy the frontend to the static website storage:

```bash
cd ../public/lib
az storage blob upload-batch --account-name <your-storage-account> --auth-mode login --destination '$web' --source .
```

6. Purge the CDN endpoint to update the content:

```bash
az cdn endpoint purge --resource-group <your-resource-group> --name <your-cdn-endpoint-name> --profile-name <your-cdn-profile-name> --content-paths '/*'
```

7. Update the reply URL in your Azure AD application registration to include the App Service URL (e.g. `https://app-REDACTED.azurewebsites.net`).

## Legacy Deployment with ARM Template (Deprecated)

This method is deprecated but still supported for backwards compatibility.

The ARM Template uses two parameters for deployment:

`appName` is a name that will be used across all of the resources. Suggested: "coecheck" or "contosocoecheck". Since this name needs to be globally unique, the parameter is consumed by a variable in the ARM Template that adds some random characters to the end.

`aadClientId` is the Client ID from the previous Step 1 section. This will store the ID in an environmental variable, used by the application to establish authentication with your AzureAD Application.

Once deployed, add the web app's URL (for example `https://coecheckz3c.azurewebsites.net/`) to "Reply URL" list in your Azure AD Application configuration window.

> Note: The App Service Plan is configured to use a Basic app. Feel free to scale that down to Shared or Free after deployment. If you attempt to deploy as a Shared or Free, you may run into an [issue](https://github.com/Azure/azure-sdk-for-node/issues/1740)

# Development Environment Setup

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- [npm](https://www.npmjs.com/) v8 or later
- [Git](https://git-scm.com/)

## Local Development Steps

1. Clone the repository:

```bash
git clone https://github.com/yourusername/COECheck.git
cd COECheck
```

2. Create local environment files based on the examples:

```bash
cp .env.example .env
cp app/.env.example app/.env
```

3. Update the environment files with your development values.

4. Install dependencies:

```bash
npm install
cd app
npm install
cd ../public
npm install
cd ..
```

5. Run the application in development mode:

```bash
npm run dev
```

This will start the backend server in the app directory and watch for changes.

## GitHub Secrets from Terraform Outputs

Use the provided script to populate repository or environment secrets used by the GitHub Actions workflows.

Prereqs: Terraform applied in `iac/TF`, Azure CLI logged in (az login), GitHub CLI authenticated (gh auth login).

Windows note: If `gh` is not on PATH, it’s typically installed at one of:
- `C:\\Program Files\\GitHub CLI\\gh.exe`
- `%LOCALAPPDATA%\\Programs\\GitHub CLI\\gh.exe`

The secrets script now resolves and uses the full path to `gh.exe` automatically. If you invoke `gh` yourself, prefer the full path to avoid PATH issues.

- Dry run (preview values): from `app/` run
   - npm run secrets:update
- Apply to repo (no environment):
   - pwsh -NoProfile -ExecutionPolicy Bypass -File ./iac/TF/scripts/set-github-secrets-from-terraform.ps1
- Scope to an environment (e.g., prod):
   - pwsh -NoProfile -ExecutionPolicy Bypass -File ./iac/TF/scripts/set-github-secrets-from-terraform.ps1 -Environment prod

Optional: Full-path `gh` examples (PowerShell):

```powershell
# Authenticate with GitHub CLI using full path
& "C:\\Program Files\\GitHub CLI\\gh.exe" auth login

# View a workflow run log with full path
& "$env:LOCALAPPDATA\\Programs\\GitHub CLI\\gh.exe" run view --repo ivegamsft/COECheck --log
```

Sets: AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP, ACR_NAME, ACR_LOGIN_SERVER.

## Troubleshooting

1. **Authentication Issues**

   If you see an error like "The reply address does not match the reply addresses configured for the application", ensure that the Reply URL value in your Azure AD application includes the URL for your Azure Web App and any local development URLs.

   In the Azure portal, open up Azure AD > App registrations > Your Custom Application and ensure that the Reply URL value under the Authentication section includes the URL for your Azure Web App (ex. "https://app-REDACTED.azurewebsites.net"). You must register any URL that is used with Azure AD authentication.

   > Tip: If you are developing locally, add `http://localhost:1337` to enable authentication

2. **Deployment Failures**

   Re-deploy the Terraform configuration a second time to see if that clears up the issue. Sometimes a re-deployment will correct any initial errors.

3. **Environment Variable Issues**

   Ensure that all required environment variables are set correctly in both `.env` files. The application requires several Azure resource connections to function properly.

4. **CORS Issues**

   If the frontend can't connect to the backend, check that the CORS settings in the App Service are configured correctly to allow your frontend domain.

# Architecture

COECheck consists of:

1. **Frontend**: AngularJS single-page application hosted on Azure Storage static website and delivered through Azure CDN
2. **Backend API**: Node.js Express application hosted on Azure App Service
3. **Database**: Azure Cosmos DB for storing assessment data
4. **Search**: Azure Search for search functionality
5. **Monitoring**: Application Insights for telemetry and monitoring

# License

See the [LICENSE](LICENSE) file for license rights and limitations.
