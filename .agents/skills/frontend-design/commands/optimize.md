---
name: optimize
category: quality
---

# /optimize — Performance Improvements

Improve interface performance across loading speed, rendering, animations, images, and bundle size. Make experiences faster and smoother.

## Prerequisites

1. Read `.impeccable.md` for technical constraints
2. Understand the build system (Vite, webpack, etc.)

## Workflow

### 1. Loading Performance
- Identify render-blocking resources
- Check font loading strategy (preconnect, font-display)
- Verify code splitting on routes
- Check for unnecessary synchronous imports
- Review preload/prefetch hints

### 2. Rendering Performance
- Find unnecessary re-renders (React.memo, useMemo, useCallback)
- Check for expensive DOM operations in render path
- Verify virtualization for long lists (react-window, react-virtuoso)
- Check for layout thrashing (read-write-read DOM patterns)

### 3. Image Optimization
- Verify responsive images (srcSet, sizes)
- Check for oversized images
- Verify lazy loading on below-fold images
- Consider WebP/AVIF formats

### 4. Animation Performance
- Ensure animations use transform/opacity only
- Check for forced layout during animations
- Verify `will-change` usage (sparingly)
- Test with `prefers-reduced-motion`

### 5. Bundle Size
- Identify large dependencies
- Check for tree-shakeable imports
- Verify dynamic imports for heavy features
- Review CSS-in-JS extraction

### 6. Runtime Performance
- Check memo boundaries on expensive components
- Verify debounce/throttle on frequent events
- Review context provider granularity
- Check for memory leaks in effects

## Output
Make optimizations directly. Show before/after metrics where measurable.
