# Agent Skills — Impeccable

> Source: [pbakaus/impeccable](https://github.com/pbakaus/impeccable) · 1 skill, 20 commands
> Install: `npx skills add pbakaus/impeccable` or copy `.agents/` from the repo

This project uses the [Impeccable](https://impeccable.style) frontend-design skill system.
Skills are installed at `.agents/skills/` following the [Agent Skills spec](https://agentskills.io/specification).

## Skills

### frontend-design
The core design skill with 7 reference guides. Auto-loaded when doing UI work.

### User-Invocable Commands (20)
Each command is a standalone skill at `.agents/skills/{name}/SKILL.md` with `user-invocable: true`.
When a user types a command name, load and execute the corresponding skill.

| Category | Commands |
|----------|----------|
| Diagnostic | `audit`, `critique` |
| Quality | `normalize`, `polish`, `optimize`, `harden` |
| Intensity | `quieter`, `bolder` |
| Adaptation | `clarify`, `distill`, `adapt` |
| Enhancement | `animate`, `colorize`, `delight`, `onboard`, `typeset`, `arrange`, `overdrive` |
| System | `teach-impeccable`, `extract` |

**Recommended flows:**
```
New project:     teach-impeccable → critique → normalize → polish
Design overhaul: audit → arrange → typeset → colorize → polish
Pre-ship:        audit → harden → optimize → polish
```

## Design Context

See `.impeccable.md` at project root for full design context. Summary:

- **Product**: NextRung — multi-framework maturity assessment platform
- **Audience**: Enterprise IT practice leads, engineering managers
- **Tone**: Professional, trustworthy, clean. "Notion meets Azure DevOps."
- **Stack**: React 18 + MUI v6 + Emotion
- **Theme**: `app/client/src/theme/theme.ts` (M3 tokens)
