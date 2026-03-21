---
name: colorize
category: enhancement
combines-with: [bolder, delight]
---

# /colorize — Add Strategic Color

Add strategic color to features that are too monochromatic or lack visual interest. Make interfaces more engaging and expressive without becoming garish.

## Prerequisites

1. Read `.impeccable.md` for brand colors and aesthetic direction
2. Read [color reference](../reference/color-and-contrast.md) for OKLCH, palettes, and contrast

## Workflow

### 1. Assess Current State
- Map all colors currently in use
- Identify monochromatic sections
- Find areas where color could convey meaning
- Check if the palette is cohesive or scattered

### 2. Color Strategy

**Semantic Color** (highest priority)
- Status indicators (success, warning, error, info)
- Score/level visualization (assessment levels, progress)
- Category differentiation
- Priority/urgency indicators

**Brand Color**
- Hero sections and key CTAs
- Navigation active states
- Accent elements that reinforce identity
- Section backgrounds for visual rhythm

**Data Color**
- Chart/graph palettes (perceptually uniform)
- Heat maps and score gradients
- Comparison highlighting

### 3. Implementation Rules

**DO**
- Use OKLCH for perceptually uniform palettes
- Tint neutrals toward brand hue
- Use `color-mix()` for dynamic shades
- Ensure 4.5:1 contrast for text, 3:1 for UI
- Create a cohesive palette (3-5 colors max)

**DON'T**
- Use gray text on colored backgrounds
- Use pure black (#000) or pure white (#fff)
- Default to cyan-on-dark AI palette
- Use gradient text for impact
- Distribute colors evenly — dominate with one, accent with others

### 4. Apply Changes
- Update theme tokens first, then components follow
- Test in both light and dark contexts
- Verify accessibility with contrast checker
- Ensure colorblind-friendly alternatives (patterns, labels)

## Combines With
- `/bolder` — Color as part of broader visual amplification
- `/delight` — Color as part of personality
