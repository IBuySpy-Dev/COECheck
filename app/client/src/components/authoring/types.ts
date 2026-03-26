/** Types for the Assessment Authoring Toolkit */

export interface AuthoringResource {
  title: string;
  url: string;
}

export interface AuthoringRubricLevel {
  id: string;
  value: number;
  label: string;
  description: string;
  resources: AuthoringResource[];
}

export interface AuthoringQuestion {
  id: string;
  title: string;
  description: string;
  helpText: string;
  required: boolean;
  rubricLevels: AuthoringRubricLevel[];
}

export interface AuthoringSection {
  id: string;
  title: string;
  description: string;
  weight: number;
  questions: AuthoringQuestion[];
  expanded?: boolean;
}

export interface AuthoringAssessment {
  id: string;
  title: string;
  description: string;
  status: 'draft' | 'published';
  sections: AuthoringSection[];
  version: number;
  publishedVersion: number;
  versionHistory: VersionHistoryEntry[];
  created: string;
  lastModified: string;
}

export interface VersionHistoryEntry {
  version: number;
  publishedAt: string;
  publishedBy: string;
  changeNotes: string;
  hasSnapshot?: boolean;
  snapshot?: {
    title: string;
    description: string;
    icon: string;
    sections: AuthoringSection[];
    schema: unknown;
  };
}

export interface ValidationWarning {
  type: 'error' | 'warning';
  message: string;
  sectionId?: string;
  questionId?: string;
}

/** Creates a new blank rubric level */
export function createRubricLevel(value: number, label: string): AuthoringRubricLevel {
  return {
    id: crypto.randomUUID(),
    value,
    label,
    description: '',
    resources: [],
  };
}

/** Creates a new blank question with default rubric levels */
export function createQuestion(): AuthoringQuestion {
  return {
    id: crypto.randomUUID(),
    title: '',
    description: '',
    helpText: '',
    required: true,
    rubricLevels: [
      createRubricLevel(100, 'L100'),
      createRubricLevel(200, 'L200'),
      createRubricLevel(300, 'L300'),
      createRubricLevel(400, 'L400'),
    ],
  };
}

/** Creates a new blank section */
export function createSection(): AuthoringSection {
  return {
    id: crypto.randomUUID(),
    title: '',
    description: '',
    weight: 0,
    questions: [],
    expanded: true,
  };
}

/** Creates a new blank assessment */
export function createAssessment(): AuthoringAssessment {
  return {
    id: '',
    title: 'Untitled Assessment',
    description: '',
    status: 'draft',
    sections: [],
    version: 1,
    publishedVersion: 0,
    versionHistory: [],
    created: new Date().toISOString(),
    lastModified: new Date().toISOString(),
  };
}

/** Default rubric levels template */
export const DEFAULT_RUBRIC_LEVELS = [
  { value: 100, label: 'L100' },
  { value: 200, label: 'L200' },
  { value: 300, label: 'L300' },
  { value: 400, label: 'L400' },
];

/** Validates an assessment and returns warnings */
export function validateAssessment(assessment: AuthoringAssessment): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];

  if (!assessment.title.trim()) {
    warnings.push({ type: 'error', message: 'Assessment title is required' });
  }

  if (assessment.sections.length === 0) {
    warnings.push({ type: 'warning', message: 'Assessment has no sections' });
  }

  const totalWeight = assessment.sections.reduce((sum, s) => sum + s.weight, 0);
  if (assessment.sections.length > 0 && totalWeight !== 100) {
    warnings.push({
      type: 'error',
      message: `Section weights must sum to 100% (currently ${totalWeight}%)`,
    });
  }

  for (const section of assessment.sections) {
    if (!section.title.trim()) {
      warnings.push({
        type: 'error',
        message: 'Section title is required',
        sectionId: section.id,
      });
    }
    if (section.questions.length === 0) {
      warnings.push({
        type: 'warning',
        message: `Section "${section.title || 'Untitled'}" has no questions`,
        sectionId: section.id,
      });
    }
    for (const question of section.questions) {
      if (!question.title.trim()) {
        warnings.push({
          type: 'error',
          message: `Question title is required in "${section.title || 'Untitled'}"`,
          sectionId: section.id,
          questionId: question.id,
        });
      }
      if (question.rubricLevels.length === 0) {
        warnings.push({
          type: 'warning',
          message: `Question "${question.title || 'Untitled'}" has no rubric levels`,
          sectionId: section.id,
          questionId: question.id,
        });
      }
    }
  }

  return warnings;
}
