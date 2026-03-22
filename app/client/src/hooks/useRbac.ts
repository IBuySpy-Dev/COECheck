import { useMemo } from 'react';
import { useAuthContext } from '@/auth/AuthProvider';
import type { AppRole, RbacPermissions } from '@/types/user';

const ROLE_HIERARCHY: Record<AppRole, number> = {
  'Platform.Admin': 5,
  'Assessment.Admin': 4,
  'Assessment.Author': 3,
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
        canAuthorTypes: false,
        canManagePlatform: false,
        privilegeLevel: 'reader' as const,
        isInitialized: false,
      };
    }

    const roles = userInfo.roles || ['Assessment.Reader'];
    const hasRole = (role: AppRole) => roles.includes(role);
    const isPlatformAdmin = hasRole('Platform.Admin');
    const isAdmin = hasRole('Assessment.Admin') || isPlatformAdmin;
    const isAuthor = hasRole('Assessment.Author') || isAdmin;
    const isContributor = hasRole('Assessment.Contributor') || isAuthor;

    const privilegeLevel = isPlatformAdmin
      ? 'platform-admin' as const
      : isAdmin
        ? 'admin' as const
        : isAuthor
          ? 'author' as const
          : isContributor
            ? 'contributor' as const
            : 'reader' as const;

    return {
      canViewAssessment: true,
      canCreateAssessment: isContributor,
      canEditAssessment: isContributor,
      canDeleteAssessment: isAdmin,
      canExportData: isContributor,
      canManageUsers: isAdmin,
      canAuthorTypes: isAuthor,
      canManagePlatform: isPlatformAdmin,
      privilegeLevel,
      isInitialized: true,
    };
  }, [userInfo, isInitialized]);
}

// Re-export for convenience
export { ROLE_HIERARCHY };
