import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Card, CardContent, CardActionArea,
  Paper, Alert,
} from '@mui/material';
import CategoryIcon from '@mui/icons-material/Category';
import AssessmentIcon from '@mui/icons-material/Assessment';
import PeopleIcon from '@mui/icons-material/People';
import SettingsIcon from '@mui/icons-material/Settings';
import { assessmentApi } from '@/api/assessments';
import { assessmentTypeApi } from '@/api/types';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import { tokens } from '@/theme/theme';

interface AdminStats {
  totalAssessments: number;
  totalTypes: number;
}

export default function Admin() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats>({ totalAssessments: 0, totalTypes: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      assessmentApi.getAll().catch(() => []),
      assessmentTypeApi.getAll().catch(() => []),
    ])
      .then(([assessments, types]) => {
        setStats({
          totalAssessments: Array.isArray(assessments) ? assessments.length : 0,
          totalTypes: Array.isArray(types) ? types.length : 0,
        });
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Loading admin panel..." />;

  const adminCards = [
    {
      title: 'Assessment Types',
      description: `Manage ${stats.totalTypes} assessment type(s). Create, edit, publish, and set defaults.`,
      icon: CategoryIcon,
      path: '/admin/types',
      color: tokens.colors.primary,
    },
    {
      title: 'All Assessments',
      description: `${stats.totalAssessments} total assessment(s) across all users.`,
      icon: AssessmentIcon,
      path: '/dashboard',
      color: tokens.colors.secondary,
    },
    {
      title: 'User Management',
      description: 'Manage user roles and permissions via Azure AD.',
      icon: PeopleIcon,
      path: '#',
      color: tokens.colors.tertiary,
      disabled: true,
    },
    {
      title: 'System Configuration',
      description: 'Environment settings, database, and deployment configuration.',
      icon: SettingsIcon,
      path: '#',
      color: tokens.colors.error,
      disabled: true,
    },
  ];

  return (
    <Box>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 },
          mb: 3,
          borderRadius: 3,
          background: `linear-gradient(135deg, ${tokens.colors.errorContainer} 0%, ${tokens.colors.surface} 100%)`,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <SettingsIcon sx={{ fontSize: 32, color: tokens.colors.error }} />
          <Typography variant="h4" fontWeight={700}>Admin Panel</Typography>
        </Box>
        <Typography variant="body1" color="text.secondary">
          Manage assessments, types, users, and system configuration.
        </Typography>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={3}>
        {adminCards.map(({ title, description, icon: Icon, path, color, disabled }) => (
          <Grid size={{ xs: 12, sm: 6 }} key={title}>
            <Card
              elevation={0}
              sx={{
                border: `1px solid ${tokens.colors.outlineVariant}`,
                opacity: disabled ? 0.6 : 1,
                height: '100%',
              }}
            >
              <CardActionArea
                onClick={() => !disabled && navigate(path)}
                disabled={disabled}
                sx={{ height: '100%' }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      width: 48, height: 48, borderRadius: 2,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      backgroundColor: `${color}14`, mb: 2,
                    }}
                  >
                    <Icon sx={{ color, fontSize: 28 }} />
                  </Box>
                  <Typography variant="h6" fontWeight={600} gutterBottom>{title}</Typography>
                  <Typography variant="body2" color="text.secondary">{description}</Typography>
                  {disabled && (
                    <Typography variant="caption" color="text.disabled" sx={{ mt: 1, display: 'block' }}>
                      Coming soon — managed via Azure AD
                    </Typography>
                  )}
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
