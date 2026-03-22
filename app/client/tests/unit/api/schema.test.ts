import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../src/api/client';
import { schemaApi } from '../../../src/api/schema';

vi.mock('../../../src/api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('schemaApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getLatest', () => {
    it('calls GET schema and returns data', async () => {
      const mockSchema = { sections: [], values: {} };
      (apiClient.get as any).mockResolvedValue({ data: mockSchema });

      const result = await schemaApi.getLatest();

      expect(apiClient.get).toHaveBeenCalledWith('schema');
      expect(result).toEqual(mockSchema);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: {} });
      await schemaApi.getLatest();
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });

    it('propagates errors', async () => {
      (apiClient.get as any).mockRejectedValue(new Error('Server error'));
      await expect(schemaApi.getLatest()).rejects.toThrow('Server error');
    });
  });

  describe('getByType', () => {
    it('calls GET schema/:assessmentType', async () => {
      const mockSchema = { sections: [], values: {} };
      (apiClient.get as any).mockResolvedValue({ data: mockSchema });

      const result = await schemaApi.getByType('coe');

      expect(apiClient.get).toHaveBeenCalledWith('schema/coe');
      expect(result).toEqual(mockSchema);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: {} });
      await schemaApi.getByType('coe');
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });
  });
});
