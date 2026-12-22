import { Box, Link, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { tokens } from '@/theme/theme';

export default function Footer() {
  const navigate = useNavigate();

  return (
    <Box
      component="footer"
      sx={{
        py: 2,
        px: 3,
        textAlign: 'center',
        borderTop: `1px solid ${tokens.colors.outlineVariant}`,
        backgroundColor: tokens.colors.surfaceContainerLow,
      }}
    >
      <Typography variant="caption" color="text.secondary">
        NextRung — Organizational Maturity Assessment Platform &copy; {new Date().getFullYear()}
      </Typography>
      <Box component="nav" aria-label="Footer navigation" sx={{ display: 'inline-flex', gap: 2, ml: 2 }}>
        <Link component="button" variant="caption" onClick={() => navigate('/help-center')}>
          Help Center
        </Link>
      </Box>
    </Box>
  );
}
