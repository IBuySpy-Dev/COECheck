/**
 * Capability catalog + dual-read evaluator (#584 / ADR-005).
 */
const {
  CAPABILITIES,
  GROUPS,
  LEGACY_FLAG_TO_CAPABILITY,
  evaluateCapability,
  evaluateLegacyFlag,
  assertLegacyMapComplete,
  publicCatalogPayload,
  listCapabilities,
  listGroups,
} = require('../../../app/config/capability-catalog');
const { DEFAULT_FLAGS } = require('../../../app/config/feature-flag-catalog');

describe('capability-catalog', () => {
  it('maps every DEFAULT_FLAGS key to a capability', () => {
    expect(assertLegacyMapComplete()).toEqual([]);
    for (const flagName of Object.keys(DEFAULT_FLAGS)) {
      expect(LEGACY_FLAG_TO_CAPABILITY[flagName]).toBeTruthy();
      const capId = LEGACY_FLAG_TO_CAPABILITY[flagName];
      expect(CAPABILITIES[capId]).toBeDefined();
    }
  });

  it('exposes groups as composition labels over known capabilities', () => {
    const groups = listGroups();
    expect(groups.length).toBeGreaterThan(0);
    for (const g of groups) {
      for (const id of g.capabilityIds) {
        expect(CAPABILITIES[id]).toBeDefined();
      }
    }
    expect(GROUPS['group.core-shell']).toBeDefined();
  });

  it('grants non-commercial path when packages still all-granted', () => {
    const r = evaluateCapability('assessments.edit', {});
    expect(r.allowed).toBe(true);
    expect(r.reason).toBe('granted');
  });

  it('denies unknown capabilities fail-closed', () => {
    const r = evaluateCapability('no.such.capability');
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('capability_unknown');
    expect(r.degradeMode).toBe('hard-block');
  });

  it('denies when release flag is off', () => {
    const r = evaluateCapability('ai.assistant', { releaseAllows: false });
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('release_flag_off');
  });

  it('denies when package grants are removed (#585 future)', () => {
    const r = evaluateCapability('ai.assistant', { packageGrantsAll: false });
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe('package_denied');
  });

  it('dual-reads legacy flag names through capability plane', () => {
    const on = evaluateLegacyFlag('ai-assistant', true);
    expect(on.allowed).toBe(true);
    expect(on.capabilityId).toBe('ai.assistant');

    const off = evaluateLegacyFlag('ai-assistant', false);
    expect(off.allowed).toBe(false);
    expect(off.reason).toBe('release_flag_off');

    const unknown = evaluateLegacyFlag('not-a-flag', true);
    expect(unknown.allowed).toBe(false);
    expect(unknown.reason).toBe('legacy_flag_unmapped');
  });

  it('publicCatalogPayload includes capabilities, groups, and legacy map', () => {
    const payload = publicCatalogPayload();
    expect(payload.capabilities.length).toBe(listCapabilities().length);
    expect(payload.groups.length).toBe(listGroups().length);
    expect(payload.legacyFlagMap['ai-assistant']).toBe('ai.assistant');
    expect(payload.degradeModes).toEqual(
      expect.arrayContaining(['hide', 'hard-block'])
    );
  });
});
