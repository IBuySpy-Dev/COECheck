import { useMemo } from 'react';
import { useAuthContext } from '@/auth/AuthProvider';
import type { AppRole, RbacPermissions } from '@/types/user';

const ROLE_HIERARCHY: Record<AppRole, number> = {
  'Assessment.Admin': 3,
  'Assessment.Contributor': 2,
  'Assessment.Reader': 1,
};

export function useRbac(): RbacPermissions {
  const { userInfo, isInitialized } = useAuthContext();

  return useMemo(() => {
    if (!isInitialized || !userInfo) {
      return {
        canViewAssessment: false,
        canCreateAssessment: false,
        canEditAssessment: false,
        canDeleteAssessment: false,
        canExportData: false,
        canManageUsers: false,
        privilegeLevel: 'reader' as const,
        isInitialized: false,
      };
    }

    const roles = userInfo.roles || ['Assessment.Reader'];
    const hasRole = (role: AppRole) => roles.includes(role);
    const isAdmin = hasRole('Assessment.Admin');
    const isContributor = hasRole('Assessment.Contributor') || isAdmin;

    const privilegeLevel = isAdmin ? 'admin' : isContributor ? 'contributor' : 'reader';

    return {
      canViewAssessment: true,
      canCreateAssessment: isContributor,
      canEditAssessment: isContributor,
      canDeleteAssessment: isAdmin,
      canExportData: isContributor,
      canManageUsers: isAdmin,
      privilegeLevel,
      isInitialized: true,
    };
  }, [userInfo, isInitialized]);
}

// Re-export for convenience
export { ROLE_HIERARCHY };
