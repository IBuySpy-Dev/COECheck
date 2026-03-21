# COECheck React Frontend

The modern React frontend for COECheck, replacing the legacy AngularJS app.

## Stack

- **React 18** + TypeScript (strict mode)
- **Vite 8** — build tooling with HMR
- **MUI v6** — Material Design 3 component library
- **MSAL-React** — Azure AD authentication (same OBO flow as legacy app)
- **Axios** — API client with automatic token injection
- **Vitest** — unit tests · **Playwright** — E2E tests

## Structure

```
src/
├── auth/           # MSAL config, AuthProvider, useAuth hook
├── api/            # Typed API client + per-resource modules
├── components/
│   ├── common/     # ProtectedRoute, ErrorBoundary, LoadingSpinner
│   └── layout/     # AppLayout, TopNav, Sidebar, BottomNav, Footer
├── hooks/          # useRbac, useScoring, useAssessments
├── pages/          # Login, Home, Dashboard, NewAssessment, Admin, Help, ...
├── theme/          # MUI theme + M3 design tokens
├── types/          # TypeScript interfaces (assessment, user, schema)
├── App.tsx         # Routes + providers
└── main.tsx        # Entry point
```

## Development

```bash
npm install        # install dependencies
npm run dev        # start Vite dev server (proxies /api to Express on :3001)
npm test           # run Vitest in watch mode
npm run build      # production build → dist/
```

The dev server proxies `/api` requests to the Express backend — start it first:

```bash
cd ../  # app/ directory
$env:NODE_ENV="development"; $env:PORT="3001"; node server.js
```

## Auth Modes

- **Development** (`NODE_ENV=development`): Mock auth with hardcoded admin user
- **Production**: MSAL-React with Azure AD, OBO flow for API tokens

## Roles

| Role | Permissions |
|------|-------------|
| `Assessment.Admin` | Full access — CRUD assessments, manage types, admin panel |
| `Assessment.Contributor` | Create, edit, submit assessments |
| `Assessment.Reader` | View-only access |

## Tests

```bash
npm test              # unit tests (Vitest, 53 tests)
npm run test:e2e      # E2E tests (Playwright, 3 viewports)
```
