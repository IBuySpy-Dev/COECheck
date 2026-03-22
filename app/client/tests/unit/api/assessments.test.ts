import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../src/api/client';
import { assessmentApi, assessmentInstanceApi } from '../../../src/api/assessments';

vi.mock('../../../src/api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('assessmentApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getAll', () => {
    it('calls GET assessments', async () => {
      const mockData = [{ id: '1' }];
      (apiClient.get as any).mockResolvedValue({ data: mockData });

      const result = await assessmentApi.getAll();

      expect(apiClient.get).toHaveBeenCalledWith('assessments');
      expect(result).toEqual(mockData);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: [] });
      await assessmentApi.getAll();
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });
  });

  describe('getMy', () => {
    it('calls POST assessments/my with upn', async () => {
      const mockData = [{ id: '1' }];
      (apiClient.post as any).mockResolvedValue({ data: mockData });

      const result = await assessmentApi.getMy('user@test.com');

      expect(apiClient.post).toHaveBeenCalledWith('assessments/my', { upn: 'user@test.com' });
      expect(result).toEqual(mockData);
    });
  });

  describe('getById', () => {
    it('calls GET assessments/:id', async () => {
      const mockData = { id: 'a1' };
      (apiClient.get as any).mockResolvedValue({ data: mockData });

      const result = await assessmentApi.getById('a1');

      expect(apiClient.get).toHaveBeenCalledWith('assessments/a1');
      expect(result).toEqual(mockData);
    });
  });

  describe('create', () => {
    it('calls POST assessments with data', async () => {
      const data = { title: 'New Assessment' };
      (apiClient.post as any).mockResolvedValue({ data: { id: 'new', ...data } });

      const result = await assessmentApi.create(data as any);

      expect(apiClient.post).toHaveBeenCalledWith('assessments', data);
      expect(result).toEqual({ id: 'new', ...data });
    });
  });

  describe('update', () => {
    it('calls PUT assessments/:id with data', async () => {
      const data = { title: 'Updated' };
      (apiClient.put as any).mockResolvedValue({ data: { id: 'a1', ...data } });

      const result = await assessmentApi.update('a1', data as any);

      expect(apiClient.put).toHaveBeenCalledWith('assessments/a1', data);
      expect(result).toEqual({ id: 'a1', ...data });
    });
  });

  describe('updateStatus', () => {
    it('calls PUT assessments/:id/status with status', async () => {
      (apiClient.put as any).mockResolvedValue({ data: { id: 'a1', status: 'complete' } });

      const result = await assessmentApi.updateStatus('a1', 'complete');

      expect(apiClient.put).toHaveBeenCalledWith('assessments/a1/status', { status: 'complete' });
      expect(result).toEqual({ id: 'a1', status: 'complete' });
    });
  });

  describe('saveResponses', () => {
    it('calls PUT assessments/:id/responses with sections', async () => {
      const sections = { s1: { title: 'S1', scores: { q1: 3 } } };
      (apiClient.put as any).mockResolvedValue({ data: { id: 'a1' } });

      const result = await assessmentApi.saveResponses('a1', sections);

      expect(apiClient.put).toHaveBeenCalledWith('assessments/a1/responses', { sections });
      expect(result).toEqual({ id: 'a1' });
    });
  });

  describe('getSummary', () => {
    it('calls GET assessments/:id/summary', async () => {
      const summary = { overallScore: 85 };
      (apiClient.get as any).mockResolvedValue({ data: summary });

      const result = await assessmentApi.getSummary('a1');

      expect(apiClient.get).toHaveBeenCalledWith('assessments/a1/summary');
      expect(result).toEqual(summary);
    });
  });

  describe('duplicate', () => {
    it('calls POST assessments/:id/duplicate', async () => {
      (apiClient.post as any).mockResolvedValue({ data: { id: 'a2' } });

      const result = await assessmentApi.duplicate('a1');

      expect(apiClient.post).toHaveBeenCalledWith('assessments/a1/duplicate');
      expect(result).toEqual({ id: 'a2' });
    });
  });

  describe('delete', () => {
    it('calls DELETE assessments/:id', async () => {
      (apiClient.delete as any).mockResolvedValue({ data: { success: true } });

      const result = await assessmentApi.delete('a1');

      expect(apiClient.delete).toHaveBeenCalledWith('assessments/a1');
      expect(result).toEqual({ success: true });
    });

    it('propagates errors', async () => {
      (apiClient.delete as any).mockRejectedValue(new Error('Not found'));
      await expect(assessmentApi.delete('missing')).rejects.toThrow('Not found');
    });
  });
});

describe('assessmentInstanceApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getAll', () => {
    it('calls GET assessment-instances with params', async () => {
      const mockData = [{ id: 'i1' }];
      (apiClient.get as any).mockResolvedValue({ data: mockData });

      const params = { status: 'draft' };
      const result = await assessmentInstanceApi.getAll(params);

      expect(apiClient.get).toHaveBeenCalledWith('assessment-instances', { params });
      expect(result).toEqual(mockData);
    });

    it('calls GET assessment-instances without params', async () => {
      (apiClient.get as any).mockResolvedValue({ data: [] });
      await assessmentInstanceApi.getAll();
      expect(apiClient.get).toHaveBeenCalledWith('assessment-instances', { params: undefined });
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: [] });
      await assessmentInstanceApi.getAll();
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });
  });

  describe('getById', () => {
    it('calls GET assessment-instances/:id', async () => {
      const mockData = { id: 'i1' };
      (apiClient.get as any).mockResolvedValue({ data: mockData });

      const result = await assessmentInstanceApi.getById('i1');

      expect(apiClient.get).toHaveBeenCalledWith('assessment-instances/i1');
      expect(result).toEqual(mockData);
    });
  });

  describe('create', () => {
    it('calls POST assessment-instances', async () => {
      const data = { assessmentTypeId: 'type1' };
      (apiClient.post as any).mockResolvedValue({ data: { id: 'i2', ...data } });

      const result = await assessmentInstanceApi.create(data as any);

      expect(apiClient.post).toHaveBeenCalledWith('assessment-instances', data);
      expect(result).toEqual({ id: 'i2', ...data });
    });
  });

  describe('update', () => {
    it('calls PUT assessment-instances/:id', async () => {
      const data = { status: 'in-progress' };
      (apiClient.put as any).mockResolvedValue({ data: { id: 'i1', ...data } });

      const result = await assessmentInstanceApi.update('i1', data as any);

      expect(apiClient.put).toHaveBeenCalledWith('assessment-instances/i1', data);
      expect(result).toEqual({ id: 'i1', ...data });
    });
  });

  describe('delete', () => {
    it('calls DELETE assessment-instances/:id', async () => {
      (apiClient.delete as any).mockResolvedValue({ data: { success: true } });

      const result = await assessmentInstanceApi.delete('i1');

      expect(apiClient.delete).toHaveBeenCalledWith('assessment-instances/i1');
      expect(result).toEqual({ success: true });
    });
  });

  describe('submit', () => {
    it('calls POST assessment-instances/:id/submit', async () => {
      (apiClient.post as any).mockResolvedValue({ data: { status: 'submitted' } });

      const result = await assessmentInstanceApi.submit('i1');

      expect(apiClient.post).toHaveBeenCalledWith('assessment-instances/i1/submit');
      expect(result).toEqual({ status: 'submitted' });
    });

    it('propagates errors', async () => {
      (apiClient.post as any).mockRejectedValue(new Error('Validation failed'));
      await expect(assessmentInstanceApi.submit('i1')).rejects.toThrow('Validation failed');
    });
  });
});
