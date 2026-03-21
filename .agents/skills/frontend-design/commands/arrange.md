---
name: arrange
category: enhancement
combines-with: [distill, adapt]
---

# /arrange — Fix Layout & Spacing

Improve layout, spacing, and visual rhythm. Fix monotonous grids, inconsistent spacing, and weak visual hierarchy to create intentional compositions.

## Prerequisites

1. Read `.impeccable.md` for aesthetic direction
2. Read [spatial reference](../reference/spatial-design.md) for grids, rhythm, and container queries

## Workflow

### 1. Layout Audit
- Identify the grid system (or lack thereof)
- Map content flow and reading order
- Find monotonous patterns (same-size cards repeated)
- Check alignment axes (is everything on-grid?)

### 2. Visual Rhythm

**Varied Spacing** (the key principle)
- Tight spacing within groups (related items)
- Generous spacing between groups (section breaks)
- Not the same padding everywhere

**Spacing Scale**
```
4px  — hairline gaps (icon-to-text)
8px  — tight grouping
12px — compact spacing
16px — standard spacing
24px — section spacing
32px — large section breaks
48px — major section separation
64px — page-level separation
```

### 3. Composition Strategies

**Break the Grid**
- Hero sections can span full width
- Key metrics can be oversized
- Alternating layouts (left-right-left) add interest
- Asymmetric columns (2/3 + 1/3) feel more designed

**Card Hierarchy**
- Not every card needs to be the same size
- Feature/highlight card can be 2x size
- Remove cards that don't need containers
- Never nest cards inside cards

**Whitespace as Design Element**
- Large gaps create visual importance
- Generous margins signal quality
- Don't fill every pixel with content

### 4. Implementation
- Use CSS Grid for complex layouts
- Use Flexbox for 1D arrangements
- Define spacing constants (not magic numbers)
- Use `gap` instead of margin-based spacing
- Apply responsive spacing with `clamp()`

### 5. Verify
- Reading order makes sense
- Visual weight guides the eye properly
- Related items are visually grouped
- No cramped or overly spacious areas
- Looks intentional, not accidental

## Combines With
- `/distill` — Remove before rearranging
- `/adapt` — Ensure layout works across devices
