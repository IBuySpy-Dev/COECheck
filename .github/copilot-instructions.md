# Copilot Instructions for COECheck

> **Repository**: COECheck - Azure practice maturity assessment tool  
> **Stack**: Angular.js 1.8.3 frontend + Node.js/Express backend  
> **Database**: Azure Cosmos DB with local JSON fallbacks  
> **Authentication**: Azure AD (production) / Mock auth (development)

## 📋 Architecture Overview

COECheck is a **dual-environment Angular.js/Node.js assessment tool** with a **Dynamic UI pattern** that enables runtime content management. The app runs in development mode (mock auth, simplified routes) or production mode (Azure AD auth, full middleware).

### Core Components

- **Frontend**: Angular 1.8.3 SPA with Bootstrap UI components and custom modal service
- **Backend**: Express.js API with environment-aware routing (`dev-routes.js` vs authenticated routes)
- **Data Layer**: Azure Cosmos DB with connection manager + local JSON fallbacks
- **Dynamic UI System**: JSON-driven content definitions with API endpoints and fallback mechanisms

## 🚨 CRITICAL: Working Directory

**ALL development commands must be run from the `app/` directory, not the repository root.**

**🔥 ABSOLUTE RULE: NEVER launch node server.js from the workspace root!**

```bash
cd /path/to/COECheck/app/  # ← Always work from here
# CORRECT ✅
node server.js

# WRONG ❌ - Will fail with "Cannot find module" error
cd /path/to/COECheck/
node server.js  # This will fail - server.js is in app/ directory
```

**PowerShell Commands:**
```powershell
# ALWAYS use this pattern for server startup:
Set-Location F:\Git\COECheck\app  # Change to app directory FIRST
$env:NODE_ENV="production-local"; $env:PORT="3001"; node server.js

# OR use full path specification:
Push-Location F:\Git\COECheck\app
$env:NODE_ENV="production-local"; $env:PORT="3001"; node server.js
Pop-Location
```

## 🔐 CRITICAL SECURITY RULES

### SECRET PROTECTION (MANDATORY)

**🚨 NEVER COMMIT SECRETS TO THE REPOSITORY**

#### Pre-Commit Checklist:

- [ ] `.gitignore` is updated with secret patterns
- [ ] No `.env` files are staged
- [ ] No connection strings in code
- [ ] No API keys, passwords, or tokens visible
- [ ] Run `git diff --cached` to review staged changes
- [ ] Search for secrets: `grep -r "password\|secret\|key\|token" . --exclude-dir=node_modules`

#### Required .gitignore Patterns:

```gitignore
# Environment files
.env
.env.*
!.env.example

# Secrets and keys
*.key
*.pem
secrets/
config/secrets/
**/appsettings.json
**/local.settings.json

# Temporary workspace artifacts - organized in .temp/
.temp/
**/.temp/

# Azure and deployment
.azure/
publish/
```

### Workspace Organization

**All temporary files, deployment packages, logs, and test artifacts should be organized in the `.temp/` directory:**

- **`.temp/deployments/`** - Deployment packages (ZIP, TAR.GZ files)
- **`.temp/logs/`** - Azure App Service logs and diagnostic files
- **`.temp/artifacts/`** - Test results, screenshots, and temporary files

**Never scatter temporary files in the repository root.** Always use the organized `.temp/` structure.

### Development Port Management

**Always kill conflicting processes before starting development:**

```bash
# Check for processes on common ports
netstat -ano | findstr :3000
netstat -ano | findstr :3004
netstat -ano | findstr :5000
netstat -ano | findstr :8080

# Kill processes if found
taskkill /F /PID <process_id>

# Alternative: Kill by port (PowerShell)
Get-Process -Id (Get-NetTCPConnection -LocalPort 3004).OwningProcess | Stop-Process -Force
```

## ⚡ Quick Start

### Development Setup

**🔥 CRITICAL: Always launch from app/ directory**

```bash
cd app/                    # ALWAYS work from app/ directory
npm ci                     # Install dependencies (preferred over npm install)
node server.js            # Start development server (NOT npm start)
```

**PowerShell Example:**
```powershell
Set-Location F:\Git\COECheck\app  # CRITICAL: Change to app directory first
$env:NODE_ENV="production-local"; $env:PORT="3001"; node server.js
```

### Verify Setup

```bash
# In separate terminal
curl http://localhost:3001/health  # Should return server status
npm test                           # Run unit tests (187 tests should pass)
```

## 🔄 Dynamic UI Pattern (Critical)

**Every page controller** implements this standardized pattern:

```javascript
function fetchUiDefinition() {
  $http
    .get("/api/ui/page-key")
    .then(function (response) {
      $scope.ui = response.data;
      $scope.loading = false;
    })
    .catch(function (error) {
      // REQUIRED: Comprehensive fallback data
      $scope.ui = { title: "Default Title" /* full structure */ };
      $scope.loading = false;
    });
}
```

**Templates use**: `{{ ui.title || 'Default' }}` for graceful degradation. UI definitions live under `config/assessment-types/<type>/ui/[page]-ui.json` (shared components in `config/assessment-common/ui/`) and are served via `/api/ui/:pageKey`.

## 🛠️ Development Workflow

### Environment Setup

```bash
cd app/                    # ALWAYS work from app/ directory
npm ci                     # Install dependencies
node server.js            # Start server (NOT npm start - doesn't work)
```

### Making Changes - Security-First Approach

> **⚠️ CRITICAL**: Follow this exact sequence to prevent secrets from being committed

1. **Create a feature branch:**

   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **⚠️ CRITICAL: Before making ANY commits:**

   ```bash
   # Kill conflicting processes first
   # Node.js (port 3000, 3004)
   netstat -ano | findstr :3000 | findstr LISTENING
   netstat -ano | findstr :3004 | findstr LISTENING
   # Kill any processes found: taskkill /F /PID <process_id>

   # Update .gitignore to prevent secret commits
   # Ensure these patterns are in .gitignore:
   # .env, .env.*, *.key, *.pem, secrets/, config/secrets/
   ```

3. **🔒 SECRET PROTECTION - DO NOT COMMIT SECRETS:**

   ```bash
   # ALWAYS check for secrets before committing
   git diff --cached  # Review staged changes
   grep -r "password\|secret\|key\|token" . --exclude-dir=node_modules

   # Verify .gitignore is updated
   git status  # Ensure no secret files are staged
   ```

4. **Make your changes and commit:**
   ```bash
   git add .
   # Double-check no secrets are staged
   git status
   git commit -m "feat: add new assessment feature"
   ```

### 🎨 CSS/SCSS Development Workflow

> **🚨 CRITICAL**: Never edit compiled CSS files directly. Always edit SCSS source files.

#### CSS Build Process

COECheck uses **Gulp + SCSS** for CSS compilation:

**Source Files** (edit these):

- `app/public/stylesheets/main.scss` - Main SCSS entry point
- `app/public/stylesheets/*.scss` - Component-specific styles
  - `bootstrap-overrides.scss` - Bootstrap customizations
  - `globals.scss` - Global variables and styles
  - `assessment.scss` - Assessment-specific styles
  - `home.scss` - Home page styles
  - `table.scss`, `options.scss`, etc.

**Compiled Output** (DO NOT EDIT):

- `app/public/lib/css/main.css` - **Auto-generated, gitignored**

#### Making CSS Changes

1. **Edit SCSS source files** in `app/public/stylesheets/`
2. **Build CSS**: `npm run build` (compiles SCSS → CSS)
3. **Test locally**: Start server and verify changes
4. **Commit source files only** (compiled CSS is gitignored)

```bash
# Example workflow
cd app/
# Edit app/public/stylesheets/home.scss
npm run build              # Compiles SCSS to CSS
node server.js             # Test changes
git add public/stylesheets/  # Only commit source files
git commit -m "style: improve home page layout"
```

#### Build Commands

- `npm run build` - Full build (JS + CSS + assets)
- `gulp sass` - CSS compilation only
- `gulp watch` - Watch mode for development

#### CSS Architecture

- **Bootstrap 5** base framework with custom overrides
- **Component-based** SCSS organization
- **CSS custom properties** for theming
- **Responsive design** with mobile-first approach

**⚠️ Remember**: The build process runs in CI/CD, so SCSS changes automatically compile in production.

### 🧪 Testing Strategy

- **Unit Tests**: Jest for controllers/factories (`npm test` - 187 tests should pass)
- **E2E Tests**: Playwright for UI interactions (`npm run test:e2e` - requires running server)
- **Dynamic UI Tests**: `tests/e2e/dynamic-ui.spec.js` validates API integration
- **Controller Tests**: Must mock `global.fetch` for UI API calls

### 🔧 Key Development Patterns

1. **Environment Detection**: Server auto-detects via `NODE_ENV` - development uses mock auth and simplified routes
2. **Factory Pattern**: Data services (`GroupFactory`, `AssessmentFactory`) return promises
3. **Modal System**: Use `BootstrapModal.open()` service, NOT native Bootstrap modals
4. **Loading States**: Always implement `$scope.loading` and error handling
5. **Route Parameters**: Controllers use `$routeParams` for URL parameters
6. **CSS Development**: Always edit SCSS files in `public/stylesheets/`, never edit compiled CSS in `public/lib/css/`

## 📁 File Organization Conventions

```
app/
├── public/app/[module]/[page].controller.js    # Controllers
├── public/app/[module]/[page].html             # Templates
├── config/assessment-types/<type>/ui/[page]-ui.json  # UI definitions per assessment type
├── routes/[module].js                          # API routes
├── tests/controllers/[page].test.js            # Unit tests
└── tests/e2e/[feature].spec.js                # E2E tests
```

## 🔌 Critical Integration Points

### Authentication Flow

- **Development**: Mock service returns hardcoded user data
- **Production**: Azure AD via MSAL with JWT validation middleware
- **Check**: `userInfo.profile.upn` for user identity

### Database Access

- **Primary**: Cosmos DB via `CosmosConnectionManager`
- **Fallback**: Local JSON files under assessment-type hierarchy (`config/assessment-types/<type>/ui/` and shared `assessment-common/ui/`) plus dev fallbacks
- **Pattern**: Always implement dual-source data retrieval (legacy `config/documents/` directory removed)

### Angular Dependency Injection

Standard controller signature:

```javascript
Controller.$inject = ["$scope", "$http", "$log", "$routeParams", "FactoryName"];
```

## ⚠️ Common Gotchas

1. **🔥 CRITICAL - Working Directory**: Commands must run from `app/` not root - **ALWAYS verify directory before launching server**
2. **NPM Start**: Broken - use `node server.js` directly
3. **Module Loading**: Controllers auto-register via `public/index.html` script tags
4. **Mock Data**: Development mode uses `dev-routes.js` with hardcoded responses
5. **UI Fallbacks**: Essential for offline/API failure scenarios - never skip fallback data
6. **🎨 CSS Editing**: Never edit `public/lib/css/main.css` - it's auto-generated. Edit SCSS files in `public/stylesheets/` instead
7. **🚨 SECRETS ACCIDENTALLY COMMITTED:**
   ```bash
   # If you accidentally commit secrets, DO NOT PUSH
   git reset --soft HEAD~1  # Undo last commit, keep changes
   # Remove secrets, update .gitignore, then re-commit
   ```
8. **🔥 DIRECTORY ERROR - "Cannot find module" means wrong directory:**

   ```bash
   # ❌ WRONG - This will always fail:
   cd /path/to/COECheck/     # Root directory
   node server.js            # ERROR: Cannot find module

   # ✅ CORRECT - Always do this:
   cd /path/to/COECheck/app/ # App directory  
   node server.js            # Works correctly
   ```

9. **Port Already in Use:**

   ```bash
   # Find and kill process using port 3004
   netstat -ano | findstr :3004
   taskkill /F /PID <process_id>

   # PowerShell alternative
   Get-Process -Id (Get-NetTCPConnection -LocalPort 3004).OwningProcess | Stop-Process -Force
   ```

## 🧪 Testing Best Practices

- **Mock fetch globally**: `global.fetch = jest.fn()` for UI API calls
- **Async handling**: Use `setTimeout` to wait for promise resolution
- **Playwright setup**: Tests expect server running on `localhost:3004`
- **Coverage targets**: Focus on controller logic and UI integration

## 📚 Useful Commands

```bash
# Development (🔥 ALWAYS run from app/ directory)
cd app/ && node server.js  # Start development server - NEVER from root!
npm test                   # Run all tests (187 tests should pass)
npm run test:e2e          # Run E2E tests with Playwright (requires server)

# 🔒 Security & Port Management
git diff --cached         # Review staged changes before commit
grep -r "password\|secret\|key\|token" . --exclude-dir=node_modules  # Find secrets
netstat -ano | findstr :3004  # Check port usage
taskkill /F /PID <pid>     # Kill process by PID
Get-Process -Id (Get-NetTCPConnection -LocalPort 3004).OwningProcess | Stop-Process -Force  # PowerShell port kill

# Build & Quality
npm run build             # Build frontend assets with Gulp
npm run test:coverage     # Run tests with coverage report
npm audit                 # Check for security vulnerabilities

# Azure Deployment
azd init && azd up         # Deploy to Azure with azd

# 🔥 DIRECTORY DEBUGGING - If you see "Cannot find module" error:
pwd                       # Check current directory
cd F:\Git\COECheck\app    # Change to correct directory
node server.js            # Try again from app/ directory
```

## 🎯 Summary

This codebase prioritizes **content management flexibility** through the Dynamic UI system while maintaining **backward compatibility** via comprehensive fallback mechanisms. **Security-first development** prevents common credential leaks and port conflicts.

### Key Principles:

- 🔐 **Security First**: Never commit secrets, always check before committing
- 📁 **Work from app/**: All commands run from the app directory
- 🔄 **Dynamic UI**: Every page implements the UI definition pattern with fallbacks
- 🧪 **Test Coverage**: 187 unit tests ensure reliability
- 🛡️ **Dual Environment**: Development (mock) vs Production (Azure AD) authentication
