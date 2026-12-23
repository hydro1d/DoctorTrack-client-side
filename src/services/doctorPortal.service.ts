import { apiClient } from '@/lib/api-client';
import type {
  ApiResponse,
  Doctor,
  DoctorAvailability,
  DoctorPortalOverviewResponse,
} from '@/types/api';

export interface DoctorPortalUpdatePayload {
  name?: string;
  specialization?: string;
  hospital?: string;
  phone?: string;
  bio?: string;
  experienceYears?: number;
  consultationFee?: number;
  isAvailable?: boolean;
  availability?: DoctorAvailability[];
}

export const doctorPortalService = {
  async getOverview() {
    const { data } = await apiClient.get<
      ApiResponse<DoctorPortalOverviewResponse>
    >('/doctor-portal/overview');
    return data.data;
  },

  async updateProfile(payload: DoctorPortalUpdatePayload) {
    const { data } = await apiClient.patch<ApiResponse<{ doctor: Doctor }>>(
      '/doctor-portal/profile',
      payload
    );
    return data.data.doctor;
  },
};
