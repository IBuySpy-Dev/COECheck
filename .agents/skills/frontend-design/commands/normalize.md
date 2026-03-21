---
name: normalize
category: quality
combines-with: [clarify, adapt]
---

# /normalize — Align with Design System

Normalize the interface to match the project's design system, ensuring consistency across all components. Replace hardcoded values with tokens, enforce patterns, and eliminate drift.

## Prerequisites

1. Read `.impeccable.md` for design context
2. Read the theme/token file to understand available tokens
3. If a design tokens extraction exists, review it for known anti-patterns

## Workflow

### 1. Inventory
Scan all component files for:
- Hardcoded color values (hex, rgb, rgba, hsl)
- Hardcoded font sizes, weights, families
- Hardcoded spacing (px values not using theme spacing)
- Hardcoded border radius values
- Hardcoded shadow values
- Hardcoded z-index values

### 2. Map to Tokens
For each hardcoded value found:
- Identify the closest existing token
- If no token exists, propose a new one
- Document the mapping: `hardcoded value → token name`

### 3. Apply Changes
- Replace hardcoded values with theme token references
- Use `theme.palette.*`, `theme.spacing()`, `theme.shape.*` etc.
- Ensure MUI component overrides in theme are respected
- Add missing tokens to the theme file if needed

### 4. Verify
- Build passes without errors
- Visual regression check (should look identical)
- No new hardcoded values introduced
- Dark mode compatibility preserved (if applicable)

## Anti-patterns to Fix
- `color: '#ed6c02'` → `color: theme.palette.warning.main`
- `padding: '16px'` → `padding: theme.spacing(2)`
- `borderRadius: '12px'` → `borderRadius: theme.shape.borderRadiusMd`
- `fontWeight: 600` inline → Use appropriate Typography variant
- `rgba(0, 99, 135, 0.08)` → `alpha(theme.palette.primary.main, 0.08)`
