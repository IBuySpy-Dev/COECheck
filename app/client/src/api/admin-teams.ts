import apiClient from './client';

export interface TeamMember {
  userId: string;
  displayName: string;
  email: string;
  joinedAt: string;
}

export interface Team {
  id: string;
  name: string;
  description: string;
  members: TeamMember[];
  memberCount?: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamSummary {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export const adminTeamsApi = {
  getTeams: () =>
    apiClient.get<TeamSummary[]>('admin/teams').then(r => r.data),

  getTeam: (id: string) =>
    apiClient.get<Team>(`admin/teams/${id}`).then(r => r.data),

  createTeam: (data: { name: string; description?: string }) =>
    apiClient.post<Team>('admin/teams', data).then(r => r.data),

  updateTeam: (id: string, data: { name?: string; description?: string }) =>
    apiClient.put<Team>(`admin/teams/${id}`, data).then(r => r.data),

  deleteTeam: (id: string) =>
    apiClient.delete<{ success: boolean }>(`admin/teams/${id}`).then(r => r.data),

  addMember: (teamId: string, userId: string) =>
    apiClient.post<TeamMember>(`admin/teams/${teamId}/members`, { userId }).then(r => r.data),

  removeMember: (teamId: string, userId: string) =>
    apiClient.delete<{ success: boolean }>(`admin/teams/${teamId}/members/${userId}`).then(r => r.data),
};
