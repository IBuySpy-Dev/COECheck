import apiClient from './client';

export interface GroupMember {
  userId: string;
  displayName: string;
  email: string;
  invitedAt: string;
  status: 'invited' | 'in_progress' | 'completed';
  assessmentId: string | null;
  completedAt: string | null;
  score: number | null;
}

export interface GroupMetrics {
  totalMembers: number;
  completedCount: number;
  inProgressCount: number;
  invitedCount: number;
  completionRate: number;
  averageScore: number | null;
  scoreDistribution: {
    low: number;
    medium: number;
    high: number;
    excellent: number;
  };
}

export interface AssessmentGroup {
  id: string;
  name: string;
  description: string;
  assessmentTypeKey: string;
  dueDate: string | null;
  members: GroupMember[];
  metrics: GroupMetrics;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssessmentGroupSummary {
  id: string;
  name: string;
  description: string;
  assessmentTypeKey: string;
  dueDate: string | null;
  memberCount: number;
  metrics: GroupMetrics;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface InviteResult {
  added: GroupMember[];
  skipped: string[];
}

export const groupCoordinatorApi = {
  getGroups: () =>
    apiClient.get<AssessmentGroupSummary[]>('groups').then(r => r.data),

  getGroup: (id: string) =>
    apiClient.get<AssessmentGroup>(`groups/${id}`).then(r => r.data),

  createGroup: (data: { name: string; description?: string; assessmentTypeKey: string; dueDate?: string }) =>
    apiClient.post<AssessmentGroup>('groups', data).then(r => r.data),

  updateGroup: (id: string, data: { name?: string; description?: string; dueDate?: string | null }) =>
    apiClient.put<AssessmentGroup>(`groups/${id}`, data).then(r => r.data),

  deleteGroup: (id: string) =>
    apiClient.delete<{ success: boolean }>(`groups/${id}`).then(r => r.data),

  inviteMembers: (id: string, emails: string[]) =>
    apiClient.post<InviteResult>(`groups/${id}/invite`, { emails }).then(r => r.data),

  removeMember: (groupId: string, userId: string) =>
    apiClient.delete<{ success: boolean }>(`groups/${groupId}/members/${userId}`).then(r => r.data),

  getMetrics: (id: string) =>
    apiClient.get<GroupMetrics>(`groups/${id}/metrics`).then(r => r.data),
};
