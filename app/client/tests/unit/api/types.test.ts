import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from '../../../src/api/client';
import { assessmentTypeApi, assessmentTypeAuthoringApi } from '../../../src/api/types';

vi.mock('../../../src/api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('assessmentTypeApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('getAll', () => {
    it('calls GET assessment-types', async () => {
      const mockData = [{ id: 't1' }];
      (apiClient.get as any).mockResolvedValue({ data: mockData });

      const result = await assessmentTypeApi.getAll();

      expect(apiClient.get).toHaveBeenCalledWith('assessment-types');
      expect(result).toEqual(mockData);
    });

    it('uses relative path', async () => {
      (apiClient.get as any).mockResolvedValue({ data: [] });
      await assessmentTypeApi.getAll();
      expect((apiClient.get as any).mock.calls[0][0]).not.toMatch(/^\//);
    });
  });

  describe('getAvailable', () => {
    it('calls GET assessment-types/available', async () => {
      (apiClient.get as any).mockResolvedValue({ data: [] });
      await assessmentTypeApi.getAvailable();
      expect(apiClient.get).toHaveBeenCalledWith('assessment-types/available');
    });
  });

  describe('getDefault', () => {
    it('calls GET assessment-types/default', async () => {
      const mockType = { id: 'default-type' };
      (apiClient.get as any).mockResolvedValue({ data: mockType });

      const result = await assessmentTypeApi.getDefault();

      expect(apiClient.get).toHaveBeenCalledWith('assessment-types/default');
      expect(result).toEqual(mockType);
    });
  });

  describe('getById', () => {
    it('calls GET assessment-types/:id', async () => {
      (apiClient.get as any).mockResolvedValue({ data: { id: 't1' } });

      const result = await assessmentTypeApi.getById('t1');

      expect(apiClient.get).toHaveBeenCalledWith('assessment-types/t1');
      expect(result).toEqual({ id: 't1' });
    });
  });

  describe('create', () => {
    it('calls POST assessment-types with data', async () => {
      const data = { title: 'New Type' };
      (apiClient.post as any).mockResolvedValue({ data: { id: 't2', ...data } });

      const result = await assessmentTypeApi.create(data as any);

      expect(apiClient.post).toHaveBeenCalledWith('assessment-types', data);
      expect(result).toEqual({ id: 't2', ...data });
    });
  });

  describe('update', () => {
    it('calls PUT assessment-types/:id with data', async () => {
      const data = { title: 'Updated' };
      (apiClient.put as any).mockResolvedValue({ data: { id: 't1', ...data } });

      const result = await assessmentTypeApi.update('t1', data as any);

      expect(apiClient.put).toHaveBeenCalledWith('assessment-types/t1', data);
      expect(result).toEqual({ id: 't1', ...data });
    });
  });

  describe('setDefault', () => {
    it('calls PUT assessment-types/:id/set-default', async () => {
      (apiClient.put as any).mockResolvedValue({ data: { success: true } });

      const result = await assessmentTypeApi.setDefault('t1');

      expect(apiClient.put).toHaveBeenCalledWith('assessment-types/t1/set-default');
      expect(result).toEqual({ success: true });
    });
  });

  describe('publish', () => {
    it('calls POST assessment-types/:id/publish', async () => {
      (apiClient.post as any).mockResolvedValue({ data: { status: 'published' } });

      const result = await assessmentTypeApi.publish('t1');

      expect(apiClient.post).toHaveBeenCalledWith('assessment-types/t1/publish');
      expect(result).toEqual({ status: 'published' });
    });
  });

  describe('unpublish', () => {
    it('calls PUT assessment-types/:id with inactive/draft data', async () => {
      (apiClient.put as any).mockResolvedValue({ data: { status: 'draft' } });

      const result = await assessmentTypeApi.unpublish('t1');

      expect(apiClient.put).toHaveBeenCalledWith('assessment-types/t1', { isActive: false, status: 'draft' });
      expect(result).toEqual({ status: 'draft' });
    });
  });

  describe('delete', () => {
    it('calls DELETE assessment-types/:id', async () => {
      (apiClient.delete as any).mockResolvedValue({ data: { success: true } });

      const result = await assessmentTypeApi.delete('t1');

      expect(apiClient.delete).toHaveBeenCalledWith('assessment-types/t1');
      expect(result).toEqual({ success: true });
    });

    it('propagates errors', async () => {
      (apiClient.delete as any).mockRejectedValue(new Error('Not found'));
      await expect(assessmentTypeApi.delete('missing')).rejects.toThrow('Not found');
    });
  });
});

describe('assessmentTypeAuthoringApi', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('create', () => {
    it('calls POST admin/assessment-types', async () => {
      const data = { title: 'New' };
      (apiClient.post as any).mockResolvedValue({ data: { id: 'at1' } });

      const result = await assessmentTypeAuthoringApi.create(data);

      expect(apiClient.post).toHaveBeenCalledWith('admin/assessment-types', data);
      expect(result).toEqual({ id: 'at1' });
    });

    it('uses relative path', async () => {
      (apiClient.post as any).mockResolvedValue({ data: {} });
      await assessmentTypeAuthoringApi.create({});
      expect((apiClient.post as any).mock.calls[0][0]).not.toMatch(/^\//);
    });
  });

  describe('update', () => {
    it('calls PUT admin/assessment-types/:id', async () => {
      const data = { title: 'Updated' };
      (apiClient.put as any).mockResolvedValue({ data: { id: 'at1', ...data } });

      const result = await assessmentTypeAuthoringApi.update('at1', data);

      expect(apiClient.put).toHaveBeenCalledWith('admin/assessment-types/at1', data);
      expect(result).toEqual({ id: 'at1', ...data });
    });
  });

  describe('delete', () => {
    it('calls DELETE admin/assessment-types/:id', async () => {
      (apiClient.delete as any).mockResolvedValue({ data: { success: true } });

      const result = await assessmentTypeAuthoringApi.delete('at1');

      expect(apiClient.delete).toHaveBeenCalledWith('admin/assessment-types/at1');
      expect(result).toEqual({ success: true });
    });
  });

  describe('publish', () => {
    it('calls POST admin/assessment-types/:id/publish with changeNotes', async () => {
      (apiClient.post as any).mockResolvedValue({ data: { status: 'published' } });

      const result = await assessmentTypeAuthoringApi.publish('at1', 'Initial release');

      expect(apiClient.post).toHaveBeenCalledWith('admin/assessment-types/at1/publish', { changeNotes: 'Initial release' });
      expect(result).toEqual({ status: 'published' });
    });
  });

  describe('getDraft', () => {
    it('calls GET admin/assessment-types/:id/draft', async () => {
      (apiClient.get as any).mockResolvedValue({ data: { id: 'at1', status: 'draft' } });

      const result = await assessmentTypeAuthoringApi.getDraft('at1');

      expect(apiClient.get).toHaveBeenCalledWith('admin/assessment-types/at1/draft');
      expect(result).toEqual({ id: 'at1', status: 'draft' });
    });
  });

  describe('getVersionHistory', () => {
    it('calls GET admin/assessment-types/:id/versions', async () => {
      (apiClient.get as any).mockResolvedValue({ data: [{ version: 1 }] });

      const result = await assessmentTypeAuthoringApi.getVersionHistory('at1');

      expect(apiClient.get).toHaveBeenCalledWith('admin/assessment-types/at1/versions');
      expect(result).toEqual([{ version: 1 }]);
    });
  });

  describe('getVersion', () => {
    it('calls GET admin/assessment-types/:id/versions/:version', async () => {
      (apiClient.get as any).mockResolvedValue({ data: { version: 2 } });

      const result = await assessmentTypeAuthoringApi.getVersion('at1', 2);

      expect(apiClient.get).toHaveBeenCalledWith('admin/assessment-types/at1/versions/2');
      expect(result).toEqual({ version: 2 });
    });
  });

  describe('rollback', () => {
    it('calls POST admin/assessment-types/:id/rollback/:version', async () => {
      (apiClient.post as any).mockResolvedValue({ data: { version: 1 } });

      const result = await assessmentTypeAuthoringApi.rollback('at1', 1);

      expect(apiClient.post).toHaveBeenCalledWith('admin/assessment-types/at1/rollback/1');
      expect(result).toEqual({ version: 1 });
    });
  });

  describe('addSection', () => {
    it('calls POST admin/assessment-types/:id/sections', async () => {
      const data = { title: 'New Section' };
      (apiClient.post as any).mockResolvedValue({ data: { id: 's1' } });

      const result = await assessmentTypeAuthoringApi.addSection('at1', data);

      expect(apiClient.post).toHaveBeenCalledWith('admin/assessment-types/at1/sections', data);
      expect(result).toEqual({ id: 's1' });
    });
  });

  describe('updateSection', () => {
    it('calls PUT admin/assessment-types/:id/sections/:sectionId', async () => {
      const data = { title: 'Updated Section' };
      (apiClient.put as any).mockResolvedValue({ data: { id: 's1', ...data } });

      const result = await assessmentTypeAuthoringApi.updateSection('at1', 's1', data);

      expect(apiClient.put).toHaveBeenCalledWith('admin/assessment-types/at1/sections/s1', data);
      expect(result).toEqual({ id: 's1', ...data });
    });
  });

  describe('deleteSection', () => {
    it('calls DELETE admin/assessment-types/:id/sections/:sectionId', async () => {
      (apiClient.delete as any).mockResolvedValue({ data: { success: true } });

      const result = await assessmentTypeAuthoringApi.deleteSection('at1', 's1');

      expect(apiClient.delete).toHaveBeenCalledWith('admin/assessment-types/at1/sections/s1');
      expect(result).toEqual({ success: true });
    });
  });

  describe('addQuestion', () => {
    it('calls POST admin/assessment-types/:id/sections/:sectionId/questions', async () => {
      const data = { text: 'New question?' };
      (apiClient.post as any).mockResolvedValue({ data: { id: 'q1' } });

      const result = await assessmentTypeAuthoringApi.addQuestion('at1', 's1', data);

      expect(apiClient.post).toHaveBeenCalledWith('admin/assessment-types/at1/sections/s1/questions', data);
      expect(result).toEqual({ id: 'q1' });
    });
  });

  describe('updateQuestion', () => {
    it('calls PUT admin/assessment-types/:id/sections/:sectionId/questions/:qId', async () => {
      const data = { text: 'Updated question?' };
      (apiClient.put as any).mockResolvedValue({ data: { id: 'q1', ...data } });

      const result = await assessmentTypeAuthoringApi.updateQuestion('at1', 's1', 'q1', data);

      expect(apiClient.put).toHaveBeenCalledWith('admin/assessment-types/at1/sections/s1/questions/q1', data);
      expect(result).toEqual({ id: 'q1', ...data });
    });
  });

  describe('deleteQuestion', () => {
    it('calls DELETE admin/assessment-types/:id/sections/:sectionId/questions/:qId', async () => {
      (apiClient.delete as any).mockResolvedValue({ data: { success: true } });

      const result = await assessmentTypeAuthoringApi.deleteQuestion('at1', 's1', 'q1');

      expect(apiClient.delete).toHaveBeenCalledWith('admin/assessment-types/at1/sections/s1/questions/q1');
      expect(result).toEqual({ success: true });
    });

    it('propagates errors', async () => {
      (apiClient.delete as any).mockRejectedValue(new Error('Forbidden'));
      await expect(assessmentTypeAuthoringApi.deleteQuestion('at1', 's1', 'q1')).rejects.toThrow('Forbidden');
    });
  });
});
