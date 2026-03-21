import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { Box, useMediaQuery } from '@mui/material';
import TopNav from './TopNav';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';
import Footer from './Footer';
import { tokens } from '@/theme/theme';

const MOBILE_BREAKPOINT = 992;

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const isMobile = useMediaQuery(`(max-width:${MOBILE_BREAKPOINT - 1}px)`);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT) return false;
    return localStorage.getItem('sidebarOpen') !== 'false';
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Close mobile sidebar on viewport change
  useEffect(() => {
    if (!isMobile) {
      setMobileSidebarOpen(false);
    }
  }, [isMobile]);

  const toggleSidebar = useCallback(() => {
    if (isMobile) {
      setMobileSidebarOpen(prev => !prev);
    } else {
      setSidebarOpen(prev => {
        const newState = !prev;
        localStorage.setItem('sidebarOpen', String(newState));
        return newState;
      });
    }
  }, [isMobile]);

  const closeMobileSidebar = useCallback(() => {
    setMobileSidebarOpen(false);
  }, []);

  const sidebarWidth = sidebarOpen ? tokens.layout.sidebarWidth : tokens.layout.sidebarCollapsedWidth;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <TopNav onToggleSidebar={toggleSidebar} />

      <Box sx={{ display: 'flex', flex: 1, pt: `${tokens.layout.navbarHeight}px` }}>
        <Sidebar
          open={isMobile ? mobileSidebarOpen : sidebarOpen}
          collapsed={!sidebarOpen && !isMobile}
          isMobile={isMobile}
          onClose={closeMobileSidebar}
        />

        <Box
          component="main"
          sx={{
            flex: 1,
            ml: isMobile ? 0 : `${sidebarWidth}px`,
            transition: 'margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            pb: isMobile ? `${tokens.layout.bottomNavHeight + 16}px` : 0,
            minHeight: `calc(100vh - ${tokens.layout.navbarHeight}px)`,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Box sx={{ flex: 1, px: { xs: 2, md: 2.5 }, py: { xs: 1.5, md: 2 } }}>
            {children}
          </Box>
          {!isMobile && <Footer />}
        </Box>
      </Box>

      {isMobile && <BottomNav />}
    </Box>
  );
}
