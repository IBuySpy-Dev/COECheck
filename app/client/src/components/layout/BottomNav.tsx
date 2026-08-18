import { useLocation, useNavigate } from 'react-router-dom';
import { Paper, BottomNavigation, BottomNavigationAction } from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { tokens } from '@/theme/theme';

const NAV_ITEMS = [
  { path: '/', label: 'Home', icon: <HomeIcon /> },
  { path: '/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
  { path: '/assessment/new', label: 'New', icon: <AddCircleOutlineIcon /> },
  { path: '/help-center', label: 'Help', icon: <HelpOutlineIcon /> },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  const currentIndex = NAV_ITEMS.findIndex(item => {
    if (item.path === '/') return location.pathname === '/' || location.pathname === '';
    return location.pathname.startsWith(item.path);
  });

  return (
    <Paper
      component="nav"
      aria-label="Mobile navigation"
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        paddingBottom: 'env(safe-area-inset-bottom)',
        zIndex: 1100,
        borderTop: `1px solid ${tokens.colors.outlineVariant}`,
      }}
      elevation={3}
    >
      <BottomNavigation
        value={currentIndex}
        onChange={(_, newValue) => {
          const item = NAV_ITEMS[newValue];
          if (item) navigate(item.path);
        }}
        sx={{
          height: tokens.layout.bottomNavHeight,
          minHeight: tokens.layout.bottomNavHeight,
          backgroundColor: tokens.colors.surfaceContainerLow,
          '& .Mui-selected': {
            color: `${tokens.colors.primary} !important`,
          },
        }}
      >
        {NAV_ITEMS.map(({ label, icon }) => (
          <BottomNavigationAction key={label} label={label} icon={icon} />
        ))}
      </BottomNavigation>
    </Paper>
  );
}
