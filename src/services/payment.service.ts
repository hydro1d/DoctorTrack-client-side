import { apiClient } from '@/lib/api-client';
import type {
  ApiResponse,
  PaymentListResponse,
  PaymentRecord,
  PaymentRecordStatus,
} from '@/types/api';

export interface PaymentQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: PaymentRecordStatus | '';
  startDate?: string;
  endDate?: string;
  sortBy?: 'createdAt' | 'amount' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export const paymentService = {
  async list(params: PaymentQueryParams) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get<ApiResponse<PaymentListResponse>>(
      '/payments',
      { params: cleanParams }
    );
    return data;
  },

  async initiate(appointmentId: string) {
    const { data } = await apiClient.post<
      ApiResponse<{
        gatewayPageUrl: string;
        tranId: string;
        payment: PaymentRecord;
      }>
    >('/payments/initiate', { appointmentId });
    return data.data;
  },

  async verify(tranId: string, valId: string) {
    const { data } = await apiClient.post<ApiResponse<{ payment: PaymentRecord }>>(
      `/payments/verify/${encodeURIComponent(tranId)}`,
      { valId }
    );
    return data.data.payment;
  },
};
