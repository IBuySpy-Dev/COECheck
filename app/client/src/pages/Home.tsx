import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Card, CardContent, CardActionArea,
  Button, Paper,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import SettingsIcon from '@mui/icons-material/Settings';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import GroupsIcon from '@mui/icons-material/Groups';
import SchoolIcon from '@mui/icons-material/School';
import { useAuthContext } from '@/auth/AuthProvider';
import { useRbac } from '@/hooks/useRbac';
import { tokens, pageHeaderGradient } from '@/theme/theme';

const FEATURES = [
  {
    title: 'Start Assessment',
    description: 'Begin a new maturity assessment for your team or practice area.',
    icon: AddCircleOutlineIcon,
    path: '/assessment/new',
    color: tokens.colors.primary,
  },
  {
    title: 'View Dashboard',
    description: 'Track progress and review completed assessments.',
    icon: DashboardIcon,
    path: '/dashboard',
    color: tokens.colors.secondary,
  },
  {
    title: 'Help Center',
    description: 'Documentation, guides, and best practices.',
    icon: HelpOutlineIcon,
    path: '/help-center',
    color: tokens.colors.tertiary,
  },
];

const HIGHLIGHTS = [
  { icon: TrendingUpIcon, label: 'Track Maturity', description: 'Measure growth across readiness, delivery, and business development' },
  { icon: GroupsIcon, label: 'Team Collaboration', description: 'Assess capabilities across your organization' },
  { icon: SchoolIcon, label: 'Guided Resources', description: 'Get actionable next steps and curated learning paths' },
];

export default function Home() {
  const navigate = useNavigate();
  const { userInfo } = useAuthContext();
  const { canManageUsers, canCreateAssessment } = useRbac();

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <Box>
      {/* Hero section */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 },
          mb: 3,
          borderRadius: 3,
          background: pageHeaderGradient(),
        }}
      >
        <Typography variant="h4" component="h1" fontWeight={700} gutterBottom>
          {greeting()}, {userInfo?.profile?.name?.split(' ')[0] || 'there'}!
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 600 }}>
          Welcome to NextRung — your platform for organizational maturity assessment and continuous improvement.
          Evaluate your team's capabilities and get personalized recommendations.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          {canCreateAssessment && (
            <Button
              variant="contained"
              size="large"
              startIcon={<AddCircleOutlineIcon />}
              onClick={() => navigate('/assessment/new')}
            >
              New Assessment
            </Button>
          )}
          <Button
            variant={canCreateAssessment ? 'outlined' : 'contained'}
            size="large"
            startIcon={<DashboardIcon />}
            onClick={() => navigate('/dashboard')}
          >
            View Dashboard
          </Button>
        </Box>
      </Paper>

      {/* Feature cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {FEATURES
          .filter(f => f.path !== '/assessment/new' || canCreateAssessment)
          .map(({ title, description, icon: Icon, path, color }) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={title}>
            <Card elevation={0} sx={{ height: '100%', border: `1px solid ${tokens.colors.outlineVariant}` }}>
              <CardActionArea onClick={() => navigate(path)} sx={{ height: '100%' }} aria-label={`${title}: ${description}`}>
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: `${color}14`,
                      mb: 2,
                    }}
                  >
                    <Icon sx={{ color, fontSize: 28 }} />
                  </Box>
                  <Typography variant="h6" component="h2" fontWeight={600} gutterBottom>
                    {title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {description}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}

        {canManageUsers && (
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Card elevation={0} sx={{ height: '100%', border: `1px solid ${tokens.colors.outlineVariant}` }}>
              <CardActionArea onClick={() => navigate('/admin')} sx={{ height: '100%' }} aria-label="Admin Panel: Manage assessments, users, and system configuration.">
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: `${tokens.colors.error}14`,
                      mb: 2,
                    }}
                  >
                    <SettingsIcon sx={{ color: tokens.colors.error, fontSize: 28 }} />
                  </Box>
                  <Typography variant="h6" component="h2" fontWeight={600} gutterBottom>
                    Admin Panel
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Manage assessments, users, and system configuration.
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        )}
      </Grid>

      {/* Highlights */}
      <Typography variant="h6" component="h2" fontWeight={600} sx={{ mb: 2 }}>
        What NextRung Offers
      </Typography>
      <Grid container spacing={2}>
        {HIGHLIGHTS.map(({ icon: Icon, label, description }) => (
          <Grid size={{ xs: 12, md: 4 }} key={label}>
            <Box sx={{ display: 'flex', gap: 2, p: 2 }}>
              <Icon sx={{ color: tokens.colors.primary, fontSize: 24, mt: 0.5 }} />
              <Box>
                <Typography variant="subtitle2" component="h3" fontWeight={600}>{label}</Typography>
                <Typography variant="body2" color="text.secondary">{description}</Typography>
              </Box>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
