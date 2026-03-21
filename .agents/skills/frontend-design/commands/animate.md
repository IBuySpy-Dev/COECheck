---
name: animate
category: enhancement
combines-with: [delight]
---

# /animate — Add Purposeful Motion

Review a feature and enhance it with purposeful animations, micro-interactions, and motion effects that improve usability and delight.

## Prerequisites

1. Read `.impeccable.md` for aesthetic direction
2. Read [motion reference](../reference/motion-design.md) for timing, easing, and reduced motion guidelines

## Workflow

### 1. Identify Animation Opportunities

**High-Impact Moments** (prioritize these)
- Page/route transitions
- Content loading (skeleton → content)
- List item stagger on initial load
- Modal/dialog entrance and exit
- Tab/section transitions

**Micro-Interactions** (secondary)
- Button press feedback
- Toggle/switch state changes
- Tooltip entrances
- Form validation feedback
- Drag and drop

**Data Transitions**
- Chart/graph animations
- Progress bar fills
- Score/metric count-ups
- Status changes

### 2. Implementation Rules

**DO**
- Use `transform` and `opacity` only (GPU-accelerated)
- Use exponential easing (ease-out-quart/quint/expo)
- Stagger related items (50-80ms between items)
- Keep durations short: enter 200-300ms, exit 150-200ms
- Use `grid-template-rows` for height animations
- Add `prefers-reduced-motion` media query support

**DON'T**
- Animate `width`, `height`, `padding`, `margin` (layout thrashing)
- Use bounce or elastic easing (dated/tacky)
- Add motion for motion's sake
- Block user interaction during animations
- Forget to handle `prefers-reduced-motion: reduce`

### 3. Reduced Motion Support

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

### 4. Verify
- Animations feel natural and purposeful
- No layout shift during animations
- Reduced motion preference honored
- Performance is smooth (60fps)

## Combines With
- `/delight` — Animation as part of broader personality
- `/overdrive` — For technically ambitious effects
