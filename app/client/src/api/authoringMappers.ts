/**
 * Mappers between the Authoring Toolkit's internal format and the backend API format.
 *
 * Toolkit format: sections contain questions with rubricLevels arrays.
 * API format:     sections have questionKeys; questions live in schema.values
 *                 with fixed level_100…level_400 fields.
 */

import type {
  AuthoringAssessment,
  AuthoringRubricLevel,
} from '@/components/authoring/types';

/* ── API shapes (what the backend returns/expects) ─────────────────────── */

interface ApiRubricLevel {
  value: number;
  description: string;
  suggestedActions?: string[];
  resources?: Array<{ title: string; url: string }>;
}

interface ApiQuestion {
  name: string;
  description: string;
  helpText?: string;
  required?: boolean;
  level_100?: ApiRubricLevel;
  level_200?: ApiRubricLevel;
  level_300?: ApiRubricLevel;
  level_400?: ApiRubricLevel;
}

interface ApiSection {
  key: string;
  title: string;
  description: string;
  weight?: number;
  questionKeys: string[];
}

export interface ApiAssessmentType {
  id: string;
  title: string;
  description?: string;
  icon?: string;
  isDefault?: boolean;
  isActive?: boolean;
  status: string;
  created?: string;
  lastModified?: string;
  creator?: string;
  sections?: ApiSection[];
  schema?: {
    version?: number;
    scoring?: {
      scale?: { min: number; max: number; divideBy?: number };
      labels?: Record<string, string>;
    };
    values?: Record<string, ApiQuestion>;
  };
}

/* ── Constants ─────────────────────────────────────────────────────────── */

const LEVEL_VALUES = [100, 200, 300, 400] as const;
const LEVEL_LABELS: Record<number, string> = { 100: 'L100', 200: 'L200', 300: 'L300', 400: 'L400' };
const SCORING_LABELS: Record<string, string> = {
  '100': 'Ad Hoc (L100)',
  '200': 'Establishing (L200)',
  '300': 'Optimizing (L300)',
  '400': 'Leading (L400)',
};

/* ── API → Toolkit ─────────────────────────────────────────────────────── */

export function apiToToolkit(api: ApiAssessmentType): AuthoringAssessment {
  const values = api.schema?.values || {};

  return {
    id: api.id,
    title: api.title,
    description: api.description || '',
    status: api.status === 'active' ? 'published' : 'draft',
    version: api.schema?.version || 1,
    publishedVersion: ((api as unknown as Record<string, unknown>).publishedVersion as number) || 0,
    versionHistory: (((api as unknown as Record<string, unknown>).versionHistory) as AuthoringAssessment['versionHistory']) || [],
    created: api.created || new Date().toISOString(),
    lastModified: api.lastModified || new Date().toISOString(),
    sections: (api.sections || []).map(s => ({
      id: s.key,
      title: s.title,
      description: s.description || '',
      weight: s.weight || 0,
      questions: (s.questionKeys || [])
        .filter(qKey => values[qKey])
        .map(qKey => {
          const q = values[qKey];
          return {
            id: qKey,
            title: q.name || '',
            description: q.description || '',
            helpText: q.helpText || '',
            required: q.required !== false,
            rubricLevels: LEVEL_VALUES
              .map(v => {
                const level = q[`level_${v}` as keyof ApiQuestion] as ApiRubricLevel | undefined;
                if (!level) return null;
                return {
                  id: crypto.randomUUID(),
                  value: v,
                  label: LEVEL_LABELS[v] || `L${v}`,
                  description: level.description || '',
                  resources: (level.resources || []).map(r => ({ title: r.title || '', url: r.url || '' })),
                } satisfies AuthoringRubricLevel;
              })
              .filter((l): l is AuthoringRubricLevel => l !== null),
          };
        }),
    })),
  };
}

/* ── Toolkit → API ─────────────────────────────────────────────────────── */

export function toolkitToApi(assessment: AuthoringAssessment): Record<string, unknown> {
  const values: Record<string, ApiQuestion> = {};

  for (const section of assessment.sections) {
    for (const question of section.questions) {
      const apiQ: Record<string, unknown> = {
        name: question.title,
        description: question.description,
        helpText: question.helpText,
        required: question.required,
      };

      for (const level of question.rubricLevels) {
        const key = `level_${level.value}`;
        if ((LEVEL_VALUES as readonly number[]).includes(level.value)) {
          apiQ[key] = {
            value: level.value,
            description: level.description,
            suggestedActions: [],
            resources: level.resources.map(r => ({ title: r.title, url: r.url })),
          };
        }
      }

      values[question.id] = apiQ as ApiQuestion;
    }
  }

  return {
    title: assessment.title,
    description: assessment.description,
    sections: assessment.sections.map(s => ({
      key: s.id,
      title: s.title,
      description: s.description,
      weight: s.weight,
      questionKeys: s.questions.map(q => q.id),
    })),
    schema: {
      version: assessment.version,
      scoring: {
        scale: { min: 100, max: 400, divideBy: 1 },
        labels: SCORING_LABELS,
      },
      values,
    },
  };
}
