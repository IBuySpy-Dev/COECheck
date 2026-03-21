---
name: overdrive
category: enhancement
status: beta
combines-with: [animate, delight]
---

# /overdrive — Technically Extraordinary Effects [BETA]

Push interfaces past conventional limits with technically ambitious implementations. Shaders, 60fps virtual tables, spring physics, scroll-driven reveals — make users ask "how did they do that?"

## Prerequisites

1. Read `.impeccable.md` for aesthetic direction
2. Read [motion reference](../reference/motion-design.md) for performance guidelines
3. This is a BETA command — effects should be additive, not required

## Workflow

### 1. Identify Overdrive Opportunities

**Scroll-Driven**
- Parallax effects on hero sections
- Scroll-linked progress indicators
- Content reveals tied to scroll position
- Section transitions on scroll

**Physics-Based**
- Spring animations for dialogs/modals
- Momentum scrolling with snap points
- Elastic overscroll effects
- Magnetic cursor interactions

**Visual Effects**
- CSS Houdini paint worklets
- WebGL/Canvas data visualizations
- Blur/glow effects with `backdrop-filter`
- Gradient mesh backgrounds
- SVG path animations

**Performance Showcases**
- Virtualized lists (100k+ items smooth)
- Optimistic UI with instant feedback
- Real-time collaborative indicators
- Skeleton-to-content morphing

### 2. Implementation Rules

**Performance is Non-Negotiable**
- 60fps or don't ship it
- Use `requestAnimationFrame` for JS animations
- Prefer CSS animations over JS when possible
- Profile with DevTools Performance tab
- Use `will-change` sparingly and correctly

**Progressive Enhancement**
- Feature must work without the effect
- Use `@supports` for CSS feature detection
- Provide fallback for older browsers
- Respect `prefers-reduced-motion`

**Restraint**
- One extraordinary effect per page, max
- Effect should serve a purpose (not just show off)
- Don't slow down core workflows
- Don't increase bundle size significantly

### 3. Feature Flag
Behind a feature flag if the effect is experimental:
```typescript
{featureFlags.get('overdrive-effects') && <OverdriveEffect />}
```

## Combines With
- `/animate` — Overdrive builds on solid animation fundamentals
- `/delight` — Extraordinary effects as the ultimate delight
