---
name: audit
category: diagnostic
leads-to: [normalize, harden, optimize, adapt, clarify]
---

# /audit — Comprehensive Interface Quality Audit

Perform a thorough technical audit of interface quality across accessibility, performance, theming, and responsive design. Generate a detailed report with severity ratings and actionable recommendations.

## Prerequisites

1. Read `.impeccable.md` for project design context
2. Read `SKILL.md` for design principles

## Workflow

### 1. Scope
Identify all frontend files to audit. Focus on:
- Pages (`src/pages/`)
- Components (`src/components/`)
- Theme/tokens (`src/theme/`)
- Entry HTML (`index.html`)

### 2. Audit Categories

**Accessibility (WCAG 2.1 AA)**
- Color contrast ratios (4.5:1 text, 3:1 large text, 3:1 UI components)
- Keyboard navigation and focus management
- ARIA labels, roles, and live regions
- Screen reader compatibility
- Touch target sizes (44×44px minimum)

**Performance**
- Bundle size and code splitting
- Image optimization and lazy loading
- Font loading strategy (FOIT/FOUT)
- Render-blocking resources
- Unnecessary re-renders

**Theming & Design System**
- Hardcoded values that should use tokens
- Inconsistent spacing, colors, typography
- Missing dark mode considerations
- Component override consistency

**Responsive Design**
- Breakpoint coverage (mobile, tablet, desktop)
- Container queries vs media queries
- Touch vs pointer interactions
- Content reflow and readability

### 3. Output Format

```markdown
# Audit Report — [Component/Page]

## Summary
- Critical: N issues
- High: N issues
- Medium: N issues
- Low: N issues

## Issues

### [CRITICAL] Issue title
- **Category**: Accessibility | Performance | Theming | Responsive
- **Location**: file:line
- **Description**: What's wrong
- **Impact**: Who is affected and how
- **Fix**: Specific remediation steps

### [HIGH] ...
```

### 4. Follow-up
Suggest which commands to run next based on findings:
- Many theme inconsistencies → `/normalize`
- Error handling gaps → `/harden`
- Performance issues → `/optimize`
- Responsive issues → `/adapt`
- Copy/label issues → `/clarify`
