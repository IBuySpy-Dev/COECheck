import apiClient from './client';

export interface CollectionStatus {
  count: number;
  error?: string;
}

export interface DatabaseStatus {
  mode: string;
  collections: Record<string, CollectionStatus>;
  discoveredTypes: string[];
}

export interface SeedSummary {
  uiDefinitions: number;
  schemas: number;
  assessmentTypes: number;
  mode: string;
}

export interface SeedResponse {
  message: string;
  summary: SeedSummary;
}

export const adminApi = {
  getDatabaseStatus: () =>
    apiClient.get<DatabaseStatus>('/api/admin/database-status').then(r => r.data),

  seedAll: (options?: { type?: string; dryRun?: boolean }) =>
    apiClient.post<SeedResponse>('/api/admin/seed', options).then(r => r.data),

  seedAssessmentTypes: (options?: { type?: string; dryRun?: boolean }) =>
    apiClient.post<SeedResponse>('/api/admin/seed/assessment-types', options).then(r => r.data),

  seedUIDefinitions: (options?: { type?: string; dryRun?: boolean }) =>
    apiClient.post<SeedResponse>('/api/admin/seed/ui-definitions', options).then(r => r.data),

  resetDefaults: () =>
    apiClient.post<SeedResponse>('/api/admin/reset-defaults').then(r => r.data),
};
