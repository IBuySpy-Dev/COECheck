import apiClient from './client';
import type { UserInfo, EnvironmentConfig } from '@/types/user';

export const userApi = {
  getEnvironment: () => apiClient.get<EnvironmentConfig>('/environment').then(r => r.data),

  getCurrentUser: () => apiClient.get<UserInfo>('/user').then(r => r.data),

  getUserObo: () => apiClient.get('/user-obo/').then(r => r.data),

  getUserPhoto: () => apiClient.get('/user-obo/photo', { responseType: 'blob' }).then(r => r.data),

  // Development-only endpoints
  getDevUsers: () => apiClient.get('/dev/users').then(r => r.data),

  switchDevUser: (userId: string) => apiClient.post('/dev/switch-user', { userId }).then(r => r.data),

  getHealth: () => apiClient.get('/health').then(r => r.data),
};
