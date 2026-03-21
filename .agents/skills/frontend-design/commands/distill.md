---
name: distill
category: adaptation
combines-with: [quieter, normalize]
---

# /distill — Strip to Essence

Strip designs to their essence by removing unnecessary complexity. Great design is simple, powerful, and clean. If it doesn't serve the user's goal, it goes.

## Prerequisites

1. Read `.impeccable.md` for core use cases
2. Understand what users actually need to accomplish

## Workflow

### 1. Identify Excess
- Redundant UI elements (multiple ways to do the same thing)
- Decorative elements that add no meaning
- Information overload (too many stats, labels, badges)
- Nested containers that add visual noise
- Features that could be progressive disclosure
- Duplicate information across views

### 2. Apply Reduction Principles

**Content**
- Remove text that restates what's visually obvious
- Consolidate related information into fewer elements
- Hide advanced options behind "More" or settings
- Remove placeholder/filler content

**Structure**
- Flatten nested card hierarchies
- Merge similar sections
- Remove unnecessary dividers
- Simplify navigation (fewer top-level items)

**Interaction**
- Combine multi-step flows where possible
- Remove confirmation dialogs that aren't protecting destructive actions
- Default to the most common choice
- Auto-detect instead of asking

**Visual**
- Remove decorative borders, shadows, backgrounds
- Reduce color palette to essentials
- Minimize icon usage (icons without labels often confuse)
- Use whitespace instead of dividers

### 3. Verify
- Can users still accomplish all core tasks?
- Is the hierarchy still clear?
- Are edge cases still handled?
- Does it feel intentionally simple, not broken?

## Combines With
- `/quieter` — Reduce intensity without removing elements
- `/normalize` — After distilling, align remaining elements with system
