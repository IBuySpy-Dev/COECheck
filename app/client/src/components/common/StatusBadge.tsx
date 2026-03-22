import { Chip, Tooltip } from '@mui/material';

interface StatusBadgeProps {
  status: 'ga' | 'preview' | 'experimental' | 'hidden';
}

const STATUS_CONFIG: Record<string, { label: string; color: 'info' | 'warning' | 'default'; tooltip: string }> = {
  preview: {
    label: 'Preview',
    color: 'info',
    tooltip: 'This feature is in Preview. It is functional but may change based on feedback.',
  },
  experimental: {
    label: 'Experimental',
    color: 'warning',
    tooltip: 'This feature is Experimental. It may be unstable and could change significantly or be removed.',
  },
};

/**
 * Small chip/badge that shows "Preview" (blue) or "Experimental" (orange)
 * next to page titles for non-GA features. Returns null for GA/hidden statuses.
 */
export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  if (!config) return null;

  return (
    <Tooltip title={config.tooltip} arrow>
      <Chip
        label={config.label}
        color={config.color}
        size="small"
        variant="outlined"
        sx={{ fontWeight: 600, fontSize: '0.65rem', height: 20, flexShrink: 0 }}
      />
    </Tooltip>
  );
}
