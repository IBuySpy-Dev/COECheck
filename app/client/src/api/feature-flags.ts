import apiClient from './client';

export interface FeatureFlag {
  name: string;
  enabled: boolean;
  status: 'ga' | 'preview' | 'experimental' | 'hidden';
  label: string;
}

export interface FeatureFlagConfig {
  flags: Record<string, {
    enabled: boolean;
    status: string;
    label: string;
    updatedAt?: string;
  }>;
}

export interface FlagUpdateResponse {
  message: string;
  flag: FeatureFlag & { updatedAt?: string };
}

export const featureFlagApi = {
  getFlags: () =>
    apiClient.get<FeatureFlag[]>('flags').then(r => r.data),

  getAdminFlags: () =>
    apiClient.get<FeatureFlagConfig>('admin/flags').then(r => r.data),

  updateFlag: (flagId: string, data: Partial<{ enabled: boolean; status: string; label: string }>) =>
    apiClient.put<FlagUpdateResponse>(`admin/flags/${flagId}`, data).then(r => r.data),
};
