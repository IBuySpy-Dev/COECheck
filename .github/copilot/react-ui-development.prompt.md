---
description: Add or modify React UI components in the NextRung frontend
---

# React UI Development

Modify the NextRung React/MUI frontend.

## Key Architecture

- **Theme**: `app/client/src/theme/theme.ts` — design tokens, colors, layout dimensions
- **Layout**: `app/client/src/components/layout/` — AppLayout, Sidebar, TopNav, BottomNav, Footer
- **Pages**: `app/client/src/pages/` — Home, Dashboard, Assessment, Help, Admin
- **Auth**: `app/client/src/auth/AuthProvider.tsx` — MSAL authentication context
- **RBAC**: `app/client/src/hooks/useRbac.ts` — role-based access control hook
- **Routing**: `app/client/src/App.tsx` — React Router v7 configuration

## Layout Rules

- Sidebar width: 200px (desktop), collapsed: 64px
- Mobile breakpoint: 992px
- Permanent MUI Drawer handles spacing via flex — do NOT add margin-left to main content
- Bottom nav: 64px fixed on mobile with 16px extra padding-bottom clearance

## Workflow

1. Edit components in `app/client/src/`
2. Build: `cd app/client && npm run build`
3. Restart server: `cd app && node server.js`
4. Take screenshots: Use Playwright at viewports 1400×900, 768×1024, 390×844

## Important

- The Express server serves `app/client/dist/` — always rebuild after React changes
- SCSS files in `app/public/stylesheets/` are legacy (not used by the React frontend)
- MUI uses `sx` props and theme tokens, not CSS classes
