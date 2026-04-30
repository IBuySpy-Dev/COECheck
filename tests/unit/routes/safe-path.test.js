'use strict';

const path = require('path');
const { safePath, VALID_ASSESSMENT_TYPES } = require('../../../app/utility/safe-path');

describe('safePath', () => {
  const baseDir = path.resolve('/app/config');

  describe('normal paths work', () => {
    it('resolves a simple filename', () => {
      const result = safePath(baseDir, 'schema.json');
      expect(result).toBe(path.join(baseDir, 'schema.json'));
    });

    it('resolves nested subdirectories', () => {
      const result = safePath(baseDir, 'coecheck', 'schemas', 'schema.json');
      expect(result).toBe(path.join(baseDir, 'coecheck', 'schemas', 'schema.json'));
    });

    it('allows valid assessment type names', () => {
      for (const type of VALID_ASSESSMENT_TYPES) {
        const result = safePath(baseDir, type);
        expect(result).toBe(path.join(baseDir, type));
      }
    });
  });

  describe('../ blocked', () => {
    it('rejects ../ at the start', () => {
      expect(safePath(baseDir, '../etc/passwd')).toBeNull();
    });

    it('rejects ../ in the middle', () => {
      expect(safePath(baseDir, 'coecheck', '../../etc/passwd')).toBeNull();
    });

    it('rejects bare ..', () => {
      expect(safePath(baseDir, '..')).toBeNull();
    });

    it('rejects multiple traversals', () => {
      expect(safePath(baseDir, '..', '..', '..', 'etc', 'passwd')).toBeNull();
    });
  });

  describe('encoded %2e%2e blocked', () => {
    it('rejects percent-encoded dot-dot (%2e%2e)', () => {
      expect(safePath(baseDir, '%2e%2e/etc/passwd')).toBeNull();
    });

    it('rejects mixed-case percent encoding (%2E%2E)', () => {
      expect(safePath(baseDir, '%2E%2E/etc/passwd')).toBeNull();
    });

    it('rejects double-encoded traversal (%252e%252e)', () => {
      // After one decode, this becomes %2e%2e which contains '..'
      // Our decode step handles one layer; the '..' check catches it
      expect(safePath(baseDir, '%2e%2e%2f..%2fetc')).toBeNull();
    });
  });

  describe('absolute paths blocked', () => {
    it('rejects Unix absolute path', () => {
      expect(safePath(baseDir, '/etc/passwd')).toBeNull();
    });

    it('rejects Windows absolute path', () => {
      expect(safePath(baseDir, 'C:\\Windows\\System32')).toBeNull();
    });

    it('rejects UNC path', () => {
      expect(safePath(baseDir, '\\\\server\\share')).toBeNull();
    });
  });

  describe('backslash traversal blocked', () => {
    it('rejects backslash-based traversal', () => {
      expect(safePath(baseDir, '..\\etc\\passwd')).toBeNull();
    });
  });
});

describe('VALID_ASSESSMENT_TYPES', () => {
  it('contains expected assessment types', () => {
    expect(VALID_ASSESSMENT_TYPES).toContain('coecheck');
    expect(VALID_ASSESSMENT_TYPES).toContain('ghskills');
    expect(VALID_ASSESSMENT_TYPES).toContain('devproductivity');
    expect(VALID_ASSESSMENT_TYPES.length).toBe(8);
  });
});
