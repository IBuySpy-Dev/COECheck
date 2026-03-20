import apiClient from './client';
import type { UserInfo, EnvironmentConfig } from '@/types/user';

export const userApi = {
  getEnvironment: () => apiClient.get<EnvironmentConfig>('/api/environment').then(r => r.data),

  getCurrentUser: () => apiClient.get<UserInfo>('/api/user').then(r => r.data),

  getUserObo: () => apiClient.get('/api/user-obo/').then(r => r.data),

  getUserPhoto: () => apiClient.get('/api/user-obo/photo', { responseType: 'blob' }).then(r => r.data),

  // Development-only endpoints
  getDevUsers: () => apiClient.get('/api/dev/users').then(r => r.data),

  switchDevUser: (userId: string) => apiClient.post('/api/dev/switch-user', { userId }).then(r => r.data),

  getHealth: () => apiClient.get('/health').then(r => r.data),
};
