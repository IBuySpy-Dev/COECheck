import apiClient from './client';
import type { Assessment, AssessmentInstance } from '@/types/assessment';

export const assessmentApi = {
  getAll: () => apiClient.get<Assessment[]>('/api/assessments').then(r => r.data),

  getMy: (upn: string) => apiClient.post<Assessment[]>('/api/assessments/my', { upn }).then(r => r.data),

  getById: (id: string) => apiClient.get<Assessment>(`/api/assessments/${id}`).then(r => r.data),

  create: (data: Partial<Assessment>) => apiClient.post<Assessment>('/api/assessments', data).then(r => r.data),

  delete: (id: string) => apiClient.delete(`/api/assessments/${id}`).then(r => r.data),
};

export const assessmentInstanceApi = {
  getAll: (params?: { status?: string; assessmentTypeId?: string }) =>
    apiClient.get<AssessmentInstance[]>('/api/assessment-instances', { params }).then(r => r.data),

  getById: (id: string) => apiClient.get<AssessmentInstance>(`/api/assessment-instances/${id}`).then(r => r.data),

  create: (data: Partial<AssessmentInstance>) =>
    apiClient.post<AssessmentInstance>('/api/assessment-instances', data).then(r => r.data),

  update: (id: string, data: Partial<AssessmentInstance>) =>
    apiClient.put<AssessmentInstance>(`/api/assessment-instances/${id}`, data).then(r => r.data),

  delete: (id: string) => apiClient.delete(`/api/assessment-instances/${id}`).then(r => r.data),

  submit: (id: string) => apiClient.post(`/api/assessment-instances/${id}/submit`).then(r => r.data),
};
