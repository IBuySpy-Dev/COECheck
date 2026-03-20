# Rubric Content Review Brief — COECheck Assessments

## Purpose
This document provides a structured process for subject matter experts (SMEs) to review and update the **suggested next steps** and **learning resources** in each COECheck assessment schema. The goal is to ensure all content is current, actionable, and links to valid resources.

## Scope

### Assessments to Review

| # | Assessment Key | Title | Type | Questions | URLs |
|---|---|---|---|---|---|
| 1 | `coecheck` | COE Readiness Assessment | Options (1-4 maturity) | ~60 items | ~248 |
| 2 | `azureseskills` | Azure SE Skills | Levels (L0-L400) | ~32 categories | ~162 |
| 3 | `ghskills` | GitHub Skills | Levels (L0-L400) | ~26 categories | ~132 |
| 4 | `appseskills` | App SE Skills | Levels (L0-L400) | ~14 categories | ~72 |
| 5 | `dataseskills` | Data SE Skills | Levels (L0-L400) | ~14 categories | ~72 |
| 6 | `infraeskills` | Infrastructure SE Skills | Levels (L0-L400) | ~14 categories | ~72 |
| 7 | `semanagerskills` | SE Manager Skills | Levels (L0-L400) | ~14 categories | ~72 |

### Files to Edit

Each schema is located at:
```
app/config/assessment-types/{assessment-key}/schemas/schema.json
```

---

## Review Process

### Step 1: Run the URL Audit

Before starting content review, run the automated URL audit script to identify broken links:

```bash
cd app/config/assessment-development-toolkit
node audit-schema-urls.js
```

This generates a report showing which URLs return errors (404, 500, timeout, etc.).

### Step 2: Review Each Rubric Item

For each assessment, review every level/option and evaluate:

#### Suggested Actions / Next Steps
- **Are they actionable?** Each suggestion should be a concrete step the user can take, not vague advice.
- **Are they current?** Do they reference current tools, platforms, and practices?
- **Are they progressive?** Lower levels should suggest foundational actions; higher levels should suggest advanced/leadership actions.
- **Are they specific enough?** "Complete Azure training" → "Complete AZ-900 Azure Fundamentals certification"

#### Resources
- **Are URLs valid?** Replace any broken links (404, moved, expired).
- **Are they authoritative?** Prefer official sources: Microsoft Learn, GitHub Docs, Azure Architecture Center.
- **Are they current?** Replace outdated content with latest versions.
- **Do they match the level?** L100 resources should be beginner-friendly; L400 should be advanced.

### Step 3: Content Guidelines

#### Suggested Actions Format

**For Levels-type schemas** (skills assessments):
```json
"suggestedActions": [
  "Complete AZ-900 Azure Fundamentals certification",
  "Build a sample app using Azure App Service",
  "Practice deploying with Azure CLI and Bicep"
]
```
- 3-5 actions per level
- Start with a verb (Complete, Build, Practice, Lead, Design, Mentor)
- Include specific certifications, tools, or platforms when applicable

**For Options-type schemas** (COECheck):
```json
"suggested": [
  { "title": "Establish a formal COE charter with defined mission and goals." },
  { "title": "Identify and appoint a dedicated COE lead with executive sponsorship." }
]
```
- 3-6 suggestions per option
- Each must be an object with a `title` property
- Be specific about deliverables and outcomes

#### Resources Format

**Skills assessments** use plain string arrays:
```json
"resources": [
  "https://learn.microsoft.com/en-us/training/paths/azure-fundamentals/",
  "https://learn.microsoft.com/en-us/azure/architecture/"
]
```

**COECheck** uses object arrays:
```json
"resources": [
  {
    "title": "Azure Architecture Center — Cloud Adoption Framework",
    "url": "https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/"
  }
]
```

#### Preferred Resource Sources

| Priority | Source | URL Pattern |
|---|---|---|
| 1 | Microsoft Learn Training | `https://learn.microsoft.com/en-us/training/...` |
| 2 | Microsoft Learn Docs | `https://learn.microsoft.com/en-us/azure/...` |
| 3 | Azure Architecture Center | `https://learn.microsoft.com/en-us/azure/architecture/...` |
| 4 | GitHub Docs | `https://docs.github.com/...` |
| 5 | GitHub Skills | `https://github.com/skills/...` |
| 6 | Microsoft Certifications | `https://learn.microsoft.com/en-us/certifications/...` |
| 7 | Industry resources | Well-known, stable URLs from reputable sources |

**Avoid:**
- SharePoint links (internal, require auth)
- Blog posts that may be taken down
- Links to specific dated events/conferences
- URL shorteners

---

## Review Checklist (Per Assessment)

- [ ] All URLs tested and working (use audit script output)
- [ ] Broken URLs replaced with current equivalents
- [ ] Suggested actions are specific and actionable
- [ ] Suggested actions progress appropriately across levels
- [ ] Resources match the skill level (beginner → advanced)
- [ ] Resources use preferred sources where possible
- [ ] JSON is valid (use a JSON validator before saving)
- [ ] No duplicate suggestions or resources within the same level

---

## Assessment-Specific Review Notes

### coecheck (COE Readiness)
- **Sections**: Readiness, Delivery, Business Development
- **Special**: Uses `"suggested"` (array of objects) not `"suggestedActions"` (array of strings)
- **Known issues**: Some SharePoint links require authentication; replace with public Microsoft Learn equivalents
- **Focus areas**: Cloud Adoption Framework, Well-Architected Framework, Partner programs

### azureseskills (Azure SE Skills)
- **Categories**: Compute (Linux/Windows), Networking, Storage, Databases, AI/ML, Security, DevOps, etc.
- **Focus areas**: Azure certifications (AZ-900, AZ-104, AZ-305, AZ-400), Microsoft Learn paths
- **Note**: Ensure resources differentiate between Azure compute services (VMs vs. Containers vs. Serverless)

### ghskills (GitHub Skills)
- **Categories**: Repos, Actions, Copilot, Security, Projects, etc.
- **Focus areas**: GitHub Skills platform, GitHub Docs, GitHub Universe content
- **Note**: GitHub Copilot resources are rapidly evolving — use latest documentation

### appseskills, dataseskills, infraeskills (Domain-Specific SE Skills)
- **Pattern**: Same L0-L400 structure
- **Focus areas**: Domain-specific certifications and Microsoft Learn paths
- **Note**: Cross-reference with current Microsoft certification tracks

### semanagerskills (SE Manager Skills)
- **Focus areas**: Leadership, team management, practice building, business development
- **Note**: Include both technical and management resources

---

## Delivery

1. Fork or branch the repository
2. Edit schema.json files directly
3. Run `node audit-schema-urls.js` to verify all new URLs work
4. Submit a pull request with changes
5. Include a summary of what was changed and why

**Timeline**: Estimate 2-4 hours per assessment type for thorough review.
