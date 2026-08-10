import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { featureFlagApi, type FeatureFlag } from '@/api/feature-flags';

export type DegradeMode = 'hide' | 'disable' | 'readonly' | 'fallback' | 'hard-block';

interface FeatureFlagContextType {
  flags: FeatureFlag[];
  loading: boolean;
  /** Fail-closed: unknown / missing flags are disabled (#583). */
  isEnabled: (name: string) => boolean;
  getStatus: (name: string) => string;
  getDegradeMode: (name: string) => DegradeMode;
  getFlag: (name: string) => FeatureFlag | undefined;
  refresh: () => Promise<void>;
}

const FeatureFlagContext = createContext<FeatureFlagContextType | null>(null);

export function FeatureFlagProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFlags = useCallback(async () => {
    try {
      setLoading(true);
      const data = await featureFlagApi.getFlags();
      setFlags(data);
    } catch (err) {
      // Fail closed: empty list means isEnabled → false for all commercial IDs
      console.warn('Failed to load feature flags, denying gated surfaces:', err);
      setFlags([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFlags();
  }, [fetchFlags]);

  const isEnabled = useCallback((name: string) => {
    const flag = flags.find(f => f.name === name);
    // Missing flag ≠ enabled (ADR-005 / #583)
    return flag?.enabled === true;
  }, [flags]);

  const getStatus = useCallback((name: string) => {
    const flag = flags.find(f => f.name === name);
    return flag?.status ?? 'hidden';
  }, [flags]);

  const getDegradeMode = useCallback((name: string): DegradeMode => {
    const flag = flags.find(f => f.name === name);
    const mode = flag?.degradeMode;
    if (mode === 'hide' || mode === 'disable' || mode === 'readonly' || mode === 'fallback' || mode === 'hard-block') {
      return mode;
    }
    return 'hide';
  }, [flags]);

  const getFlag = useCallback((name: string) => {
    return flags.find(f => f.name === name);
  }, [flags]);

  return (
    <FeatureFlagContext.Provider value={{ flags, loading, isEnabled, getStatus, getDegradeMode, getFlag, refresh: fetchFlags }}>
      {children}
    </FeatureFlagContext.Provider>
  );
}

export function useFeatureFlagContext() {
  const ctx = useContext(FeatureFlagContext);
  if (!ctx) {
    throw new Error('useFeatureFlagContext must be used within a FeatureFlagProvider');
  }
  return ctx;
}
