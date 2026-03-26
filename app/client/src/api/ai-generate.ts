import apiClient from './client';

export interface GenerateOptions {
  sectionCount?: number;
  questionsPerSection?: number;
  rubricLevels?: number;
}

export interface RubricLevel {
  level: number;
  label: string;
  description: string;
}

export interface Question {
  id: string;
  key: string;
  text: string;
  description: string;
  weight: number;
  rubricLevels: RubricLevel[];
}

export interface Section {
  id: string;
  key: string;
  title: string;
  description: string;
  weight: number;
  questions: Question[];
}

export interface GeneratedAssessment {
  id: string;
  typeKey: string;
  title: string;
  name: string;
  description: string;
  status: string;
  version: string;
  isActive: boolean;
  isDefault: boolean;
  metadata: Record<string, unknown>;
  settings: Record<string, unknown>;
  sections: Section[];
  schemaDefinition: { sections: Section[] };
}

export interface GenerateResponse {
  assessment: GeneratedAssessment;
  generationTime: number;
  tokensUsed: number;
  model: string;
  theme: string;
}

export const aiGenerateApi = {
  generate: (prompt: string, options?: GenerateOptions): Promise<GenerateResponse> =>
    apiClient.post<GenerateResponse>('ai/generate', { prompt, options }).then(r => r.data),
};
