import apiClient from './client';

export interface GroupRoleMapping {
  groupId: string;
  groupName: string;
  role: string;
  description?: string;
}

export interface GroupMappingSettings {
  enabled: boolean;
  source: 'groups' | 'direct';
  fallbackToDirectRoles: boolean;
}

export interface GroupMappingsResponse {
  mappings: GroupRoleMapping[];
  settings: GroupMappingSettings;
}

export const groupMappingsApi = {
  getAll: () =>
    apiClient.get<GroupMappingsResponse>('admin/group-mappings').then(r => r.data),

  create: (mapping: GroupRoleMapping) =>
    apiClient.post<GroupRoleMapping>('admin/group-mappings', mapping).then(r => r.data),

  update: (groupId: string, mapping: Partial<GroupRoleMapping>) =>
    apiClient.put<GroupRoleMapping>(`admin/group-mappings/${groupId}`, mapping).then(r => r.data),

  remove: (groupId: string) =>
    apiClient.delete(`admin/group-mappings/${groupId}`),

  getSettings: () =>
    apiClient.get<GroupMappingSettings>('admin/group-mappings/settings').then(r => r.data),

  updateSettings: (settings: GroupMappingSettings) =>
    apiClient.put<GroupMappingSettings>('admin/group-mappings/settings', settings).then(r => r.data),
};
