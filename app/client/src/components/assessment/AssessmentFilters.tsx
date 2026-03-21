import { useState, useEffect, useCallback } from 'react';
import {
  Box, TextField, FormControl, InputLabel, Select, MenuItem,
  InputAdornment,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

export interface FilterState {
  search: string;
  status: string;
  type: string;
  sortBy: string;
}

interface AssessmentFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  availableTypes: string[];
}

export default function AssessmentFilters({ filters, onChange, availableTypes }: AssessmentFiltersProps) {
  const [searchInput, setSearchInput] = useState(filters.search);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.search) {
        onChange({ ...filters, search: searchInput });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, filters, onChange]);

  const handleSelectChange = useCallback((field: keyof FilterState) =>
    (e: SelectChangeEvent) => {
      onChange({ ...filters, [field]: e.target.value });
    }, [filters, onChange]);

  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
      <TextField
        size="small"
        placeholder="Search assessments..."
        value={searchInput}
        onChange={e => setSearchInput(e.target.value)}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
        sx={{ minWidth: 220 }}
      />
      <FormControl size="small" sx={{ minWidth: 140 }}>
        <InputLabel>Status</InputLabel>
        <Select value={filters.status} label="Status" onChange={handleSelectChange('status')}>
          <MenuItem value="all">All</MenuItem>
          <MenuItem value="draft">Draft</MenuItem>
          <MenuItem value="in-progress">In Progress</MenuItem>
          <MenuItem value="completed">Completed</MenuItem>
          <MenuItem value="submitted">Submitted</MenuItem>
        </Select>
      </FormControl>
      {availableTypes.length > 0 && (
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Type</InputLabel>
          <Select value={filters.type} label="Type" onChange={handleSelectChange('type')}>
            <MenuItem value="all">All Types</MenuItem>
            {availableTypes.map(t => (
              <MenuItem key={t} value={t}>{t}</MenuItem>
            ))}
          </Select>
        </FormControl>
      )}
      <FormControl size="small" sx={{ minWidth: 160 }}>
        <InputLabel>Sort By</InputLabel>
        <Select value={filters.sortBy} label="Sort By" onChange={handleSelectChange('sortBy')}>
          <MenuItem value="lastUpdated">Last Modified</MenuItem>
          <MenuItem value="created">Date Created</MenuItem>
          <MenuItem value="title">Name</MenuItem>
          <MenuItem value="status">Status</MenuItem>
        </Select>
      </FormControl>
    </Box>
  );
}
