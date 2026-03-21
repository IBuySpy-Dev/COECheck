import apiClient from './client';
import type { AssessmentSchema } from '@/types/assessment';

export const schemaApi = {
  getLatest: () => apiClient.get<AssessmentSchema>('/schema').then(r => r.data),

  getByType: (assessmentType: string) =>
    apiClient.get<AssessmentSchema>(`/schema/${assessmentType}`).then(r => r.data),
};
