export type AppRole =
  | 'Platform.Admin'
  | 'Assessment.Admin'
  | 'Assessment.Author'
  | 'Assessment.Contributor'
  | 'Assessment.Reader';

export interface UserInfo {
  profile: {
    name: string;
    email: string;
    upn: string;
  };
  roles: AppRole[];
}

export interface RbacPermissions {
  canViewAssessment: boolean;
  canCreateAssessment: boolean;
  canEditAssessment: boolean;
  canDeleteAssessment: boolean;
  canExportData: boolean;
  canManageUsers: boolean;
  canAuthorTypes: boolean;
  canManagePlatform: boolean;
  privilegeLevel: 'platform-admin' | 'admin' | 'author' | 'contributor' | 'reader';
  isInitialized: boolean;
}

export interface EnvironmentConfig {
  aad_client_id: string;
  aad_tenant_id: string;
  appinsights_instrumentationkey: string;
  version: string;
  api_url: string;
  env: 'development' | 'production' | 'production-local';
  timestamp: string;
  msal_ready: boolean;
  auth_method: 'mock' | 'azure_ad';
}
