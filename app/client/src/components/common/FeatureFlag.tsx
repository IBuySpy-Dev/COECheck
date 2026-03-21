import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';

interface FeatureFlagProps {
  name: string;
  children: ReactNode;
  /** Shown when the feature is disabled. Defaults to nothing. */
  fallback?: ReactNode;
}

/**
 * Wrapper component — only renders children if the named feature flag is enabled.
 */
export default function FeatureFlag({ name, children, fallback = null }: FeatureFlagProps) {
  const { isEnabled, loading } = useFeatureFlags();

  if (loading) {
    return null;
  }

  if (!isEnabled(name)) {
    return <>{fallback}</>;
  }

  return <Box data-feature-flag={name}>{children}</Box>;
}
