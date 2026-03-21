# Impeccable Commands Index

> 20 design commands organized by category. When a user invokes a command by name, load the corresponding command file and execute its workflow.

## Command Resolution

When the user types a single word that matches a command name below, treat it as an Impeccable command invocation:

1. Read `.impeccable.md` for project design context
2. Load the command's instruction file from this directory
3. Execute the command workflow against the current codebase

## Categories & Commands

### 🔍 Diagnostic
| Command | Description | Leads to |
|---------|-------------|----------|
| [audit](audit.md) | Comprehensive interface quality audit (a11y, perf, theming, responsive) | normalize, harden, optimize, adapt, clarify |
| [critique](critique.md) | UX/design effectiveness review with actionable feedback | polish, distill, bolder, quieter, typeset, arrange |

### ✅ Quality
| Command | Description | Combines with |
|---------|-------------|---------------|
| [normalize](normalize.md) | Align implementation with design system tokens and patterns | clarify, adapt |
| [polish](polish.md) | Final quality pass — alignment, spacing, consistency, details | — |
| [optimize](optimize.md) | Performance improvements (loading, rendering, bundle size) | — |
| [harden](harden.md) | Error handling, i18n, text overflow, edge cases | optimize |

### 🎚️ Intensity
| Command | Description | Pairs with |
|---------|-------------|------------|
| [quieter](quieter.md) | Tone down overly bold/aggressive designs | bolder |
| [bolder](bolder.md) | Amplify safe/boring designs for more visual impact | quieter |

### 🔄 Adaptation
| Command | Description | Combines with |
|---------|-------------|---------------|
| [clarify](clarify.md) | Improve UX copy, error messages, labels, microcopy | normalize, adapt |
| [distill](distill.md) | Strip to essence — remove unnecessary complexity | quieter, normalize |
| [adapt](adapt.md) | Adapt for different screen sizes, devices, contexts | normalize, clarify |

### ✨ Enhancement
| Command | Description | Combines with |
|---------|-------------|---------------|
| [animate](animate.md) | Add purposeful motion, micro-interactions | delight |
| [colorize](colorize.md) | Add strategic color to monochromatic interfaces | bolder, delight |
| [delight](delight.md) | Add personality, joy, unexpected memorable touches | bolder, animate |
| [onboard](onboard.md) | Design onboarding flows, empty states, first-time UX | clarify, delight |
| [typeset](typeset.md) | Fix typography — fonts, hierarchy, sizing, readability | bolder, normalize |
| [arrange](arrange.md) | Fix layout, spacing, visual rhythm, composition | distill, adapt |
| [overdrive](overdrive.md) | Technically extraordinary effects (shaders, physics, scroll-driven) | animate, delight |

### ⚙️ System
| Command | Description | Flow |
|---------|-------------|------|
| [teach-impeccable](teach-impeccable.md) | One-time project context gathering → `.impeccable.md` | Setup |
| [extract](extract.md) | Extract design tokens, components, patterns into design system | System |

## Recommended Flows

```
New project:     teach-impeccable → critique → normalize → polish
Design overhaul: audit → arrange → typeset → colorize → polish
Quick fix:       critique → [specific command] → polish
Pre-ship:        audit → harden → optimize → polish
Add delight:     animate → delight → overdrive
```
