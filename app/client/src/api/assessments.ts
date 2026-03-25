import apiClient from './client';
import type { Assessment, AssessmentInstance, AssessmentSummary } from '@/types/assessment';

export const assessmentApi = {
  getAll: () => apiClient.get<Assessment[]>('assessments').then(r => r.data),

  getMy: (upn: string) => apiClient.post<Assessment[]>('assessments/my', { upn }).then(r => r.data),

  getById: (id: string) => apiClient.get<Assessment>(`assessments/${id}`).then(r => r.data),

  create: (data: Partial<Assessment>) => apiClient.post<Assessment>('assessments', data).then(r => r.data),

  update: (id: string, data: Partial<Assessment>) =>
    apiClient.put<Assessment>(`assessments/${id}`, data).then(r => r.data),

  updateStatus: (id: string, status: string) =>
    apiClient.put<Assessment>(`assessments/${id}/status`, { status }).then(r => r.data),

  saveResponses: (id: string, sections: Record<string, { title?: string; scores: Record<string, number> }>) =>
    apiClient.put<Assessment>(`assessments/${id}/responses`, { sections }).then(r => r.data),

  getSummary: (id: string) =>
    apiClient.get<AssessmentSummary>(`assessments/${id}/summary`).then(r => r.data),

  duplicate: (id: string) =>
    apiClient.post<Assessment>(`assessments/${id}/duplicate`).then(r => r.data),

  unlockForEdit: (id: string) =>
    apiClient.put<Assessment>(`assessments/${id}/unlock`).then(r => r.data),

  delete: (id: string) => apiClient.delete(`assessments/${id}`).then(r => r.data),
};

export const assessmentInstanceApi = {
  getAll: (params?: { status?: string; assessmentTypeId?: string }) =>
    apiClient.get<AssessmentInstance[]>('assessment-instances', { params }).then(r => r.data),

  getById: (id: string) => apiClient.get<AssessmentInstance>(`assessment-instances/${id}`).then(r => r.data),

  create: (data: Partial<AssessmentInstance>) =>
    apiClient.post<AssessmentInstance>('assessment-instances', data).then(r => r.data),

  update: (id: string, data: Partial<AssessmentInstance>) =>
    apiClient.put<AssessmentInstance>(`assessment-instances/${id}`, data).then(r => r.data),

  delete: (id: string) => apiClient.delete(`assessment-instances/${id}`).then(r => r.data),

  submit: (id: string) => apiClient.post(`assessment-instances/${id}/submit`).then(r => r.data),
};
