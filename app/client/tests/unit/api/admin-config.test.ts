import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../src/api/client';
import { adminConfigApi } from '../../../src/api/admin-config';

vi.mock('../../../src/api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('adminConfigApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getConfig', () => {
    it('calls GET admin/config and returns data', async () => {
      const mockConfig = { display: {}, features: {}, assessment: {} };
      (apiClient.get as any).mockResolvedValue({ data: mockConfig });

      const result = await adminConfigApi.getConfig();

      expect(apiClient.get).toHaveBeenCalledWith('admin/config');
      expect(result).toEqual(mockConfig);
    });

    it('uses relative path without leading slash', async () => {
      (apiClient.get as any).mockResolvedValue({ data: {} });
      await adminConfigApi.getConfig();
      const calledPath = (apiClient.get as any).mock.calls[0][0];
      expect(calledPath).not.toMatch(/^\//);
    });

    it('propagates errors', async () => {
      (apiClient.get as any).mockRejectedValue(new Error('Network error'));
      await expect(adminConfigApi.getConfig()).rejects.toThrow('Network error');
    });
  });

  describe('updateConfig', () => {
    it('calls PUT admin/config with partial config', async () => {
      const partial = { display: { appName: 'New' } };
      const response = { message: 'ok', config: {} };
      (apiClient.put as any).mockResolvedValue({ data: response });

      const result = await adminConfigApi.updateConfig(partial as any);

      expect(apiClient.put).toHaveBeenCalledWith('admin/config', partial);
      expect(result).toEqual(response);
    });
  });

  describe('getSection', () => {
    it('calls GET admin/config/:section', async () => {
      const sectionData = { appName: 'Test' };
      (apiClient.get as any).mockResolvedValue({ data: sectionData });

      const result = await adminConfigApi.getSection('display');

      expect(apiClient.get).toHaveBeenCalledWith('admin/config/display');
      expect(result).toEqual(sectionData);
    });
  });

  describe('updateSection', () => {
    it('calls PUT admin/config/:section with data', async () => {
      const data = { appName: 'Updated' };
      const response = { message: 'ok', section: data };
      (apiClient.put as any).mockResolvedValue({ data: response });

      const result = await adminConfigApi.updateSection('display', data);

      expect(apiClient.put).toHaveBeenCalledWith('admin/config/display', data);
      expect(result).toEqual(response);
    });

    it('propagates errors', async () => {
      (apiClient.put as any).mockRejectedValue(new Error('Forbidden'));
      await expect(adminConfigApi.updateSection('display', {})).rejects.toThrow('Forbidden');
    });
  });
});
