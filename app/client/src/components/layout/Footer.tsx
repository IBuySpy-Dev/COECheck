import { Box, Typography } from '@mui/material';
import { tokens } from '@/theme/theme';

export default function Footer() {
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
        Milepost — Azure Practice Maturity Assessment &copy; {new Date().getFullYear()}
      </Typography>
    </Box>
  );
}
