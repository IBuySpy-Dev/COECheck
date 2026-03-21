---
name: typeset
category: enhancement
combines-with: [bolder, normalize]
---

# /typeset — Fix Typography

Improve typography by fixing font choices, hierarchy, sizing, weight consistency, and readability. Make text feel intentional and polished.

## Prerequisites

1. Read `.impeccable.md` for brand personality
2. Read [typography reference](../reference/typography.md) for scales, pairing, and loading

## Workflow

### 1. Font Audit
- What fonts are loaded? (check index.html, CSS imports)
- Are they distinctive or generic? (Inter, Roboto = generic)
- Is there a clear display/body pairing?
- Are all loaded weights actually used?
- What's the loading strategy? (swap, optional, block)

### 2. Type Scale

**For App UIs** (recommended: fixed scale)
Use a fixed modular scale. Example at 1.25 ratio:
```
12px — caption
14px — body2, labels
16px — body1 (base)
20px — h6
24px — h5
32px — h4
40px — h3
48px — h2
64px — h1 (hero)
```

**For Marketing/Content Pages** (fluid allowed)
```css
font-size: clamp(1rem, 0.75rem + 1.5vw, 1.5rem);
```

### 3. Hierarchy Check
- Is there clear size differentiation between levels?
- Do headings use display font, body uses body font?
- Are font weights varied meaningfully (not everything 600)?
- Is there a consistent pattern for each element type?

### 4. Readability
- Line length: 45-75 characters for body text
- Line height: 1.4-1.6 for body, 1.1-1.2 for headings
- Paragraph spacing proportional to line height
- Letter spacing: slight tracking on uppercase/small text

### 5. Numeric Typography
- Use `font-variant-numeric: tabular-nums` for data columns
- Use `font-variant-numeric: oldstyle-nums` for running text (if font supports)
- Align decimal points in financial/score data

### 6. Implementation
- Update theme typography variants
- Remove inline fontWeight/fontSize overrides
- Ensure consistent variant usage across components
- Verify font loading doesn't cause layout shift (CLS)

## Combines With
- `/bolder` — Typography as a vehicle for visual impact
- `/normalize` — Align typography with design system tokens
