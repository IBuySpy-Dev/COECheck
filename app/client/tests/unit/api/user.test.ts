import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../src/api/client';
import { userApi } from '../../../src/api/user';

vi.mock('../../../src/api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('userApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getEnvironment', () => {
    it('calls GET environment and returns data', async () => {
      const mockEnv = { authMode: 'aad', version: '1.0' };
      (apiClient.get as any).mockResolvedValue({ data: mockEnv });

      const result = await userApi.getEnvironment();

      expect(apiClient.get).toHaveBeenCalledWith('environment');
      expect(result).toEqual(mockEnv);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: {} });
      await userApi.getEnvironment();
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });
  });

  describe('getCurrentUser', () => {
    it('calls GET user', async () => {
      const mockUser = { id: 'u1', displayName: 'Test User' };
      (apiClient.get as any).mockResolvedValue({ data: mockUser });

      const result = await userApi.getCurrentUser();

      expect(apiClient.get).toHaveBeenCalledWith('user');
      expect(result).toEqual(mockUser);
    });
  });

  describe('getUserObo', () => {
    it('calls GET user-obo/', async () => {
      const mockData = { name: 'OBO User' };
      (apiClient.get as any).mockResolvedValue({ data: mockData });

      const result = await userApi.getUserObo();

      expect(apiClient.get).toHaveBeenCalledWith('user-obo/');
      expect(result).toEqual(mockData);
    });
  });

  describe('getUserPhoto', () => {
    it('calls GET user-obo/photo with blob responseType', async () => {
      const mockBlob = new Blob(['photo']);
      (apiClient.get as any).mockResolvedValue({ data: mockBlob });

      const result = await userApi.getUserPhoto();

      expect(apiClient.get).toHaveBeenCalledWith('user-obo/photo', { responseType: 'blob' });
      expect(result).toEqual(mockBlob);
    });
  });

  describe('getDevUsers', () => {
    it('calls GET dev/users', async () => {
      const mockUsers = [{ id: 'dev1' }];
      (apiClient.get as any).mockResolvedValue({ data: mockUsers });

      const result = await userApi.getDevUsers();

      expect(apiClient.get).toHaveBeenCalledWith('dev/users');
      expect(result).toEqual(mockUsers);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: [] });
      await userApi.getDevUsers();
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });
  });

  describe('switchDevUser', () => {
    it('calls POST dev/switch-user with userId', async () => {
      const mockResponse = { message: 'switched' };
      (apiClient.post as any).mockResolvedValue({ data: mockResponse });

      const result = await userApi.switchDevUser('dev2');

      expect(apiClient.post).toHaveBeenCalledWith('dev/switch-user', { userId: 'dev2' });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getHealth', () => {
    it('calls GET health', async () => {
      const mockHealth = { status: 'ok' };
      (apiClient.get as any).mockResolvedValue({ data: mockHealth });

      const result = await userApi.getHealth();

      expect(apiClient.get).toHaveBeenCalledWith('health');
      expect(result).toEqual(mockHealth);
    });

    it('propagates errors', async () => {
      (apiClient.get as any).mockRejectedValue(new Error('Service unavailable'));
      await expect(userApi.getHealth()).rejects.toThrow('Service unavailable');
    });
  });
});
