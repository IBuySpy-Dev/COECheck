import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../src/api/client';
import { adminApi } from '../../../src/api/admin';

vi.mock('../../../src/api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('adminApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getDatabaseStatus', () => {
    it('calls GET admin/database-status and returns data', async () => {
      const mockStatus = { mode: 'cosmos', collections: {}, discoveredTypes: [] };
      (apiClient.get as any).mockResolvedValue({ data: mockStatus });

      const result = await adminApi.getDatabaseStatus();

      expect(apiClient.get).toHaveBeenCalledWith('admin/database-status');
      expect(result).toEqual(mockStatus);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: {} });
      await adminApi.getDatabaseStatus();
      const calledPath = (apiClient.get as any).mock.calls[0][0];
      expect(calledPath).not.toMatch(/^\//);
    });
  });

  describe('seedAll', () => {
    it('calls POST admin/seed with options', async () => {
      const response = { message: 'Seeded', summary: {} };
      (apiClient.post as any).mockResolvedValue({ data: response });

      const options = { type: 'coe', dryRun: true };
      const result = await adminApi.seedAll(options);

      expect(apiClient.post).toHaveBeenCalledWith('admin/seed', options);
      expect(result).toEqual(response);
    });

    it('calls POST admin/seed without options', async () => {
      (apiClient.post as any).mockResolvedValue({ data: { message: 'ok' } });
      await adminApi.seedAll();
      expect(apiClient.post).toHaveBeenCalledWith('admin/seed', undefined);
    });
  });

  describe('seedAssessmentTypes', () => {
    it('calls POST admin/seed/assessment-types', async () => {
      const response = { message: 'ok', summary: {} };
      (apiClient.post as any).mockResolvedValue({ data: response });

      const result = await adminApi.seedAssessmentTypes({ type: 'coe' });

      expect(apiClient.post).toHaveBeenCalledWith('admin/seed/assessment-types', { type: 'coe' });
      expect(result).toEqual(response);
    });
  });

  describe('seedUIDefinitions', () => {
    it('calls POST admin/seed/ui-definitions', async () => {
      const response = { message: 'ok', summary: {} };
      (apiClient.post as any).mockResolvedValue({ data: response });

      const result = await adminApi.seedUIDefinitions({ dryRun: false });

      expect(apiClient.post).toHaveBeenCalledWith('admin/seed/ui-definitions', { dryRun: false });
      expect(result).toEqual(response);
    });
  });

  describe('resetDefaults', () => {
    it('calls POST admin/reset-defaults', async () => {
      const response = { message: 'Reset complete', summary: {} };
      (apiClient.post as any).mockResolvedValue({ data: response });

      const result = await adminApi.resetDefaults();

      expect(apiClient.post).toHaveBeenCalledWith('admin/reset-defaults');
      expect(result).toEqual(response);
    });

    it('propagates errors', async () => {
      (apiClient.post as any).mockRejectedValue(new Error('Server error'));
      await expect(adminApi.resetDefaults()).rejects.toThrow('Server error');
    });
  });
});
