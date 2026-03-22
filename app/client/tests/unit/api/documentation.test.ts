import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../src/api/client';
import { documentationApi, faqApi } from '../../../src/api/documentation';

vi.mock('../../../src/api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('documentationApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getHelp', () => {
    it('calls GET documentation/help and returns data', async () => {
      const mockHelp = { title: 'Help', sections: [] };
      (apiClient.get as any).mockResolvedValue({ data: mockHelp });

      const result = await documentationApi.getHelp();

      expect(apiClient.get).toHaveBeenCalledWith('documentation/help');
      expect(result).toEqual(mockHelp);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: {} });
      await documentationApi.getHelp();
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });

    it('propagates errors', async () => {
      (apiClient.get as any).mockRejectedValue(new Error('Not found'));
      await expect(documentationApi.getHelp()).rejects.toThrow('Not found');
    });
  });
});

describe('faqApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getAll', () => {
    it('calls GET admin/faqs', async () => {
      const mockFaqs = [{ id: 'f1', q: 'Q?', a: 'A', order: 1 }];
      (apiClient.get as any).mockResolvedValue({ data: mockFaqs });

      const result = await faqApi.getAll();

      expect(apiClient.get).toHaveBeenCalledWith('admin/faqs');
      expect(result).toEqual(mockFaqs);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: [] });
      await faqApi.getAll();
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });
  });

  describe('create', () => {
    it('calls POST admin/faqs with faq data', async () => {
      const faq = { id: 'f2', q: 'New Q?', a: 'New A' };
      (apiClient.post as any).mockResolvedValue({ data: { ...faq, order: 2 } });

      const result = await faqApi.create(faq);

      expect(apiClient.post).toHaveBeenCalledWith('admin/faqs', faq);
      expect(result).toEqual({ ...faq, order: 2 });
    });
  });

  describe('update', () => {
    it('calls PUT admin/faqs/:id with partial faq', async () => {
      const update = { q: 'Updated Q?' };
      (apiClient.put as any).mockResolvedValue({ data: { id: 'f1', ...update } });

      const result = await faqApi.update('f1', update);

      expect(apiClient.put).toHaveBeenCalledWith('admin/faqs/f1', update);
      expect(result).toEqual({ id: 'f1', ...update });
    });
  });

  describe('remove', () => {
    it('calls DELETE admin/faqs/:id', async () => {
      (apiClient.delete as any).mockResolvedValue({ data: { success: true } });

      const result = await faqApi.remove('f1');

      expect(apiClient.delete).toHaveBeenCalledWith('admin/faqs/f1');
      expect(result).toEqual({ success: true });
    });
  });

  describe('reorder', () => {
    it('calls PUT admin/faqs with faqs array', async () => {
      const faqs = [
        { id: 'f2', q: 'Q2', a: 'A2', order: 1 },
        { id: 'f1', q: 'Q1', a: 'A1', order: 2 },
      ];
      (apiClient.put as any).mockResolvedValue({ data: faqs });

      const result = await faqApi.reorder(faqs);

      expect(apiClient.put).toHaveBeenCalledWith('admin/faqs', { faqs });
      expect(result).toEqual(faqs);
    });

    it('propagates errors', async () => {
      (apiClient.put as any).mockRejectedValue(new Error('Server error'));
      await expect(faqApi.reorder([])).rejects.toThrow('Server error');
    });
  });
});
