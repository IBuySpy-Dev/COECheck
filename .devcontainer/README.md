# Dev Container for Milepost

This folder contains the development container configuration for the **Milepost** project — an Azure practice maturity assessment tool.

## Included Tools

| Tool | Purpose |
|------|---------|
| **Node.js 20** | Runtime for the Express server and React client |
| **Azure CLI** | Manage Azure resources and deployments |
| **Terraform** | Infrastructure as Code for Azure provisioning |
| **GitHub CLI** | Interact with GitHub repos, PRs, and issues |
| **Chromium** | Headless browser for Playwright E2E tests |
| **git, curl, wget, jq** | Common development utilities |

## VS Code Extensions

- **ESLint** — JavaScript/TypeScript linting
- **Prettier** — Code formatting (format-on-save enabled)
- **HashiCorp Terraform** — Terraform syntax and validation
- **Playwright Test** — Run and debug E2E tests
- **Azure Tools** — Azure Functions and resource management

## Quick Start

1. Open the project in VS Code.
2. Install the **Dev Containers** extension (`ms-vscode-remote.remote-containers`) if not already installed.
3. Press `F1` → **Dev Containers: Reopen in Container**.
4. Wait for the container to build and dependencies to install automatically.

### Run the Server

```bash
cd app
node server.js
```

The server starts on port **3000** (or **3001** depending on config). Both ports are forwarded automatically.

### Run Tests

```bash
# Unit tests (Vitest)
cd app/client && npm test

# E2E tests (Playwright)
cd app/client && npm run test:e2e
```

## Forwarded Ports

| Port | Service |
|------|---------|
| 3000 | Milepost dev server (default) |
| 3001 | Milepost dev server (alternate) |

## Customization

Modify `devcontainer.json` to add features or extensions, or update the `Dockerfile` to install additional system packages.
