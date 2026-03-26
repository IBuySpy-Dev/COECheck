import apiClient from './client';

export interface CategoryScore {
  key: string;
  name: string;
  scores: (number | null)[];
  trend: 'up' | 'down' | 'stable';
}

export interface PerformanceHistory {
  supplier: string;
  assessmentType: string;
  periods: string[];
  currentPeriod: string;
  categories: CategoryScore[];
  overall: {
    scores: (number | null)[];
    trend: 'up' | 'down' | 'stable';
  };
}

/** Mock data for development — replaced by real API in production */
function getMockData(type: string, supplierName?: string): PerformanceHistory {
  return {
    supplier: supplierName || 'Contoso Ltd.',
    assessmentType: type || 'coecheck',
    periods: ['2H 2023', '1H 2024', '2H 2024', '1H 2025', '2H 2025'],
    currentPeriod: '2H 2025',
    categories: [
      { key: 'cost-value', name: 'Cost/Value', scores: [72, 74.5, 71, 76, 78.5], trend: 'up' },
      { key: 'quality', name: 'Quality', scores: [59.5, 62, 64.5, 63, 67], trend: 'up' },
      { key: 'availability', name: 'Availability', scores: [82.5, 80, 78, 81, 80.5], trend: 'stable' },
      { key: 'technology', name: 'Technology', scores: [68, 70, 72.5, 75, 77], trend: 'up' },
      { key: 'sustainability', name: 'Sustainability', scores: [55, 58, 54, 52, 48], trend: 'down' },
    ],
    overall: {
      scores: [67.4, 68.9, 68, 69.4, 70.2],
      trend: 'up',
    },
  };
}

export const assessmentHistoryApi = {
  getPerformanceHistory: (type: string, supplierName?: string): Promise<PerformanceHistory> => {
    // In development, return mock data; in production this hits the real endpoint
    if ((import.meta as any).env?.DEV) {
      return Promise.resolve(getMockData(type, supplierName));
    }
    return apiClient
      .get<PerformanceHistory>('assessments/history', {
        params: { type, supplier: supplierName },
      })
      .then((r) => r.data);
  },
};
