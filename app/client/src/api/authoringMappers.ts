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

/* ── V1 → V2 client-side fallback ─────────────────────────────────────── */

const V1_LEVEL_MAP: Record<number, number> = { 1: 100, 2: 200, 3: 300, 4: 400 };

interface V1LevelEntry {
  value: number;
  title?: string;
  suggested?: Array<{ title: string } | string>;
  resources?: Array<{ title: string; url: string }>;
}

/**
 * Detect V1 nested schema: values[sectionKey][questionKey] = [ {value, title, ...}, ... ]
 */
function isV1Nested(values: Record<string, unknown>): boolean {
  for (const val of Object.values(values)) {
    if (typeof val !== 'object' || val === null || Array.isArray(val)) continue;
    const obj = val as Record<string, unknown>;
    if ('level_100' in obj || 'name' in obj) continue;
    for (const subVal of Object.values(obj)) {
      if (Array.isArray(subVal) && subVal.length > 0 && typeof (subVal[0] as Record<string, unknown>)?.value === 'number') {
        return true;
      }
    }
  }
  return false;
}

/**
 * Flatten V1 nested values to V2 flat format, also returns questionKeys per section.
 */
function flattenV1Values(values: Record<string, unknown>): {
  flat: Record<string, ApiQuestion>;
  questionKeysBySection: Record<string, string[]>;
} {
  const flat: Record<string, ApiQuestion> = {};
  const questionKeysBySection: Record<string, string[]> = {};

  for (const [sectionKey, sectionData] of Object.entries(values)) {
    if (typeof sectionData !== 'object' || sectionData === null || Array.isArray(sectionData)) continue;
    const section = sectionData as Record<string, unknown>;
    if ('level_100' in section || 'name' in section) continue;

    const flatSectionKey = sectionKey.replace(/ /g, '_');
    const keys: string[] = [];

    for (const [questionKey, levels] of Object.entries(section)) {
      if (!Array.isArray(levels)) continue;
      const flatId = `${flatSectionKey}_${questionKey}`;
      keys.push(flatId);

      const apiQ: Record<string, unknown> = {
        name: questionKey.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()),
        description: '',
        helpText: '',
        required: true,
      };

      for (const levelObj of levels as V1LevelEntry[]) {
        const newVal = V1_LEVEL_MAP[levelObj.value] ?? levelObj.value * 100;
        apiQ[`level_${newVal}`] = {
          value: newVal,
          description: levelObj.title || '',
          suggestedActions: (levelObj.suggested || []).map((s) =>
            typeof s === 'string' ? s : s.title,
          ),
          resources: (levelObj.resources || []).map((r) => ({ title: r.title || '', url: r.url || '' })),
        };
      }

      flat[flatId] = apiQ as unknown as ApiQuestion;
    }
    questionKeysBySection[sectionKey] = keys;
  }

  return { flat, questionKeysBySection };
}

/* ── API → Toolkit ─────────────────────────────────────────────────────── */

export function apiToToolkit(api: ApiAssessmentType): AuthoringAssessment {
  let values: Record<string, ApiQuestion> = (api.schema?.values || {}) as Record<string, ApiQuestion>;
  let sectionKeyMap: Record<string, string[]> | undefined;

  // Fallback: if schema values look like V1 nested format, flatten on the fly
  if (Object.keys(values).length > 0 && isV1Nested(values as unknown as Record<string, unknown>)) {
    const { flat, questionKeysBySection } = flattenV1Values(values as unknown as Record<string, unknown>);
    values = flat;
    sectionKeyMap = questionKeysBySection;
  }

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
    sections: (api.sections || []).map(s => {
      // Use sectionKeyMap if we flattened V1, otherwise use existing questionKeys
      const questionKeys = sectionKeyMap?.[s.key] ?? s.questionKeys ?? [];
      return {
        id: s.key,
        title: s.title,
        description: s.description || '',
        weight: s.weight || 0,
        questions: questionKeys
          .filter(qKey => qKey in values)
          .map(qKey => {
            const q = values[qKey]!;
            const rubricLevels: AuthoringRubricLevel[] = [];
            for (const v of LEVEL_VALUES) {
              const level = q[`level_${v}` as keyof ApiQuestion] as ApiRubricLevel | undefined;
              if (level) {
                rubricLevels.push({
                  id: crypto.randomUUID(),
                  value: v,
                  label: LEVEL_LABELS[v] || `L${v}`,
                  description: level.description || '',
                  resources: (level.resources || []).map(r => ({ title: r.title || '', url: r.url || '' })),
                });
              }
            }
            return {
              id: qKey,
              title: q.name || '',
              description: q.description || '',
              helpText: q.helpText || '',
              required: q.required !== false,
              rubricLevels,
            };
          }),
      };
    }),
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

      values[question.id] = apiQ as unknown as ApiQuestion;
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
