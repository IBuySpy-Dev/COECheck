import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Toolbar, IconButton, Typography, Box, Avatar,
  Menu, MenuItem, Divider, Chip, ListItemIcon, ListItemText,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import { useAuthContext } from '@/auth/AuthProvider';
import { useRbac } from '@/hooks/useRbac';
import { tokens } from '@/theme/theme';

interface TopNavProps {
  onToggleSidebar: () => void;
}

export default function TopNav({ onToggleSidebar }: TopNavProps) {
  const navigate = useNavigate();
  const { userInfo, logout, isDevelopment } = useAuthContext();
  const { canManageUsers, privilegeLevel } = useRbac();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleMenuClose();
    await logout();
    navigate('/login');
  };

  const userName = userInfo?.profile?.name || 'User';
  const userInitials = userName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        height: tokens.layout.navbarHeight,
        backgroundColor: 'rgba(247, 249, 255, 0.85)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderBottom: `1px solid ${tokens.colors.outlineVariant}`,
        color: tokens.colors.onSurface,
        zIndex: (theme) => theme.zIndex.drawer + 1,
      }}
    >
      <Toolbar sx={{ height: '100%', minHeight: 'unset !important', gap: 1 }}>
        <IconButton onClick={onToggleSidebar} edge="start" aria-label="Toggle sidebar" sx={{ color: tokens.colors.onSurface }}>
          <MenuIcon />
        </IconButton>

        <Typography
          variant="h6"
          sx={{
            fontFamily: tokens.typography.fontFamily,
            fontWeight: 700,
            cursor: 'pointer',
            background: `linear-gradient(135deg, ${tokens.colors.primary}, ${tokens.colors.tertiary})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
          onClick={() => navigate('/')}
        >
          COECheck
        </Typography>

        <Box sx={{ flex: 1 }} />

        {isDevelopment && (
          <Chip label="DEV" size="small" color="warning" variant="outlined" />
        )}

        {userInfo && (
          <>
            <IconButton onClick={handleMenuOpen} sx={{ p: 0.5 }} aria-label="User menu">
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  bgcolor: tokens.colors.primary,
                  fontSize: '0.875rem',
                  fontWeight: 600,
                }}
              >
                {userInitials}
              </Avatar>
            </IconButton>

            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              slotProps={{
                paper: {
                  sx: { minWidth: 220, mt: 1 },
                },
              }}
            >
              <Box sx={{ px: 2, py: 1.5 }}>
                <Typography variant="subtitle2" fontWeight={600}>{userName}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {userInfo.profile.email}
                </Typography>
                <Box sx={{ mt: 0.5 }}>
                  <Chip label={privilegeLevel} size="small" color="primary" variant="outlined" />
                </Box>
              </Box>
              <Divider />
              <MenuItem onClick={() => { handleMenuClose(); navigate('/'); }}>
                <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon>
                <ListItemText>Profile</ListItemText>
              </MenuItem>
              {canManageUsers && (
                <MenuItem onClick={() => { handleMenuClose(); navigate('/admin'); }}>
                  <ListItemIcon><AdminPanelSettingsIcon fontSize="small" /></ListItemIcon>
                  <ListItemText>Admin</ListItemText>
                </MenuItem>
              )}
              <Divider />
              <MenuItem onClick={handleLogout}>
                <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                <ListItemText>Sign Out</ListItemText>
              </MenuItem>
            </Menu>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}
