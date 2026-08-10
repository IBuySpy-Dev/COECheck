import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';

interface FeatureFlagProps {
  name: string;
  children: ReactNode;
  /** Shown when the feature is disabled. Defaults to nothing (hide). */
  fallback?: ReactNode;
}

/**
 * Wrapper — only renders children if the named feature flag is enabled.
 * Fail-closed: unknown flags are treated as disabled (#583).
 * degradeMode=disable keeps children in DOM but inert (aria-disabled).
 */
export default function FeatureFlag({ name, children, fallback = null }: FeatureFlagProps) {
  const { isEnabled, loading, getDegradeMode } = useFeatureFlags();

  if (loading) {
    return null;
  }

  if (isEnabled(name)) {
    return <Box data-feature-flag={name}>{children}</Box>;
  }

  const mode = getDegradeMode(name);
  if (mode === 'disable') {
    return (
      <Box data-feature-flag={name} data-degrade="disable" aria-disabled="true" sx={{ opacity: 0.5, pointerEvents: 'none' }}>
        {children}
      </Box>
    );
  }

  // hide | hard-block | readonly | fallback → use fallback slot (default null)
  return <>{fallback}</>;
}
