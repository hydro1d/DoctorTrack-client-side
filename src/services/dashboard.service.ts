import { apiClient } from '@/lib/api-client';
import type { AnalyticsRange, ApiResponse, DashboardAnalytics } from '@/types/api';

export const dashboardService = {
  async getAnalytics(range: AnalyticsRange = '30d') {
    const { data } = await apiClient.get<ApiResponse<DashboardAnalytics>>(
      '/dashboard/analytics',
      { params: { range } }
    );
    return data.data;
  },
};
