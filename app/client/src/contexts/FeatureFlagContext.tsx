import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { featureFlagApi, type FeatureFlag } from '@/api/feature-flags';

interface FeatureFlagContextType {
  flags: FeatureFlag[];
  loading: boolean;
  isEnabled: (name: string) => boolean;
  getStatus: (name: string) => string;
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
      console.warn('Failed to load feature flags, using empty defaults:', err);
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
    return flag?.enabled ?? true; // default to enabled if flag not found
  }, [flags]);

  const getStatus = useCallback((name: string) => {
    const flag = flags.find(f => f.name === name);
    return flag?.status ?? 'ga';
  }, [flags]);

  const getFlag = useCallback((name: string) => {
    return flags.find(f => f.name === name);
  }, [flags]);

  return (
    <FeatureFlagContext.Provider value={{ flags, loading, isEnabled, getStatus, getFlag, refresh: fetchFlags }}>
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
