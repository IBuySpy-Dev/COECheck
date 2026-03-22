import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Typography, Paper, Container } from '@mui/material';
import { useAuthContext } from '@/auth/AuthProvider';
import { tokens } from '@/theme/theme';

export default function Login() {
  const navigate = useNavigate();
  const { isAuthenticated, isInitialized, login, isDevelopment } = useAuthContext();

  useEffect(() => {
    if (isInitialized && isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, isInitialized, navigate]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: `linear-gradient(135deg, ${tokens.colors.primaryContainer} 0%, ${tokens.colors.surface} 50%, ${tokens.colors.tertiaryContainer} 100%)`,
        p: 2,
      }}
    >
      <Container maxWidth="sm">
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, md: 5 },
            borderRadius: 4,
            textAlign: 'center',
            boxShadow: tokens.shadows.lg,
          }}
        >
          <Typography
            variant="h3"
            sx={{
              fontWeight: 800,
              mb: 1,
              background: `linear-gradient(135deg, ${tokens.colors.primary}, ${tokens.colors.tertiary})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            NextRung
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
            Organizational Maturity Assessment Platform
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
            Evaluate organizational readiness, delivery capabilities, and business development maturity.
          </Typography>

          <Button
            variant="contained"
            size="large"
            onClick={login}
            sx={{
              px: 6,
              py: 1.5,
              fontSize: '1rem',
              borderRadius: 7,
            }}
          >
            {isDevelopment ? 'Continue as Developer' : 'Sign in with Microsoft'}
          </Button>

          {isDevelopment && (
            <Typography variant="caption" display="block" sx={{ mt: 2 }} color="warning.main">
              Development Mode — Mock Authentication
            </Typography>
          )}
        </Paper>
      </Container>
    </Box>
  );
}
