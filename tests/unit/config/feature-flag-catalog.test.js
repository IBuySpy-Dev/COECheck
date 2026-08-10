/**
 * Catalog unit tests for feature-flag fail-closed defaults (#583).
 */
const {
  DEFAULT_FLAGS,
  DEGRADE_MODES,
  isFlagEnabled,
  mergeWithDefaults,
  denyAllFlags,
  flagsToPublicArray,
  normalizeDegradeMode,
} = require('../../../app/config/feature-flag-catalog');

describe('feature-flag-catalog', () => {
  it('defines degrade modes used by ADR-005', () => {
    expect(DEGRADE_MODES).toEqual(
      expect.arrayContaining(['hide', 'disable', 'readonly', 'fallback', 'hard-block'])
    );
  });

  it('keeps commercial flags fail-closed in defaults', () => {
    expect(DEFAULT_FLAGS['ai-assistant'].enabled).toBe(false);
    expect(DEFAULT_FLAGS['excel-import'].enabled).toBe(false);
    expect(DEFAULT_FLAGS['user-management'].enabled).toBe(false);
  });

  it('isFlagEnabled is strict about enabled === true', () => {
    expect(isFlagEnabled(undefined)).toBe(false);
    expect(isFlagEnabled({ enabled: false })).toBe(false);
    expect(isFlagEnabled({ enabled: true })).toBe(true);
  });

  it('mergeWithDefaults applies store overrides', () => {
    const merged = mergeWithDefaults({
      'ai-assistant': { enabled: true, status: 'preview', degradeMode: 'disable' },
    });
    expect(merged['ai-assistant'].enabled).toBe(true);
    expect(merged['ai-assistant'].degradeMode).toBe('disable');
    expect(merged['excel-import'].enabled).toBe(false);
  });

  it('denyAllFlags disables every catalog entry', () => {
    const denied = denyAllFlags();
    for (const cfg of Object.values(denied)) {
      expect(cfg.enabled).toBe(false);
    }
  });

  it('normalizeDegradeMode falls back to hide', () => {
    expect(normalizeDegradeMode('nope')).toBe('hide');
    expect(normalizeDegradeMode('hard-block')).toBe('hard-block');
  });

  it('flagsToPublicArray includes degradeMode and core', () => {
    const arr = flagsToPublicArray(mergeWithDefaults(null));
    const ai = arr.find((f) => f.name === 'ai-assistant');
    expect(ai.degradeMode).toBe('hard-block');
    expect(ai.core).toBe(false);
    expect(ai.enabled).toBe(false);
  });
});
