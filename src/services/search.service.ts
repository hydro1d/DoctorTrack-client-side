import { apiClient } from '@/lib/api-client';
import type { ApiResponse, GlobalSearchResponse } from '@/types/api';

export const searchService = {
  async query(q: string) {
    const { data } = await apiClient.get<ApiResponse<GlobalSearchResponse>>(
      '/search',
      { params: { q } }
    );
    return data.data;
  },
};
