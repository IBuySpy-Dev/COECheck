# Assessment Creation Guide for COECheck

## Overview

This guide provides step-by-step instructions for creating new assessments in the COECheck system. Each assessment follows a standardized structure to ensure consistency and proper integration with the application.

## Assessment Directory Structure

Every assessment must follow this exact directory structure:

```
{assessment-name}/
├── data/                    # Assessment data and documentation
│   ├── {name}_goals.md     # Skill development goals (optional)
│   └── README.md           # Assessment-specific documentation (optional)
├── schemas/                 # Assessment schemas and definitions
│   └── schema.json         # Main assessment schema (REQUIRED)
└── ui/                     # UI configuration files
    ├── new-assessment-ui.json      # New assessment form UI (REQUIRED)
    ├── assessment-ui.json          # Assessment taking UI (REQUIRED)
    ├── results-ui.json            # Results display UI (REQUIRED)
    ├── assessment-review-ui.json   # Review/retake UI (REQUIRED)
    └── assessment-print-ui.json    # Print-friendly UI (REQUIRED)
```

## Step-by-Step Creation Process

### Step 1: Create Assessment Directory Structure

1. Navigate to `app/config/assessment-types/`
2. Create your assessment directory: `{assessment-name}/`
3. Create the three required subdirectories:
   ```bash
   mkdir {assessment-name}/data
   mkdir {assessment-name}/schemas
   mkdir {assessment-name}/ui
   ```

### Step 2: Create the Assessment Schema

Create `schemas/schema.json` with the following structure:

```json
{
  "version": 1,
  "assessmentInfo": {
    "name": "Your Assessment Name",
    "description": "Brief description of what this assessment measures",
    "version": "1.0",
    "category": "skills",
    "estimatedDuration": "15-20 minutes"
  },
  "values": {
    "skill_category_key": {
      "name": "Human Readable Category Name",
      "description": "Description of what this category covers",
      "level_100": {
        "value": 100,
        "description": "Beginner level - Basic awareness and understanding",
        "suggestedActions": [
          "Complete foundational training",
          "Review documentation",
          "Attend introductory sessions"
        ],
        "resources": [
          "https://docs.microsoft.com/...",
          "https://learn.microsoft.com/..."
        ]
      },
      "level_200": {
        "value": 200,
        "description": "Intermediate level - Functional knowledge with guided experience",
        "suggestedActions": [
          "Complete hands-on labs",
          "Practice with real scenarios",
          "Shadow experienced colleagues"
        ],
        "resources": [
          "https://docs.microsoft.com/...",
          "https://learn.microsoft.com/..."
        ]
      },
      "level_300": {
        "value": 300,
        "description": "Advanced level - Proficient implementation and customer-facing capabilities",
        "suggestedActions": [
          "Lead customer engagements",
          "Implement complex solutions",
          "Mentor junior team members"
        ],
        "resources": [
          "https://docs.microsoft.com/...",
          "https://learn.microsoft.com/..."
        ]
      },
      "level_400": {
        "value": 400,
        "description": "Expert level - Deep expertise with teaching and optimization capabilities",
        "suggestedActions": [
          "Architect enterprise solutions",
          "Create training materials",
          "Contribute to product feedback"
        ],
        "resources": [
          "https://docs.microsoft.com/...",
          "https://learn.microsoft.com/..."
        ]
      }
    }
  }
}
```

**Key Schema Guidelines:**
- Use snake_case for skill category keys
- Always include all 4 levels (100, 200, 300, 400)
- Provide 3-5 suggested actions per level
- Include 2-4 relevant resources per level
- Make descriptions progressive and skill-appropriate

### Step 3: Create UI Configuration Files

#### 3.1 New Assessment UI (`ui/new-assessment-ui.json`)

```json
{
  "pageKey": "new-assessment",
  "title": "Create a New {Assessment Name}",
  "titleWithGroup": "Creating a New {Assessment Name} for {group}",
  "description": "Complete this assessment to evaluate your organization's {skill area} readiness and maturity",
  "assessmentType": {
    "selectLabel": "Choose Assessment Type",
    "selectPlaceholder": "Select an assessment type...",
    "noGroupsMessage": "No assessment types available. Please contact your administrator."
  },
  "groupSelection": {
    "title": "Please select a group",
    "placeholder": "Type to search for groups...",
    "noGroupsMessage": "No groups available. Please contact your administrator to create groups.",
    "createGroupHint": "Don't see your group? Contact your administrator to create it."
  },
  "assessmentDetails": {
    "nameLabel": "Assessment Name",
    "namePlaceholder": "Enter a name for this assessment",
    "nameHint": "Choose a descriptive name that identifies the purpose and scope",
    "descriptionLabel": "Description (Optional)",
    "descriptionPlaceholder": "Describe the purpose of this assessment...",
    "descriptionHint": "Provide context about why this assessment is being conducted"
  },
  "buttons": {
    "create": "Create Assessment",
    "cancel": "Cancel",
    "creating": "Creating..."
  },
  "validation": {
    "nameRequired": "Assessment name is required",
    "typeRequired": "Please select an assessment type",
    "groupRequired": "Please select a group"
  },
  "navigation": {
    "backToHome": "← Back to Home",
    "backToAssessments": "← Back to Assessments"
  }
}
```

#### 3.2 Assessment Taking UI (`ui/assessment-ui.json`)

```json
{
  "pageKey": "assessment",
  "title": "{Assessment Name}",
  "subtitle": "Skills Assessment",
  "description": "Rate your current skill level in each area. Be honest in your self-assessment to get the most accurate results.",
  "instructions": {
    "title": "How to Complete This Assessment",
    "steps": [
      "Read each skill area description carefully",
      "Select the level that best matches your current abilities",
      "Consider your practical experience, not just theoretical knowledge",
      "You can change your answers before submitting"
    ]
  },
  "skillLevels": {
    "100": "Beginner - Learning the basics",
    "200": "Intermediate - Can work with guidance",
    "300": "Advanced - Can work independently",
    "400": "Expert - Can teach and mentor others"
  },
  "navigation": {
    "previous": "← Previous",
    "next": "Next →",
    "submit": "Submit Assessment",
    "submitting": "Submitting..."
  },
  "progress": {
    "label": "Progress",
    "completed": "Completed: {current} of {total}"
  },
  "buttons": {
    "saveAndContinue": "Save & Continue Later",
    "submitAssessment": "Submit Assessment"
  }
}
```

#### 3.3 Results UI (`ui/results-ui.json`)

```json
{
  "pageKey": "assessment-results",
  "title": "{Assessment Name} Results",
  "subtitle": "Your Skills Assessment Results",
  "description": "Here are your assessment results with personalized recommendations for skill development.",
  "overallScore": {
    "title": "Overall Assessment Score",
    "subtitle": "Based on your responses across all skill areas"
  },
  "skillBreakdown": {
    "title": "Skill Area Breakdown",
    "subtitle": "Your current level in each skill area"
  },
  "recommendations": {
    "title": "Recommended Next Steps",
    "subtitle": "Personalized suggestions to advance your skills",
    "noRecommendations": "Great job! You're performing well across all areas."
  },
  "actions": {
    "title": "Available Actions",
    "retakeAssessment": "Retake Assessment",
    "printResults": "Print Results",
    "saveResults": "Save Results",
    "shareResults": "Share Results",
    "viewHistory": "View Assessment History"
  },
  "resources": {
    "title": "Learning Resources",
    "subtitle": "Curated resources to help you improve"
  },
  "navigation": {
    "backToAssessments": "← Back to Assessments",
    "backToHome": "← Back to Home"
  }
}
```

#### 3.4 Assessment Review UI (`ui/assessment-review-ui.json`)

```json
{
  "pageKey": "assessment-review",
  "title": "Review {Assessment Name}",
  "subtitle": "Review and Retake Assessment",
  "description": "Review your previous assessment results and optionally retake the assessment.",
  "currentResults": {
    "title": "Current Results",
    "lastTaken": "Last taken: {date}",
    "overallScore": "Overall Score: {score}%"
  },
  "actions": {
    "retakeAssessment": "Retake Full Assessment",
    "retakeSelected": "Retake Selected Areas",
    "viewResults": "View Detailed Results",
    "compareResults": "Compare with Previous"
  },
  "retakeOptions": {
    "title": "Retake Options",
    "fullAssessment": "Complete full assessment again",
    "selectedAreas": "Choose specific skill areas to reassess",
    "improvementFocus": "Focus on areas needing improvement"
  },
  "navigation": {
    "backToResults": "← Back to Results",
    "backToAssessments": "← Back to Assessments"
  }
}
```

#### 3.5 Print UI (`ui/assessment-print-ui.json`)

```json
{
  "pageKey": "assessment-print",
  "title": "{Assessment Name} - Printable Report",
  "subtitle": "Skills Assessment Report",
  "reportInfo": {
    "generatedOn": "Report generated on: {date}",
    "assessmentDate": "Assessment taken on: {date}",
    "version": "Assessment version: {version}"
  },
  "sections": {
    "summary": {
      "title": "Executive Summary",
      "subtitle": "Overall assessment results and key findings"
    },
    "skillBreakdown": {
      "title": "Detailed Skill Breakdown",
      "subtitle": "Performance across all assessed skill areas"
    },
    "recommendations": {
      "title": "Development Recommendations",
      "subtitle": "Suggested actions for skill improvement"
    },
    "resources": {
      "title": "Learning Resources",
      "subtitle": "Curated resources for continued development"
    }
  },
  "footer": {
    "confidential": "This report contains confidential assessment information",
    "generatedBy": "Generated by COECheck Assessment System"
  }
}
```

### Step 4: Create Assessment Documentation

#### 4.1 Create Goals Document (`data/{assessment-name}_goals.md`)

```markdown
# {Assessment Name} - Learning Goals and Objectives

## Overview
Brief description of what this assessment measures and its purpose within the organization.

## Skill Development Goals

### Level 100 (Beginner)
- Goal 1: Understanding of fundamental concepts
- Goal 2: Basic awareness of tools and processes
- Goal 3: Ability to follow guided procedures

### Level 200 (Intermediate) 
- Goal 1: Practical application of knowledge
- Goal 2: Problem-solving with guidance
- Goal 3: Basic customer interactions

### Level 300 (Advanced)
- Goal 1: Independent implementation
- Goal 2: Customer-facing capabilities
- Goal 3: Mentoring junior colleagues

### Level 400 (Expert)
- Goal 1: Architecture and design leadership
- Goal 2: Training and knowledge transfer
- Goal 3: Strategic planning and optimization

## Career Progression
Explanation of how skills progression relates to career advancement and role responsibilities.

## Assessment Frequency
Recommended frequency for retaking this assessment (e.g., quarterly, annually).
```

## Assessment Integration Checklist

Before your assessment goes live, ensure:

### Technical Requirements
- [ ] Directory structure follows the standard schema
- [ ] All 5 UI JSON files are present and valid
- [ ] Schema.json includes all required skill categories
- [ ] All skill levels (100, 200, 300, 400) are defined
- [ ] JSON files are properly formatted (use a JSON validator)

### Content Quality
- [ ] Skill descriptions are clear and measurable
- [ ] Level progression is logical and achievable
- [ ] Suggested actions are specific and actionable
- [ ] Resources are current and accessible
- [ ] UI text is professional and consistent

### Testing
- [ ] Test assessment creation flow
- [ ] Verify assessment taking experience
- [ ] Check results display and calculations
- [ ] Validate print functionality
- [ ] Test with different user types

## Common Pitfalls to Avoid

1. **Inconsistent Naming**: Use consistent naming across all files
2. **Missing Required Fields**: Ensure all required JSON properties are present
3. **Invalid JSON**: Always validate JSON syntax before committing
4. **Broken Links**: Verify all resource URLs are accessible
5. **Unclear Skill Levels**: Make sure skill level descriptions are distinct and measurable
6. **Missing UI Text**: Provide all necessary UI labels and messages

## Getting Help

- Review existing assessments like `ghskills` for reference
- Check the `ASSESSMENT_GENERATION_README.md` for technical details
- Test your assessment in development before production deployment
- Ask for peer review of content before finalizing

## Maintenance

- Review and update resources quarterly
- Update skill levels based on changing requirements
- Gather feedback from assessment takers
- Track completion rates and user satisfaction

---

*Last updated: August 2025*
*For technical support, contact the COECheck development team*
