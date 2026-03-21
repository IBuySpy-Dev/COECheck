import apiClient from './client';

// Types for user management
export interface ManagedUser {
  id: string;
  displayName: string;
  email: string;
  role: string;
  status: 'active' | 'inactive';
  firstLogin: string;
  lastLogin: string;
  created: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ActivityRecord {
  id: string;
  userId: string;
  action: string;
  details: Record<string, string>;
  timestamp: string;
  correlationId: string | null;
  ip: string | null;
}

export const adminUsersApi = {
  getUsers: (params?: { page?: number; pageSize?: number; search?: string }) =>
    apiClient.get<PaginatedResponse<ManagedUser>>('/api/admin/users', { params }).then(r => r.data),

  getUser: (id: string) =>
    apiClient.get<ManagedUser>(`/api/admin/users/${id}`).then(r => r.data),

  updateRole: (id: string, role: string) =>
    apiClient.put<ManagedUser>(`/api/admin/users/${id}/role`, { role }).then(r => r.data),

  updateStatus: (id: string, status: 'active' | 'inactive') =>
    apiClient.put<ManagedUser>(`/api/admin/users/${id}/status`, { status }).then(r => r.data),

  getActivity: (params?: { page?: number; pageSize?: number; userId?: string; action?: string; startDate?: string; endDate?: string }) =>
    apiClient.get<PaginatedResponse<ActivityRecord>>('/api/admin/activity', { params }).then(r => r.data),
};
