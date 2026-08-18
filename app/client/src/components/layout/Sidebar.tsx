import { useLocation, useNavigate } from 'react-router-dom';
import {
  Drawer, List, ListItemButton, ListItemIcon, ListItemText,
  Box, Backdrop, Tooltip, Typography,
} from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import SettingsIcon from '@mui/icons-material/Settings';
import StorageIcon from '@mui/icons-material/Storage';
import PeopleIcon from '@mui/icons-material/People';
import HistoryIcon from '@mui/icons-material/History';
import TuneIcon from '@mui/icons-material/Tune';
import BuildIcon from '@mui/icons-material/Build';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import FlagIcon from '@mui/icons-material/Flag';
import GroupsIcon from '@mui/icons-material/Groups';
import WorkspacesIcon from '@mui/icons-material/Workspaces';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { useRbac } from '@/hooks/useRbac';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';
import { tokens } from '@/theme/theme';

interface SidebarProps {
  open: boolean;
  collapsed: boolean;
  isMobile: boolean;
  onClose: () => void;
}

interface NavItem {
  path: string;
  label: string;
  icon: typeof HomeIcon;
  flag?: string;
}

const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Home', icon: HomeIcon },
  { path: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
  { path: '/assessment/new', label: 'New Assessment', icon: AddCircleOutlineIcon },
  // Single help entry (#663) — /help redirects to Help Center
  { path: '/help-center', label: 'Help Center', icon: HelpOutlineIcon },
  { path: '/groups', label: 'Groups', icon: WorkspacesIcon },
  { path: '/supplier-history', label: 'Performance History', icon: TrendingUpIcon },
];

const ADMIN_NAV_ITEMS: NavItem[] = [
  { path: '/admin', label: 'Admin', icon: SettingsIcon },
  { path: '/admin/toolkit', label: 'Authoring Toolkit', icon: BuildIcon, flag: 'authoring-toolkit' },
  { path: '/admin/ai-create', label: 'AI Creator', icon: AutoAwesomeIcon, flag: 'authoring-toolkit' },
  { path: '/admin/users', label: 'User Management', icon: PeopleIcon, flag: 'user-management' },
  { path: '/admin/group-mappings', label: 'Group Mappings', icon: GroupsIcon, flag: 'user-management' },
  { path: '/admin/teams', label: 'Teams', icon: GroupsIcon, flag: 'user-management' },
  { path: '/admin/activity', label: 'Activity Log', icon: HistoryIcon, flag: 'activity-log' },
  { path: '/admin/system', label: 'System Setup', icon: StorageIcon, flag: 'system-setup' },
  { path: '/admin/config', label: 'Configuration', icon: TuneIcon, flag: 'system-config' },
  { path: '/admin/flags', label: 'Feature Flags', icon: FlagIcon },
];

export default function Sidebar({ open, collapsed, isMobile, onClose }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { canManageUsers, canCreateAssessment } = useRbac();
  const { isEnabled, getStatus } = useFeatureFlags();

  const items = NAV_ITEMS
    .filter(item => item.path !== '/assessment/new' || canCreateAssessment)
    .concat(canManageUsers
      ? ADMIN_NAV_ITEMS.filter(item => !item.flag || isEnabled(item.flag))
      : []);

  const width = collapsed ? tokens.layout.sidebarCollapsedWidth : tokens.layout.sidebarWidth;

  const handleNavigate = (path: string) => {
    navigate(path);
    if (isMobile) onClose();
  };

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/' || location.pathname === '';
    return location.pathname.startsWith(path);
  };

  const drawerContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: `linear-gradient(180deg, ${tokens.colors.surfaceContainerLow} 0%, ${tokens.colors.surface} 100%)`,
        pt: 1,
      }}
    >
      <Box component="nav" aria-label="Primary navigation" sx={{ flex: 1 }}>
      <List sx={{ px: collapsed ? 0.5 : 1 }}>
        {items.map(({ path, label, icon: Icon, flag }) => {
          const status = flag ? getStatus(flag) : 'ga';
          return (
          <Tooltip key={path} title={collapsed ? label : ''} placement="right" arrow>
            <ListItemButton
              onClick={() => handleNavigate(path)}
              selected={isActive(path)}
              sx={{
                borderRadius: 2,
                mb: 0.75,
                mx: collapsed ? 0.5 : 1,
                justifyContent: collapsed ? 'center' : 'flex-start',
                px: collapsed ? 1.5 : 2,
                minHeight: 48,
                '&.Mui-selected': {
                  backgroundColor: tokens.colors.primaryContainer,
                  color: tokens.colors.onPrimaryContainer,
                  '&:hover': {
                    backgroundColor: tokens.colors.primaryContainer,
                  },
                },
                '&:hover': {
                  backgroundColor: 'rgba(0, 99, 135, 0.08)',
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: collapsed ? 'unset' : 40,
                  color: isActive(path) ? tokens.colors.primary : tokens.colors.onSurfaceVariant,
                }}
              >
                <Icon />
              </ListItemIcon>
              {!collapsed && (
                <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                  <ListItemText
                    primary={label}
                    primaryTypographyProps={{
                      fontWeight: isActive(path) ? 600 : 400,
                      fontSize: '0.875rem',
                      noWrap: true,
                    }}
                    sx={{ flex: 1, minWidth: 0, my: 0 }}
                  />
                  {(status === 'preview' || status === 'experimental') && (
                    <Typography
                      variant="caption"
                      sx={{
                        fontSize: '0.6rem',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: status === 'preview' ? tokens.colors.primary : 'warning.main',
                        lineHeight: 1,
                        mt: -0.25,
                      }}
                    >
                      {status === 'preview' ? '● Preview' : '● Experimental'}
                    </Typography>
                  )}
                </Box>
              )}
            </ListItemButton>
          </Tooltip>
          );
        })}
      </List>
      </Box>
    </Box>
  );

  if (isMobile) {
    return (
      <>
        <Backdrop
          open={open}
          onClick={onClose}
          sx={{ zIndex: (theme) => theme.zIndex.drawer - 1 }}
        />
        <Drawer
          variant="temporary"
          open={open}
          onClose={onClose}
          sx={{
            '& .MuiDrawer-paper': {
              width: tokens.layout.sidebarWidth,
              top: `${tokens.layout.navbarHeight}px`,
              height: `calc(100% - ${tokens.layout.navbarHeight}px)`,
              borderRight: 'none',
              boxShadow: tokens.shadows.lg,
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </>
    );
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        width,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width,
          top: `${tokens.layout.navbarHeight}px`,
          height: `calc(100% - ${tokens.layout.navbarHeight}px)`,
          borderRight: 'none',
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          overflowX: 'hidden',
          boxShadow: 'none',
        },
      }}
    >
      {drawerContent}
    </Drawer>
  );
}
