import { ToggleButtonGroup, ToggleButton, Tooltip } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import ViewListIcon from '@mui/icons-material/ViewList';
import TableChartIcon from '@mui/icons-material/TableChart';

export type ViewMode = 'card' | 'list' | 'table';

const STORAGE_KEY = 'nextrung-view-mode';
const USER_CHOICE_KEY = 'nextrung-view-mode-user-set';

/** Returns true only if the user explicitly clicked the view toggle. */
export function hasExplicitViewModeChoice(): boolean {
  return localStorage.getItem(USER_CHOICE_KEY) === 'true';
}

export function getStoredViewMode(): ViewMode {
  if (hasExplicitViewModeChoice()) {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'card' || stored === 'list' || stored === 'table') return stored;
  }
  return 'card';
}

interface ViewModeToggleProps {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
  sx?: SxProps<Theme>;
}

export default function ViewModeToggle({ value, onChange, sx }: ViewModeToggleProps) {
  const handleChange = (_: React.MouseEvent<HTMLElement>, newMode: ViewMode | null) => {
    if (newMode) {
      localStorage.setItem(STORAGE_KEY, newMode);
      localStorage.setItem(USER_CHOICE_KEY, 'true');
      onChange(newMode);
    }
  };

  return (
    <ToggleButtonGroup
      value={value}
      exclusive
      onChange={handleChange}
      size="small"
      aria-label="view mode"
      sx={sx}
    >
      <ToggleButton value="card" aria-label="card view">
        <Tooltip title="Card view">
          <ViewModuleIcon fontSize="small" />
        </Tooltip>
      </ToggleButton>
      <ToggleButton value="list" aria-label="list view">
        <Tooltip title="List view">
          <ViewListIcon fontSize="small" />
        </Tooltip>
      </ToggleButton>
      <ToggleButton value="table" aria-label="table view">
        <Tooltip title="Table view">
          <TableChartIcon fontSize="small" />
        </Tooltip>
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
