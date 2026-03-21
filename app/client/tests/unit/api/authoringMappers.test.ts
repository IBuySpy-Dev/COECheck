import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiToToolkit, toolkitToApi } from '../../../src/api/authoringMappers';
import type { AuthoringAssessment } from '../../../src/components/authoring/types';

// Mock crypto.randomUUID for deterministic tests
beforeEach(() => {
  let counter = 0;
  vi.stubGlobal('crypto', {
    randomUUID: () => `uuid-${++counter}`,
  });
});

describe('authoringMappers', () => {
  describe('apiToToolkit', () => {
    it('converts a full API response to toolkit format', () => {
      const apiData = {
        id: 'test-type',
        title: 'Test Assessment',
        description: 'A test',
        status: 'draft',
        created: '2024-01-01T00:00:00.000Z',
        lastModified: '2024-01-02T00:00:00.000Z',
        sections: [
          {
            key: 'section_one',
            title: 'Section One',
            description: 'First section',
            weight: 50,
            questionKeys: ['q1'],
          },
        ],
        schema: {
          version: 1,
          scoring: {
            scale: { min: 100, max: 400, divideBy: 1 },
            labels: { '100': 'L100', '200': 'L200', '300': 'L300', '400': 'L400' },
          },
          values: {
            q1: {
              name: 'Question One',
              description: 'First question',
              helpText: 'Some help',
              required: true,
              level_100: { value: 100, description: 'Basic', suggestedActions: [], resources: [] },
              level_200: { value: 200, description: 'Intermediate', suggestedActions: [], resources: [] },
              level_300: { value: 300, description: 'Advanced', suggestedActions: [], resources: [] },
              level_400: { value: 400, description: 'Expert', suggestedActions: [], resources: [] },
            },
          },
        },
      };

      const result = apiToToolkit(apiData);

      expect(result.id).toBe('test-type');
      expect(result.title).toBe('Test Assessment');
      expect(result.description).toBe('A test');
      expect(result.status).toBe('draft');
      expect(result.version).toBe(1);
      expect(result.created).toBe('2024-01-01T00:00:00.000Z');
      expect(result.lastModified).toBe('2024-01-02T00:00:00.000Z');

      expect(result.sections).toHaveLength(1);
      const section = result.sections[0];
      expect(section.id).toBe('section_one');
      expect(section.title).toBe('Section One');
      expect(section.weight).toBe(50);

      expect(section.questions).toHaveLength(1);
      const question = section.questions[0];
      expect(question.id).toBe('q1');
      expect(question.title).toBe('Question One');
      expect(question.description).toBe('First question');
      expect(question.helpText).toBe('Some help');
      expect(question.required).toBe(true);

      expect(question.rubricLevels).toHaveLength(4);
      expect(question.rubricLevels[0].value).toBe(100);
      expect(question.rubricLevels[0].label).toBe('L100');
      expect(question.rubricLevels[0].description).toBe('Basic');
      expect(question.rubricLevels[3].value).toBe(400);
      expect(question.rubricLevels[3].description).toBe('Expert');
    });

    it('maps active status to published', () => {
      const result = apiToToolkit({ id: 'x', title: 'X', status: 'active' });
      expect(result.status).toBe('published');
    });

    it('maps draft status to draft', () => {
      const result = apiToToolkit({ id: 'x', title: 'X', status: 'draft' });
      expect(result.status).toBe('draft');
    });

    it('handles missing sections gracefully', () => {
      const result = apiToToolkit({ id: 'x', title: 'X', status: 'draft' });
      expect(result.sections).toEqual([]);
    });

    it('handles missing schema gracefully', () => {
      const result = apiToToolkit({
        id: 'x',
        title: 'X',
        status: 'draft',
        sections: [{ key: 'sec', title: 'Sec', description: '', questionKeys: ['q1'] }],
      });
      expect(result.sections[0].questions).toEqual([]);
    });

    it('preserves resources from rubric levels', () => {
      const result = apiToToolkit({
        id: 'x',
        title: 'X',
        status: 'draft',
        sections: [{ key: 'sec', title: 'Sec', description: '', questionKeys: ['q1'] }],
        schema: {
          version: 1,
          values: {
            q1: {
              name: 'Q1',
              description: '',
              level_100: {
                value: 100,
                description: 'L100',
                resources: [{ title: 'Doc', url: 'https://example.com' }],
              },
            },
          },
        },
      });
      expect(result.sections[0].questions[0].rubricLevels[0].resources).toEqual([
        { title: 'Doc', url: 'https://example.com' },
      ]);
    });
  });

  describe('toolkitToApi', () => {
    const baseAssessment: AuthoringAssessment = {
      id: 'test-type',
      title: 'Test Assessment',
      description: 'A test',
      status: 'draft',
      version: 1,
      created: '2024-01-01T00:00:00.000Z',
      lastModified: '2024-01-02T00:00:00.000Z',
      sections: [
        {
          id: 'section_one',
          title: 'Section One',
          description: 'First section',
          weight: 50,
          questions: [
            {
              id: 'q1',
              title: 'Question One',
              description: 'First question',
              helpText: 'Some help',
              required: true,
              rubricLevels: [
                { id: 'l1', value: 100, label: 'L100', description: 'Basic', resources: [] },
                { id: 'l2', value: 200, label: 'L200', description: 'Intermediate', resources: [] },
                { id: 'l3', value: 300, label: 'L300', description: 'Advanced', resources: [] },
                { id: 'l4', value: 400, label: 'L400', description: 'Expert', resources: [{ title: 'Doc', url: 'https://example.com' }] },
              ],
            },
          ],
        },
      ],
    };

    it('converts toolkit format to API format', () => {
      const result = toolkitToApi(baseAssessment) as Record<string, unknown>;

      expect(result.title).toBe('Test Assessment');
      expect(result.description).toBe('A test');

      const sections = result.sections as Array<{ key: string; title: string; weight: number; questionKeys: string[] }>;
      expect(sections).toHaveLength(1);
      expect(sections[0].key).toBe('section_one');
      expect(sections[0].title).toBe('Section One');
      expect(sections[0].weight).toBe(50);
      expect(sections[0].questionKeys).toEqual(['q1']);

      const schema = result.schema as { values: Record<string, { name: string; description: string; level_100?: unknown; level_400?: { resources?: unknown[] } }> };
      expect(schema.values.q1).toBeDefined();
      expect(schema.values.q1.name).toBe('Question One');
      expect(schema.values.q1.description).toBe('First question');
      expect(schema.values.q1.level_100).toBeDefined();
      expect(schema.values.q1.level_400?.resources).toEqual([{ title: 'Doc', url: 'https://example.com' }]);
    });

    it('maps section id to key', () => {
      const result = toolkitToApi(baseAssessment) as Record<string, unknown>;
      const sections = result.sections as Array<{ key: string }>;
      expect(sections[0].key).toBe('section_one');
    });

    it('maps question title to name in schema', () => {
      const result = toolkitToApi(baseAssessment) as Record<string, unknown>;
      const schema = result.schema as { values: Record<string, { name: string }> };
      expect(schema.values.q1.name).toBe('Question One');
    });

    it('handles empty assessment', () => {
      const empty: AuthoringAssessment = {
        id: '',
        title: 'Empty',
        description: '',
        status: 'draft',
        version: 1,
        created: '2024-01-01T00:00:00.000Z',
        lastModified: '2024-01-01T00:00:00.000Z',
        sections: [],
      };
      const result = toolkitToApi(empty) as Record<string, unknown>;
      expect(result.title).toBe('Empty');
      expect(result.sections).toEqual([]);
      const schema = result.schema as { values: Record<string, unknown> };
      expect(Object.keys(schema.values)).toHaveLength(0);
    });
  });

  describe('round-trip', () => {
    it('preserves data through apiToToolkit -> toolkitToApi', () => {
      const apiData = {
        id: 'round-trip',
        title: 'Round Trip',
        description: 'Testing round trip',
        status: 'draft',
        sections: [
          {
            key: 'sec1',
            title: 'Section 1',
            description: 'Desc',
            weight: 100,
            questionKeys: ['q1'],
          },
        ],
        schema: {
          version: 1,
          scoring: {
            scale: { min: 100, max: 400, divideBy: 1 },
            labels: {},
          },
          values: {
            q1: {
              name: 'Q1',
              description: 'Question 1',
              helpText: 'Help',
              required: true,
              level_100: { value: 100, description: 'L100 desc', suggestedActions: [], resources: [] },
              level_200: { value: 200, description: 'L200 desc', suggestedActions: [], resources: [] },
              level_300: { value: 300, description: 'L300 desc', suggestedActions: [], resources: [] },
              level_400: { value: 400, description: 'L400 desc', suggestedActions: [], resources: [] },
            },
          },
        },
      };

      const toolkit = apiToToolkit(apiData);
      const backToApi = toolkitToApi(toolkit) as Record<string, unknown>;

      expect(backToApi.title).toBe('Round Trip');
      expect(backToApi.description).toBe('Testing round trip');

      const sections = backToApi.sections as Array<{ key: string; weight: number; questionKeys: string[] }>;
      expect(sections[0].key).toBe('sec1');
      expect(sections[0].weight).toBe(100);
      expect(sections[0].questionKeys).toEqual(['q1']);

      const schema = backToApi.schema as { values: Record<string, { name: string; level_100: { description: string } }> };
      expect(schema.values.q1.name).toBe('Q1');
      expect(schema.values.q1.level_100.description).toBe('L100 desc');
    });
  });
});
