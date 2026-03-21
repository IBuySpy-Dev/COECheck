---
name: adapt
category: adaptation
combines-with: [normalize, clarify]
---

# /adapt — Cross-Device & Context Adaptation

Adapt designs to work across different screen sizes, devices, contexts, or platforms. Ensure consistent experience across varied environments.

## Prerequisites

1. Read `.impeccable.md` for target contexts
2. Read [responsive reference](../reference/responsive-design.md) for mobile-first, fluid design, and container queries

## Workflow

### 1. Assess Current Responsiveness
- Test at key breakpoints: 320px, 375px, 768px, 1024px, 1440px, 1920px
- Check existing media queries and breakpoints
- Identify components that break or overflow
- Note touch vs pointer interaction differences

### 2. Adaptation Strategy

**Mobile (< 768px)**
- Navigation → bottom nav or hamburger
- Multi-column → single column stack
- Data tables → card list or swipeable rows
- Side panels → full-screen overlays
- Hover states → tap alternatives
- Touch targets ≥ 44×44px

**Tablet (768px–1024px)**
- Sidebar → collapsible or overlay
- Layouts → flexible 2-column
- Data density → intermediate between mobile and desktop

**Desktop (> 1024px)**
- Full sidebar navigation
- Multi-panel layouts
- Hover states and tooltips
- Keyboard shortcuts
- Data-dense views (tables, grids)

### 3. Implementation

**Container Queries** (prefer over media queries)
```css
@container (min-width: 400px) {
  /* Component adapts based on its container, not viewport */
}
```

**Fluid Values**
```css
font-size: clamp(1rem, 0.5rem + 1vw, 1.25rem);
padding: clamp(1rem, 2vw, 2rem);
```

**Content Adaptation**
- Don't just hide content on mobile — restructure it
- Progressive disclosure for complex forms
- Adapt visualizations (charts → key stats on mobile)
- Touch-optimized controls

### 4. Verify
- Test on actual devices or accurate simulators
- Check orientation changes (portrait ↔ landscape)
- Verify no horizontal scroll
- Test with screen readers on mobile
