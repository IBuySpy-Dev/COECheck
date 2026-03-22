import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../src/api/client';
import { groupMappingsApi } from '../../../src/api/group-mappings';

vi.mock('../../../src/api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('groupMappingsApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getAll', () => {
    it('calls GET admin/group-mappings and returns data', async () => {
      const mockResponse = { mappings: [], settings: { enabled: true } };
      (apiClient.get as any).mockResolvedValue({ data: mockResponse });

      const result = await groupMappingsApi.getAll();

      expect(apiClient.get).toHaveBeenCalledWith('admin/group-mappings');
      expect(result).toEqual(mockResponse);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: {} });
      await groupMappingsApi.getAll();
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });
  });

  describe('create', () => {
    it('calls POST admin/group-mappings with mapping', async () => {
      const mapping = { groupId: 'g1', groupName: 'Admins', role: 'admin' };
      (apiClient.post as any).mockResolvedValue({ data: mapping });

      const result = await groupMappingsApi.create(mapping);

      expect(apiClient.post).toHaveBeenCalledWith('admin/group-mappings', mapping);
      expect(result).toEqual(mapping);
    });
  });

  describe('update', () => {
    it('calls PUT admin/group-mappings/:groupId with partial mapping', async () => {
      const update = { role: 'viewer' };
      (apiClient.put as any).mockResolvedValue({ data: { groupId: 'g1', ...update } });

      const result = await groupMappingsApi.update('g1', update);

      expect(apiClient.put).toHaveBeenCalledWith('admin/group-mappings/g1', update);
      expect(result).toEqual({ groupId: 'g1', ...update });
    });
  });

  describe('remove', () => {
    it('calls DELETE admin/group-mappings/:groupId', async () => {
      (apiClient.delete as any).mockResolvedValue({ data: null });

      await groupMappingsApi.remove('g1');

      expect(apiClient.delete).toHaveBeenCalledWith('admin/group-mappings/g1');
    });
  });

  describe('getSettings', () => {
    it('calls GET admin/group-mappings/settings', async () => {
      const settings = { enabled: true, source: 'groups', fallbackToDirectRoles: false };
      (apiClient.get as any).mockResolvedValue({ data: settings });

      const result = await groupMappingsApi.getSettings();

      expect(apiClient.get).toHaveBeenCalledWith('admin/group-mappings/settings');
      expect(result).toEqual(settings);
    });
  });

  describe('updateSettings', () => {
    it('calls PUT admin/group-mappings/settings with settings', async () => {
      const settings = { enabled: false, source: 'direct' as const, fallbackToDirectRoles: true };
      (apiClient.put as any).mockResolvedValue({ data: settings });

      const result = await groupMappingsApi.updateSettings(settings);

      expect(apiClient.put).toHaveBeenCalledWith('admin/group-mappings/settings', settings);
      expect(result).toEqual(settings);
    });

    it('propagates errors', async () => {
      const settings = { enabled: true, source: 'groups' as const, fallbackToDirectRoles: false };
      (apiClient.put as any).mockRejectedValue(new Error('Bad request'));
      await expect(groupMappingsApi.updateSettings(settings)).rejects.toThrow('Bad request');
    });
  });
});
