import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { useScoring } from '../../../src/hooks/useScoring';

describe('useScoring', () => {
  it('returns scoring utility functions', () => {
    const { result } = renderHook(() => useScoring());
    expect(typeof result.current.getScoringConfig).toBe('function');
    expect(typeof result.current.normalizeScore).toBe('function');
    expect(typeof result.current.getScoreLabel).toBe('function');
    expect(typeof result.current.calculateSectionAverage).toBe('function');
  });

  it('calculates section average correctly', () => {
    const { result } = renderHook(() => useScoring());
    const avg = result.current.calculateSectionAverage({ a: 2, b: 4, c: 6 });
    expect(avg).toBe(4);
  });

  it('handles empty scores', () => {
    const { result } = renderHook(() => useScoring());
    const avg = result.current.calculateSectionAverage({});
    expect(avg).toBe(0);
  });

  it('gets score label from config', () => {
    const { result } = renderHook(() => useScoring());
    const config = {
      type: 'traditional',
      scale: { min: 1, max: 4, normalizeTo: 4, divideBy: 1 },
      labels: { '1': 'Beginning', '2': 'Developing', '3': 'Defined', '4': 'Optimized' },
    };
    expect(result.current.getScoreLabel(2, config)).toBe('Developing');
  });
});
