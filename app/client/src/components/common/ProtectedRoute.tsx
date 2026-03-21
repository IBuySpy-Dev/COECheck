import { Navigate } from 'react-router-dom';
import { useAuthContext } from '@/auth/AuthProvider';
import { CircularProgress, Box } from '@mui/material';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'Assessment.Admin' | 'Assessment.Contributor' | 'Assessment.Reader';
}

export default function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { isAuthenticated, isInitialized, userInfo } = useAuthContext();

  if (!isInitialized) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && userInfo) {
    const hasRole = userInfo.roles.includes(requiredRole);
    const isAdmin = userInfo.roles.includes('Assessment.Admin');
    if (!hasRole && !isAdmin) {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
}
