/** @jest-environment node */

const {
  detectBaselineDrift,
  evaluateRatchetPolicy,
  parseBooleanFlag,
} = require('../../../scripts/ci/check-coverage-threshold-ratchet');

function buildPolicy(overrides = {}) {
  return {
    maxIncreasePerRatchet: 2,
    ratchetCadence: 'once per sprint',
    override: { label: 'coverage-ratchet-override' },
    targets: [
      {
        name: 'frontend-vitest',
        thresholdsFile: 'app/client/config/coverage-thresholds.json',
        baseline: {
          metrics: {
            statements: 50,
            branches: 40,
            functions: 45,
            lines: 50,
          },
        },
      },
    ],
    ...overrides,
  };
}

describe('check-coverage-threshold-ratchet', () => {
  test('passes when thresholds are within allowed per-ratchet delta', () => {
    const policy = buildPolicy();
    const result = evaluateRatchetPolicy({
      policy,
      overrideApproved: false,
      thresholdLoader: () => ({
        statements: 52,
        branches: 40,
        functions: 46,
        lines: 51,
      }),
    });

    expect(result.ok).toBe(true);
    expect(result.violations).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  test('fails when threshold increase exceeds policy and override is not approved', () => {
    const policy = buildPolicy();
    const result = evaluateRatchetPolicy({
      policy,
      overrideApproved: false,
      thresholdLoader: () => ({
        statements: 55,
        branches: 44,
        functions: 48,
        lines: 53,
      }),
    });

    expect(result.ok).toBe(false);
    expect(result.violations).toHaveLength(1);
    expect(result.violations[0]).toContain('statements (+5)');
  });

  test('passes with warning when override is approved', () => {
    const policy = buildPolicy();
    const result = evaluateRatchetPolicy({
      policy,
      overrideApproved: true,
      thresholdLoader: () => ({
        statements: 54,
        branches: 43,
        functions: 49,
        lines: 53,
      }),
    });

    expect(result.ok).toBe(true);
    expect(result.violations).toEqual([]);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('override approved');
  });

  test('evaluates deltas against base branch baseline to block baseline+threshold bypass attempts', () => {
    const basePolicy = buildPolicy();
    const manipulatedPolicy = buildPolicy({
      targets: [
        {
          name: 'frontend-vitest',
          thresholdsFile: 'app/client/config/coverage-thresholds.json',
          baseline: {
            metrics: {
              statements: 70,
              branches: 70,
              functions: 70,
              lines: 70,
            },
          },
        },
      ],
    });

    const result = evaluateRatchetPolicy({
      policy: manipulatedPolicy,
      baselinePolicy: basePolicy,
      overrideApproved: false,
      thresholdLoader: () => ({
        statements: 70,
        branches: 70,
        functions: 70,
        lines: 70,
      }),
    });

    expect(result.ok).toBe(false);
    expect(result.violations[0]).toContain('statements (+20)');
  });

  test('detects baseline drift against base branch policy', () => {
    const basePolicy = buildPolicy();
    const manipulatedPolicy = buildPolicy({
      targets: [
        {
          name: 'frontend-vitest',
          thresholdsFile: 'app/client/config/coverage-thresholds.json',
          baseline: {
            metrics: {
              statements: 52,
              branches: 40,
              functions: 45,
              lines: 50,
            },
          },
        },
      ],
    });

    const drift = detectBaselineDrift({
      policy: manipulatedPolicy,
      baselinePolicy: basePolicy,
    });

    expect(drift).toContain("Target 'frontend-vitest' baseline statements changed from 50 to 52");
  });

  test('throws when threshold payload is invalid', () => {
    const policy = buildPolicy();

    expect(() =>
      evaluateRatchetPolicy({
        policy,
        overrideApproved: false,
        thresholdLoader: () => ({
          statements: 52,
          branches: 42,
          functions: 46,
        }),
      })
    ).toThrow('frontend-vitest.thresholds.lines must be a number');
  });

  test('parses boolean override flag values', () => {
    expect(parseBooleanFlag('true')).toBe(true);
    expect(parseBooleanFlag('1')).toBe(true);
    expect(parseBooleanFlag('yes')).toBe(true);
    expect(parseBooleanFlag('false')).toBe(false);
    expect(parseBooleanFlag(undefined)).toBe(false);
  });
});
