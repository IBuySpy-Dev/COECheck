import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Toolbar, IconButton, Typography, Box, Avatar,
  Menu, MenuItem, Divider, Chip, ListItemIcon, ListItemText,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import GroupsIcon from '@mui/icons-material/Groups';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import CheckIcon from '@mui/icons-material/Check';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import HomeIcon from '@mui/icons-material/Home';
import { useAuthContext } from '@/auth/AuthProvider';
import { useRbac } from '@/hooks/useRbac';
import { API_BASE } from '@/config/api';
import { tokens } from '@/theme/theme';

interface DevUser {
  key: string;
  name: string;
  roles: string[];
  isCurrent: boolean;
}

interface TopNavProps {
  onToggleSidebar: () => void;
}

export default function TopNav({ onToggleSidebar }: TopNavProps) {
  const navigate = useNavigate();
  const { userInfo, logout, isDevelopment, switchUser } = useAuthContext();
  const { canManageUsers, privilegeLevel } = useRbac();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [devUsers, setDevUsers] = useState<DevUser[]>([]);

  // Load dev users when in development mode
  useEffect(() => {
    if (!isDevelopment) return;
    fetch(`${API_BASE}/dev/users`)
      .then(r => r.json())
      .then(data => setDevUsers(data.users || []))
      .catch(() => {});
  }, [isDevelopment]);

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

  const handleSwitchUser = async (userKey: string) => {
    handleMenuClose();
    await switchUser(userKey);
    // Update which user is current in the local list
    setDevUsers(prev => prev.map(u => ({ ...u, isCurrent: u.key === userKey })));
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
          component="a"
          variant="h6"
          role="link"
          tabIndex={0}
          aria-label="NextRung — Go to home page"
          sx={{
            fontFamily: tokens.typography.fontFamily,
            fontWeight: 700,
            cursor: 'pointer',
            textDecoration: 'none',
            background: `linear-gradient(135deg, ${tokens.colors.primary}, ${tokens.colors.tertiary})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            '&:focus-visible': {
              outline: `2px solid ${tokens.colors.primary}`,
              outlineOffset: 4,
              borderRadius: 1,
            },
          }}
          onClick={() => navigate('/')}
          onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/'); } }}
        >
          NextRung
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
                <ListItemIcon><HomeIcon fontSize="small" /></ListItemIcon>
                <ListItemText>Home</ListItemText>
              </MenuItem>
              {canManageUsers && (
                <MenuItem onClick={() => { handleMenuClose(); navigate('/admin'); }}>
                  <ListItemIcon><AdminPanelSettingsIcon fontSize="small" /></ListItemIcon>
                  <ListItemText>Admin Console</ListItemText>
                </MenuItem>
              )}
              {/* #664 — production: roles come from Entra; surface RBAC admin paths instead of silent omission.
                  MUI Menu rejects Fragments — emit plain children (no <>...</>). */}
              {canManageUsers && !isDevelopment && (
                <Divider key="role-access-divider" />
              )}
              {canManageUsers && !isDevelopment && (
                <Box key="role-access-label" sx={{ px: 2, py: 0.5 }} component="li" aria-hidden={false}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <ManageAccountsIcon sx={{ fontSize: 14 }} /> Role access
                  </Typography>
                </Box>
              )}
              {canManageUsers && !isDevelopment && (
                <MenuItem
                  key="group-mappings"
                  onClick={() => { handleMenuClose(); navigate('/admin/group-mappings'); }}
                  dense
                  aria-label="Open group role mappings"
                >
                  <ListItemIcon><GroupsIcon fontSize="small" /></ListItemIcon>
                  <ListItemText
                    primary="Group role mappings"
                    secondary="Map Entra groups to app roles"
                    primaryTypographyProps={{ variant: 'body2' }}
                    secondaryTypographyProps={{ variant: 'caption' }}
                  />
                </MenuItem>
              )}
              {canManageUsers && !isDevelopment && (
                <MenuItem
                  key="user-management"
                  onClick={() => { handleMenuClose(); navigate('/admin/users'); }}
                  dense
                  aria-label="Open user management"
                >
                  <ListItemIcon><ManageAccountsIcon fontSize="small" /></ListItemIcon>
                  <ListItemText
                    primary="User management"
                    secondary="View users and assigned roles"
                    primaryTypographyProps={{ variant: 'body2' }}
                    secondaryTypographyProps={{ variant: 'caption' }}
                  />
                </MenuItem>
              )}
              {isDevelopment && devUsers.length > 0 && (
                <Divider key="dev-role-divider" />
              )}
              {isDevelopment && devUsers.length > 0 && (
                <Box key="dev-role-label" sx={{ px: 2, py: 0.5 }} component="li">
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <SwapHorizIcon sx={{ fontSize: 14 }} /> Role picker (dev)
                  </Typography>
                </Box>
              )}
              {isDevelopment && devUsers.map(u => (
                <MenuItem
                  key={u.key}
                  onClick={() => handleSwitchUser(u.key)}
                  selected={u.isCurrent}
                  aria-selected={u.isCurrent}
                  dense
                >
                  <ListItemIcon>
                    {u.isCurrent ? <CheckIcon fontSize="small" color="primary" /> : <PersonIcon fontSize="small" />}
                  </ListItemIcon>
                  <ListItemText
                    primary={u.name}
                    secondary={Array.isArray(u.roles) ? u.roles.map(r => r.replace('Assessment.', '')).join(', ') : String(u.roles || '')}
                    primaryTypographyProps={{ variant: 'body2' }}
                    secondaryTypographyProps={{ variant: 'caption' }}
                  />
                </MenuItem>
              ))}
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
