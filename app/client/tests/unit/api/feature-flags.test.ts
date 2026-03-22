import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../src/api/client';
import { featureFlagApi } from '../../../src/api/feature-flags';

vi.mock('../../../src/api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('featureFlagApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getFlags', () => {
    it('calls GET flags and returns data', async () => {
      const mockFlags = [{ name: 'ai', enabled: true, status: 'ga', label: 'AI' }];
      (apiClient.get as any).mockResolvedValue({ data: mockFlags });

      const result = await featureFlagApi.getFlags();

      expect(apiClient.get).toHaveBeenCalledWith('flags');
      expect(result).toEqual(mockFlags);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: [] });
      await featureFlagApi.getFlags();
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });
  });

  describe('getAdminFlags', () => {
    it('calls GET flags/admin', async () => {
      const mockConfig = { flags: {} };
      (apiClient.get as any).mockResolvedValue({ data: mockConfig });

      const result = await featureFlagApi.getAdminFlags();

      expect(apiClient.get).toHaveBeenCalledWith('flags/admin');
      expect(result).toEqual(mockConfig);
    });
  });

  describe('updateFlag', () => {
    it('calls PUT flags/admin/:flagId with data', async () => {
      const data = { enabled: false };
      const response = { message: 'ok', flag: { name: 'ai', enabled: false } };
      (apiClient.put as any).mockResolvedValue({ data: response });

      const result = await featureFlagApi.updateFlag('ai', data);

      expect(apiClient.put).toHaveBeenCalledWith('flags/admin/ai', data);
      expect(result).toEqual(response);
    });

    it('propagates errors', async () => {
      (apiClient.put as any).mockRejectedValue(new Error('Forbidden'));
      await expect(featureFlagApi.updateFlag('ai', { enabled: true })).rejects.toThrow('Forbidden');
    });
  });
});
