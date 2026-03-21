# The Journey of Milepost

> From a single Azure maturity assessment to a multi-framework platform for engineering excellence.

---

## Chapter 1: Origins

Milepost began as **COECheck** — a Cloud Center of Excellence maturity assessment tool. The original goal was simple: help organizations evaluate their readiness to adopt Azure cloud practices across organizational, technical, and business dimensions. Built as a Node.js/Express app with an AngularJS 1.8.3 frontend, it served a single assessment type with a straightforward question-and-score model. Evaluators answered structured questions, received a maturity score, and got curated recommendations for improvement.

---

## Chapter 2: Multi-Assessment Platform

What started as one assessment grew into eight. COECheck expanded to cover GitHub skills, developer productivity (DORA/SPACE/DevEx metrics), Solutions Engineer specializations (Apps, Data, Infrastructure, Azure), and SE Manager capabilities. Each assessment type follows a versioned JSON schema with built-in scoring rubrics, supporting both levels-based progression (100→400) and options-based multiple-choice formats. The platform introduced a dynamic UI system — JSON-driven content definitions that let teams customize pages without code changes.

---

## Chapter 3: Infrastructure as Code

Early deployments relied on manual Azure portal configuration — fragile, undocumented, and hard to reproduce. The team moved to Terraform, building 8 modules covering resource groups, security, Cosmos DB, App Service, App Insights, Azure Search, and API Management. A bootstrap flow automates the entire setup: RBAC grants, remote state storage, GitHub secrets population, and environment file generation. OIDC federated credentials replaced stored secrets, so no Azure passwords live in GitHub.

---

## Chapter 4: Security Hardening

Security evolved from basic authentication to a comprehensive zero-trust posture. Azure AD integration provides identity, with three RBAC roles — Admin, Contributor, and Reader — enforced at both the API and UI layers. Cosmos DB access shifted from connection strings to managed identity with keys disabled entirely. The team addressed 60+ CVEs across frontend libraries (jQuery, Bootstrap, Lodash, AngularJS) and added hardened Content Security Policy headers, integrity hashes on CDN resources, and secret rotation automation through Terraform outputs.

---

## Chapter 5: React Migration

The frontend was migrated from AngularJS 1.8.3 + Bootstrap 5 to React 18 + Vite + Material UI using a strangler fig pattern. The Express server served both apps side-by-side during the transition — React from `client/dist/` and AngularJS from `public/`. Over time, every page was rebuilt in React with TypeScript, MUI components, and MSAL-React authentication. The migration is now complete: React is the sole frontend, with legacy AngularJS assets retained only for Docker build compatibility.

---

## Chapter 6: Design System

With the React migration came a unified design language. The app adopted Material Design 3 tokens — a consistent theme expressed through MUI's `sx` props and a centralized theme file. Layout dimensions are codified: 200px sidebar, 64px bottom nav, 60px navbar. Responsive breakpoints at 992px switch between permanent desktop Drawer and temporary mobile navigation with a fixed bottom nav bar. The result is a cohesive experience across desktop, tablet, and mobile viewports.

---

## Chapter 7: Milepost Identity

The name COECheck reflected the app's origins in cloud Center of Excellence assessments, but the platform had grown far beyond that scope. Developer productivity, GitHub skills, SE specializations, and management capabilities had nothing to do with COE readiness. The rename to **Milepost** captured the broader mission: helping individuals and teams measure where they are on their journey and chart a path forward. The new identity was applied across the codebase, infrastructure, documentation, and CI/CD pipelines.

---

## Chapter 8: The Road Ahead

Milepost's next chapter focuses on making assessment creation accessible to everyone. An AI-powered authoring tool will generate complete assessment schemas from natural language prompts, backed by Azure AI Foundry. Group coordination features will let managers invite teams, track collective progress, and export aggregate metrics. An assessment authoring toolkit will provide a visual editor for building custom rubrics, scoring models, and learning resource links. The vision: any organization can create, deploy, and manage their own assessment frameworks — no code required.

---

*Last updated: 2025*
