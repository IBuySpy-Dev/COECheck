import apiClient from './client';
import type { AssessmentType } from '@/types/assessment';

export const assessmentTypeApi = {
  getAll: () => apiClient.get<AssessmentType[]>('/api/assessment-types').then(r => r.data),

  getAvailable: () => apiClient.get<AssessmentType[]>('/api/assessment-types/available').then(r => r.data),

  getDefault: () => apiClient.get<AssessmentType>('/api/assessment-types/default').then(r => r.data),

  getById: (id: string) => apiClient.get<AssessmentType>(`/api/assessment-types/${id}`).then(r => r.data),

  create: (data: Partial<AssessmentType>) => apiClient.post<AssessmentType>('/api/assessment-types', data).then(r => r.data),

  update: (id: string, data: Partial<AssessmentType>) => apiClient.put<AssessmentType>(`/api/assessment-types/${id}`, data).then(r => r.data),

  setDefault: (id: string) => apiClient.put(`/api/assessment-types/${id}/set-default`).then(r => r.data),

  publish: (id: string) => apiClient.post(`/api/assessment-types/${id}/publish`).then(r => r.data),

  unpublish: (id: string) => apiClient.put(`/api/assessment-types/${id}`, { isActive: false, status: 'draft' }).then(r => r.data),

  delete: (id: string) => apiClient.delete(`/api/assessment-types/${id}`).then(r => r.data),
};
