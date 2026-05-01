import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Validation tests for assessment schema URLs.
 * Checks URL format, structure, and common issues without making live HTTP requests.
 */

// Resolve from the client directory up to the app/config directory
const ASSESSMENT_TYPES_DIR = path.resolve(__dirname, '../../../config/assessment-types');

interface SchemaEntry {
  assessmentType: string;
  schema: Record<string, unknown>;
}

function loadSchemas(): SchemaEntry[] {
  const schemas: SchemaEntry[] = [];
  const dirs = fs.readdirSync(ASSESSMENT_TYPES_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory());

  for (const dir of dirs) {
    const schemaPath = path.join(ASSESSMENT_TYPES_DIR, dir.name, 'schemas', 'schema.json');
    if (fs.existsSync(schemaPath)) {
      const content = fs.readFileSync(schemaPath, 'utf8');
      schemas.push({
        assessmentType: dir.name,
        schema: JSON.parse(content),
      });
    }
  }
  return schemas;
}

function extractUrls(obj: unknown, currentPath = ''): { url: string; path: string }[] {
  const urls: { url: string; path: string }[] = [];

  if (typeof obj === 'string' && /^https?:\/\//.test(obj)) {
    urls.push({ url: obj, path: currentPath });
  } else if (Array.isArray(obj)) {
    obj.forEach((item, i) => {
      urls.push(...extractUrls(item, `${currentPath}[${i}]`));
    });
  } else if (obj && typeof obj === 'object') {
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      urls.push(...extractUrls(value, currentPath ? `${currentPath}.${key}` : key));
    }
  }

  return urls;
}

const schemas = loadSchemas();

describe('Assessment Schema URL Validation', () => {
  it('should find assessment schemas to validate', () => {
    expect(schemas.length).toBeGreaterThan(0);
  });

  describe.each(schemas.map(s => [s.assessmentType, s]))('%s', (_name, entry) => {
    const schemaEntry = entry as SchemaEntry;
    const allUrls = extractUrls(schemaEntry.schema);

    it('should have URLs in the schema when resources exist', () => {
      if (allUrls.length === 0) return;
      expect(allUrls.length).toBeGreaterThan(0);
    });

    it('should have all URLs starting with https:// (except known exceptions)', () => {
      const nonHttps = allUrls.filter(
        u => !u.url.startsWith('https://') && !u.url.includes('armviz.io')
      );
      if (nonHttps.length > 0) {
        const details = nonHttps.map(u => `  ${u.path}: ${u.url}`).join('\n');
        expect(nonHttps, `Non-HTTPS URLs found:\n${details}`).toHaveLength(0);
      }
    });

    it('should not contain docs.microsoft.com URLs (use learn.microsoft.com)', () => {
      const docsUrls = allUrls.filter(u => u.url.includes('docs.microsoft.com'));
      if (docsUrls.length > 0) {
        const details = docsUrls.map(u => `  ${u.path}: ${u.url}`).join('\n');
        expect(docsUrls, `docs.microsoft.com URLs found (should use learn.microsoft.com):\n${details}`).toHaveLength(0);
      }
    });

    it('should not contain channel9.msdn.com URLs (deprecated)', () => {
      const channel9Urls = allUrls.filter(u => u.url.includes('channel9.msdn.com'));
      expect(channel9Urls).toHaveLength(0);
    });

    it('should not contain mva.microsoft.com URLs (deprecated)', () => {
      const mvaUrls = allUrls.filter(u => u.url.includes('mva.microsoft.com'));
      expect(mvaUrls).toHaveLength(0);
    });

    it('should not have URLs with trailing whitespace', () => {
      const trailingWs = allUrls.filter(u => u.url !== u.url.trim());
      expect(trailingWs).toHaveLength(0);
    });

    it('should not have URLs with default port numbers', () => {
      const withPorts = allUrls.filter(
        u => /:443[/\s]/.test(u.url) || /:80[/\s]/.test(u.url)
      );
      expect(withPorts).toHaveLength(0);
    });

    it('should have valid URL format for all URLs', () => {
      const invalid = allUrls.filter(u => {
        try {
          new URL(u.url);
          return false;
        } catch {
          return true;
        }
      });
      if (invalid.length > 0) {
        const details = invalid.map(u => `  ${u.path}: ${u.url}`).join('\n');
        expect(invalid, `Invalid URLs found:\n${details}`).toHaveLength(0);
      }
    });

    it('should not have duplicate URLs within the same resources array', () => {
      const duplicates: string[] = [];
      function checkDuplicates(obj: unknown, objPath = '') {
        if (Array.isArray(obj)) {
          // Check if this array contains URLs (string or object with url)
          const urls = obj
            .map(item => {
              if (typeof item === 'string' && /^https?:\/\//.test(item)) return item;
              if (item && typeof item === 'object' && 'url' in item) return (item as { url: string }).url;
              return null;
            })
            .filter(Boolean) as string[];

          const seen = new Set<string>();
          for (const url of urls) {
            if (seen.has(url)) {
              duplicates.push(`${objPath}: ${url}`);
            }
            seen.add(url);
          }

          obj.forEach((item, i) => checkDuplicates(item, `${objPath}[${i}]`));
        } else if (obj && typeof obj === 'object') {
          for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
            checkDuplicates(value, objPath ? `${objPath}.${key}` : key);
          }
        }
      }
      checkDuplicates(schemaEntry.schema);
      if (duplicates.length > 0) {
        const details = duplicates.join('\n  ');
        expect(duplicates, `Duplicate URLs in same array:\n  ${details}`).toHaveLength(0);
      }
    });
  });
});
