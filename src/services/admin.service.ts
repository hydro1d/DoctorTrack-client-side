import { apiClient } from '@/lib/api-client';
import type {
  AdminUserListResponse,
  AdminUserRecord,
  ApiResponse,
  UserRole,
} from '@/types/api';

export interface AdminUsersQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole | '';
  isBlocked?: 'true' | 'false' | '';
  sortBy?: 'createdAt' | 'name' | 'email' | 'role';
  sortOrder?: 'asc' | 'desc';
}

export const adminService = {
  async listUsers(params: AdminUsersQueryParams) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get<ApiResponse<AdminUserListResponse>>(
      '/admin/users',
      { params: cleanParams }
    );
    return data;
  },

  async updateUserRole(
    id: string,
    payload: {
      role: UserRole;
      specialization?: string;
      hospital?: string;
      phone?: string;
    }
  ) {
    const { data } = await apiClient.patch<ApiResponse<{ user: AdminUserRecord }>>(
      `/admin/users/${id}/role`,
      payload
    );
    return data.data.user;
  },

  async updateUserBlock(id: string, isBlocked: boolean) {
    const { data } = await apiClient.patch<ApiResponse<{ user: AdminUserRecord }>>(
      `/admin/users/${id}/block`,
      { isBlocked }
    );
    return data.data.user;
  },
};
