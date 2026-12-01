import { apiClient } from '@/lib/api-client';
import type {
  ApiResponse,
  Patient,
  PatientGender,
  PatientListResponse,
  PatientQueryParams,
  PatientStatus,
} from '@/types/api';

export interface PatientPayload {
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email?: string;
  condition: string;
  status: PatientStatus;
  notes?: string;
  doctorId: string;
}

export const patientService = {
  async list(params: PatientQueryParams) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get<ApiResponse<PatientListResponse>>('/patients', {
      params: cleanParams,
    });
    return data;
  },

  async create(payload: PatientPayload) {
    const { data } = await apiClient.post<ApiResponse<{ patient: Patient }>>(
      '/patients',
      payload
    );
    return data.data.patient;
  },

  async update(id: string, payload: Partial<PatientPayload>) {
    const { data } = await apiClient.patch<ApiResponse<{ patient: Patient }>>(
      `/patients/${id}`,
      payload
    );
    return data.data.patient;
  },

  async remove(id: string) {
    const { data } = await apiClient.delete<ApiResponse<{ deletedPatientId: string }>>(
      `/patients/${id}`
    );
    return data.data;
  },
};
