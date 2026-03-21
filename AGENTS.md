# Agent Skills

This project uses agent skills from `.agents/skills/`.

## Available Skills

### frontend-design
Create distinctive, production-grade frontend interfaces with high design quality. Use this skill when building web components, pages, or applications. Generates creative, polished code that avoids generic AI aesthetics.

**Usage**: Reference `.agents/skills/frontend-design/SKILL.md` when doing any frontend UI work. Consult the reference guides in `.agents/skills/frontend-design/reference/` for typography, color, spatial design, motion, interaction, responsive design, and UX writing guidance.

**Commands**: 20 design commands available in `.agents/skills/frontend-design/commands/`. When a user types a single command name (e.g., `critique`, `polish`, `extract`), load the corresponding command file and execute its workflow.

| Category | Commands |
|----------|----------|
| Diagnostic | `audit`, `critique` |
| Quality | `normalize`, `polish`, `optimize`, `harden` |
| Intensity | `quieter`, `bolder` |
| Adaptation | `clarify`, `distill`, `adapt` |
| Enhancement | `animate`, `colorize`, `delight`, `onboard`, `typeset`, `arrange`, `overdrive` |
| System | `teach-impeccable`, `extract` |

## Design Context

- **Target audience**: Enterprise IT teams, practice leads, and engineering managers assessing organizational maturity
- **Use cases**: Running maturity assessments, viewing scores/progress, authoring assessment rubrics, managing users/roles
- **Brand personality/tone**: Professional, trustworthy, clean — like a modern internal tool. Not playful, not corporate-stiff. Think "Notion meets Azure DevOps."
- **Framework**: React 18 + MUI (Material UI) v6 + Emotion
- **Theme**: Custom MUI theme at `app/client/src/theme/theme.ts`
