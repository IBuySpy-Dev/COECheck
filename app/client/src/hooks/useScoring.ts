import { useCallback, useMemo, useRef } from 'react';
import type { AssessmentSchema } from '@/types/assessment';

interface ScoringConfig {
  type: string;
  scale: { min: number; max: number; normalizeTo: number; divideBy: number };
  labels: Record<string, string>;
}

export function useScoring() {
  const configCache = useRef<Map<string, ScoringConfig>>(new Map());

  const getScoringConfig = useCallback((schema: AssessmentSchema): ScoringConfig | null => {
    if (!schema.scoring) return null;
    const cacheKey = `${schema.scoring.type}-${schema.version}`;
    if (configCache.current.has(cacheKey)) {
      return configCache.current.get(cacheKey)!;
    }
    const config = schema.scoring;
    configCache.current.set(cacheKey, config);
    return config;
  }, []);

  const normalizeScore = useCallback((rawScore: number, config: ScoringConfig): number => {
    if (config.scale.divideBy === 0) return 0;
    const normalized = rawScore / config.scale.divideBy;
    const { min, max, normalizeTo } = config.scale;
    if (normalizeTo && max > min) {
      return ((normalized - min) / (max - min)) * normalizeTo;
    }
    return normalized;
  }, []);

  const getScoreLabel = useCallback((score: number, config: ScoringConfig): string => {
    const normalizedScore = Math.round(score / config.scale.divideBy);
    return config.labels[String(normalizedScore)] || config.labels[String(score)] || 'Unknown';
  }, []);

  const calculateSectionAverage = useCallback((scores: Record<string, number>): number => {
    const values = Object.values(scores).filter(v => typeof v === 'number' && !isNaN(v));
    if (values.length === 0) return 0;
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }, []);

  return useMemo(() => ({
    getScoringConfig,
    normalizeScore,
    getScoreLabel,
    calculateSectionAverage,
  }), [getScoringConfig, normalizeScore, getScoreLabel, calculateSectionAverage]);
}
