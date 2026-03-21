---
name: extract
category: system
---

# /extract — Extract Design System Elements

Extract and consolidate reusable components, design tokens, and patterns into a formal design system. Identify opportunities for systematic reuse and enrich the component library.

## Prerequisites

1. Read `.impeccable.md` for design context
2. Read the theme/token file to understand current system

## Workflow

### 1. Token Extraction

**Colors**
- All theme palette colors with token names and hex values
- Hardcoded colors found outside the theme (anti-patterns)
- Semantic color mappings (status, score, severity)
- Surface/background color hierarchy

**Typography**
- Font families (display, body, mono)
- Type scale (all variants with size, weight, line-height)
- Font loading strategy
- Hardcoded typography values

**Spacing**
- Spacing scale values in use
- Layout constants (navbar height, sidebar width, etc.)
- Common padding/margin patterns
- Gap patterns in flex/grid layouts

**Shape**
- Border radius scale
- Border widths and styles
- Shadow tokens (sm, md, lg)
- Elevation levels

**Motion**
- Transition durations and easing functions
- Animation patterns
- Reduced motion considerations

### 2. Component Pattern Extraction

For each repeated component pattern, document:
- **Pattern name** (e.g., "Status Card", "Data Table Row")
- **Usage count** (how many instances)
- **Variants** (different configurations)
- **Props/API** (what's configurable)
- **Token usage** (which tokens it references)

### 3. Anti-Pattern Inventory

Document all instances of:
- Values that bypass the token system
- Inconsistent implementations of the same pattern
- Missing token definitions
- Components that should be extracted but aren't

### 4. Output Format

Generate a structured markdown document:

```markdown
# Design System — [Project Name]

## Tokens
### Colors
| Token | Value | Usage |
### Typography
### Spacing
### Shape
### Motion

## Component Patterns
### [Pattern Name]
- Instances: N files
- Variants: ...
- Tokens used: ...

## Anti-Patterns
| Issue | Severity | Location | Fix |
```

### 5. Save Output
Save the extraction to `files/design-tokens.md` in the session workspace for reference.
