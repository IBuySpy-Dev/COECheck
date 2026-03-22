import { Box } from '@mui/material';
import type { ReactNode } from 'react';

interface ResponsiveTableProps {
  children: ReactNode;
}

/** Wraps a Table in a horizontally-scrollable container for mobile */
export default function ResponsiveTable({ children }: ResponsiveTableProps) {
  return (
    <Box sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', mx: { xs: -2, md: 0 } }}>
      {children}
    </Box>
  );
}
