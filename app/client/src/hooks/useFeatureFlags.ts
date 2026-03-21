import { useFeatureFlagContext } from '@/contexts/FeatureFlagContext';

export function useFeatureFlags() {
  return useFeatureFlagContext();
}
