import apiClient from './client';

export type DegradeMode = 'hide' | 'disable' | 'readonly' | 'fallback' | 'hard-block';

export interface FeatureFlag {
  name: string;
  enabled: boolean;
  status: 'ga' | 'preview' | 'experimental' | 'hidden' | string;
  label: string;
  degradeMode?: DegradeMode;
  core?: boolean;
}

export interface FeatureFlagConfig {
  flags: Record<string, {
    enabled: boolean;
    status: string;
    label: string;
    degradeMode?: DegradeMode;
    core?: boolean;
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
    apiClient.get<FeatureFlagConfig>('flags/admin').then(r => r.data),

  updateFlag: (flagId: string, data: Partial<{ enabled: boolean; status: string; label: string; degradeMode: DegradeMode }>) =>
    apiClient.put<FlagUpdateResponse>(`flags/admin/${flagId}`, data).then(r => r.data),
};
