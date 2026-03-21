import { useState, useEffect, useCallback } from 'react';
import { assessmentApi, assessmentInstanceApi } from '@/api';
import { useAuthContext } from '@/auth/AuthProvider';
import type { Assessment, AssessmentInstance } from '@/types/assessment';

export function useMyAssessments() {
  const { userInfo } = useAuthContext();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [instances, setInstances] = useState<AssessmentInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userInfo) return;
    setLoading(true);
    setError(null);
    try {
      const [myAssessments, myInstances] = await Promise.all([
        assessmentApi.getMy(userInfo.profile.upn),
        assessmentInstanceApi.getAll(),
      ]);
      setAssessments(myAssessments);
      setInstances(myInstances);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assessments');
    } finally {
      setLoading(false);
    }
  }, [userInfo]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { assessments, instances, loading, error, refresh };
}
