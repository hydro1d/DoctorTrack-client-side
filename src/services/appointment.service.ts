import { apiClient } from '@/lib/api-client';
import type {
  ApiResponse,
  Appointment,
  AppointmentListResponse,
  AppointmentPaymentStatus,
  AppointmentStatus,
} from '@/types/api';

export interface AppointmentQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: AppointmentStatus | '';
  paymentStatus?: AppointmentPaymentStatus | '';
  doctorId?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'slotStartAt' | 'createdAt' | 'consultationFee' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateAppointmentPayload {
  doctorId: string;
  appointmentDate: string;
  timeSlot: string;
  reason: string;
  notes?: string;
}

export const appointmentService = {
  async list(params: AppointmentQueryParams) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get<ApiResponse<AppointmentListResponse>>(
      '/appointments',
      { params: cleanParams }
    );
    return data;
  },

  async create(payload: CreateAppointmentPayload) {
    const { data } = await apiClient.post<ApiResponse<{ appointment: Appointment }>>(
      '/appointments',
      payload
    );
    return data.data.appointment;
  },

  async updateStatus(
    id: string,
    payload: {
      status: AppointmentStatus;
      doctorNotes?: string;
      cancellationReason?: string;
    }
  ) {
    const { data } = await apiClient.patch<ApiResponse<{ appointment: Appointment }>>(
      `/appointments/${id}/status`,
      payload
    );
    return data.data.appointment;
  },

  async remove(id: string) {
    const { data } = await apiClient.delete<
      ApiResponse<{ deletedAppointmentId: string }>
    >(`/appointments/${id}`);
    return data.data;
  },
};
