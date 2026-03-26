import apiClient from './client';
import type { AssessmentType } from '@/types/assessment';

export const assessmentTypeApi = {
  getAll: () => apiClient.get<AssessmentType[]>('assessment-types').then(r => r.data),

  getAvailable: () => apiClient.get<AssessmentType[]>('assessment-types/available').then(r => r.data),

  getDefault: () => apiClient.get<AssessmentType>('assessment-types/default').then(r => r.data),

  getById: (id: string) => apiClient.get<AssessmentType>(`assessment-types/${id}`).then(r => r.data),

  create: (data: Partial<AssessmentType>) => apiClient.post<AssessmentType>('assessment-types', data).then(r => r.data),

  update: (id: string, data: Partial<AssessmentType>) => apiClient.put<AssessmentType>(`assessment-types/${id}`, data).then(r => r.data),

  setDefault: (id: string) => apiClient.put(`assessment-types/${id}/set-default`).then(r => r.data),

  publish: (id: string) => apiClient.post(`assessment-types/${id}/publish`).then(r => r.data),

  unpublish: (id: string) => apiClient.put(`assessment-types/${id}`, { isActive: false, status: 'draft' }).then(r => r.data),

  delete: (id: string) => apiClient.delete(`assessment-types/${id}`).then(r => r.data),

  exportType: (typeKey: string) =>
    apiClient.get(`assessment-types/${typeKey}/export`).then(r => r.data),

  importType: (data: Record<string, unknown>) =>
    apiClient.post<{ message: string; assessmentType: AssessmentType }>('assessment-types/import', data).then(r => r.data),
};

// Admin authoring API for full assessment type editing (sections, questions, rubric levels)
export const assessmentTypeAuthoringApi = {
  create: (data: Record<string, unknown>) =>
    apiClient.post('admin/assessment-types', data).then(r => r.data),

  update: (id: string, data: Record<string, unknown>) =>
    apiClient.put(`admin/assessment-types/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    apiClient.delete(`admin/assessment-types/${id}`).then(r => r.data),

  publish: (id: string, changeNotes?: string) =>
    apiClient.post(`admin/assessment-types/${id}/publish`, { changeNotes }).then(r => r.data),

  getDraft: (id: string) =>
    apiClient.get(`admin/assessment-types/${id}/draft`).then(r => r.data),

  getVersionHistory: (id: string) =>
    apiClient.get(`admin/assessment-types/${id}/versions`).then(r => r.data),

  getVersion: (id: string, version: number) =>
    apiClient.get(`admin/assessment-types/${id}/versions/${version}`).then(r => r.data),

  rollback: (id: string, version: number) =>
    apiClient.post(`admin/assessment-types/${id}/rollback/${version}`).then(r => r.data),

  compareVersions: (id: string, v1: number, v2: number) =>
    Promise.all([
      apiClient.get(`admin/assessment-types/${id}/versions/${v1}`).then(r => r.data),
      apiClient.get(`admin/assessment-types/${id}/versions/${v2}`).then(r => r.data),
    ]),

  addSection: (id: string, data: Record<string, unknown>) =>
    apiClient.post(`admin/assessment-types/${id}/sections`, data).then(r => r.data),

  updateSection: (id: string, sectionId: string, data: Record<string, unknown>) =>
    apiClient.put(`admin/assessment-types/${id}/sections/${sectionId}`, data).then(r => r.data),

  deleteSection: (id: string, sectionId: string) =>
    apiClient.delete(`admin/assessment-types/${id}/sections/${sectionId}`).then(r => r.data),

  addQuestion: (id: string, sectionId: string, data: Record<string, unknown>) =>
    apiClient.post(`admin/assessment-types/${id}/sections/${sectionId}/questions`, data).then(r => r.data),

  updateQuestion: (id: string, sectionId: string, qId: string, data: Record<string, unknown>) =>
    apiClient.put(`admin/assessment-types/${id}/sections/${sectionId}/questions/${qId}`, data).then(r => r.data),

  deleteQuestion: (id: string, sectionId: string, qId: string) =>
    apiClient.delete(`admin/assessment-types/${id}/sections/${sectionId}/questions/${qId}`).then(r => r.data),
};
