import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../src/api/client';
import { adminUsersApi } from '../../../src/api/admin-users';

vi.mock('../../../src/api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('adminUsersApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getUsers', () => {
    it('calls GET admin/users with params', async () => {
      const mockResponse = { items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 };
      (apiClient.get as any).mockResolvedValue({ data: mockResponse });

      const params = { page: 1, pageSize: 10, search: 'test' };
      const result = await adminUsersApi.getUsers(params);

      expect(apiClient.get).toHaveBeenCalledWith('admin/users', { params });
      expect(result).toEqual(mockResponse);
    });

    it('calls GET admin/users without params', async () => {
      (apiClient.get as any).mockResolvedValue({ data: { items: [] } });
      await adminUsersApi.getUsers();
      expect(apiClient.get).toHaveBeenCalledWith('admin/users', { params: undefined });
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: {} });
      await adminUsersApi.getUsers();
      const calledPath = (apiClient.get as any).mock.calls[0][0];
      expect(calledPath).not.toMatch(/^\//);
    });
  });

  describe('getUser', () => {
    it('calls GET admin/users/:id', async () => {
      const user = { id: 'u1', displayName: 'Test' };
      (apiClient.get as any).mockResolvedValue({ data: user });

      const result = await adminUsersApi.getUser('u1');

      expect(apiClient.get).toHaveBeenCalledWith('admin/users/u1');
      expect(result).toEqual(user);
    });
  });

  describe('updateRole', () => {
    it('calls PUT admin/users/:id/role with role payload', async () => {
      const user = { id: 'u1', role: 'admin' };
      (apiClient.put as any).mockResolvedValue({ data: user });

      const result = await adminUsersApi.updateRole('u1', 'admin');

      expect(apiClient.put).toHaveBeenCalledWith('admin/users/u1/role', { role: 'admin' });
      expect(result).toEqual(user);
    });
  });

  describe('updateStatus', () => {
    it('calls PUT admin/users/:id/status with status payload', async () => {
      const user = { id: 'u1', status: 'inactive' };
      (apiClient.put as any).mockResolvedValue({ data: user });

      const result = await adminUsersApi.updateStatus('u1', 'inactive');

      expect(apiClient.put).toHaveBeenCalledWith('admin/users/u1/status', { status: 'inactive' });
      expect(result).toEqual(user);
    });
  });

  describe('getActivity', () => {
    it('calls GET admin/activity with params', async () => {
      const mockResponse = { items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };
      (apiClient.get as any).mockResolvedValue({ data: mockResponse });

      const params = { page: 1, userId: 'u1' };
      const result = await adminUsersApi.getActivity(params);

      expect(apiClient.get).toHaveBeenCalledWith('admin/activity', { params });
      expect(result).toEqual(mockResponse);
    });

    it('propagates errors', async () => {
      (apiClient.get as any).mockRejectedValue(new Error('Unauthorized'));
      await expect(adminUsersApi.getActivity()).rejects.toThrow('Unauthorized');
    });
  });
});
