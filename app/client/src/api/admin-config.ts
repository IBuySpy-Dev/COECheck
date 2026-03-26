import apiClient from './client';

export interface DisplayConfig {
  appName: string;
  tagline: string;
  logoUrl: string;
  primaryColor: string;
  defaultViewMode: string;
}

export interface FeaturesConfig {
  enableAIAssistant: boolean;
  enableGroupAssessments: boolean;
  enableExport: boolean;
  enablePrintPreview: boolean;
  maxAssessmentsPerUser: number;
}

export interface AssessmentConfig {
  defaultLevelDisplay: string;
  showScoreNumbers: boolean;
  allowSelfAssessment: boolean;
  requireApproval: boolean;
  allowEditCompleted: boolean;
}

export interface SystemConfig {
  display: DisplayConfig;
  features: FeaturesConfig;
  assessment: AssessmentConfig;
}

export interface ConfigUpdateResponse {
  message: string;
  config: SystemConfig;
}

export interface SectionUpdateResponse {
  message: string;
  section: Record<string, unknown>;
}

export const adminConfigApi = {
  getConfig: () =>
    apiClient.get<SystemConfig>('admin/config').then(r => r.data),

  updateConfig: (config: Partial<SystemConfig>) =>
    apiClient.put<ConfigUpdateResponse>('admin/config', config).then(r => r.data),

  getSection: <T = Record<string, unknown>>(section: string) =>
    apiClient.get<T>(`admin/config/${section}`).then(r => r.data),

  updateSection: (section: string, data: Record<string, unknown>) =>
    apiClient.put<SectionUpdateResponse>(`admin/config/${section}`, data).then(r => r.data),
};
