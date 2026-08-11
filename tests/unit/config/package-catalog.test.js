/**
 * Package catalog (#585).
 */
const {
  PACKAGES,
  listPackages,
  getPackage,
  resolvePackageId,
  packageGrantsCapability,
  CORE_CAPABILITY_IDS,
} = require('../../../app/config/package-catalog');

describe('package-catalog', () => {
  it('defines basic, premium, and enterprise', () => {
    expect(Object.keys(PACKAGES).sort()).toEqual(['basic', 'enterprise', 'premium']);
    expect(listPackages()).toHaveLength(3);
  });

  it('basic grants only core capabilities', () => {
    for (const id of CORE_CAPABILITY_IDS) {
      expect(packageGrantsCapability('basic', id)).toBe(true);
    }
    expect(packageGrantsCapability('basic', 'ai.assistant')).toBe(false);
    expect(packageGrantsCapability('basic', 'authoring.type-editor')).toBe(false);
  });

  it('premium adds authoring and imports but not AI', () => {
    expect(packageGrantsCapability('premium', 'authoring.toolkit')).toBe(true);
    expect(packageGrantsCapability('premium', 'imports.excel')).toBe(true);
    expect(packageGrantsCapability('premium', 'ai.assistant')).toBe(false);
  });

  it('enterprise grants all known capabilities', () => {
    expect(packageGrantsCapability('enterprise', 'ai.assistant')).toBe(true);
    expect(packageGrantsCapability('enterprise', 'admin.user-management')).toBe(true);
  });

  it('resolvePackageId prefers binding then env then default', () => {
    expect(resolvePackageId({ packageId: 'basic' })).toBe('basic');
    expect(resolvePackageId({ packageId: 'nope' })).toBe('enterprise');
    expect(getPackage('PREMIUM').id).toBe('premium');
  });

  it('includes limit profile placeholders', () => {
    const ent = getPackage('enterprise');
    expect(ent.limits['meter.ai.calls.day'].hard).toBeGreaterThan(0);
    expect(getPackage('basic').limits['meter.ai.calls.day'].hard).toBe(0);
  });
});
