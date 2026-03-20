import apiClient from './client';
import type { AssessmentSchema } from '@/types/assessment';

export const schemaApi = {
  getLatest: () => apiClient.get<AssessmentSchema>('/api/schema').then(r => r.data),

  getByType: (assessmentType: string) =>
    apiClient.get<AssessmentSchema>(`/api/schema/${assessmentType}`).then(r => r.data),
};
