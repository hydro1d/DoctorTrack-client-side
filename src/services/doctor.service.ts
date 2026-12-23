import { apiClient } from '@/lib/api-client';
import type {
  ApiResponse,
  Doctor,
  DoctorAvailability,
  DoctorDetailResponse,
  DoctorListResponse,
  DoctorQueryParams,
  DoctorSlotsResponse,
  Patient,
  PatientGender,
  PatientStatus,
} from '@/types/api';

export interface DoctorPayload {
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  bio?: string;
  experienceYears?: number;
  consultationFee?: number;
  isAvailable?: boolean;
  availability?: DoctorAvailability[];
}

export interface DoctorPatientPayload {
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email?: string;
  condition: string;
  status: PatientStatus;
  notes?: string;
}

export const doctorService = {
  async list(params: DoctorQueryParams) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get<ApiResponse<DoctorListResponse>>('/doctors', {
      params: cleanParams,
    });
    return data;
  },

  async getById(id: string) {
    const { data } = await apiClient.get<ApiResponse<DoctorDetailResponse>>(
      `/doctors/${id}`
    );
    return data.data;
  },

  async getAvailableSlots(id: string, date: string) {
    const { data } = await apiClient.get<ApiResponse<DoctorSlotsResponse>>(
      `/doctors/${id}/slots`,
      { params: { date } }
    );
    return data.data;
  },

  async create(payload: DoctorPayload) {
    const { data } = await apiClient.post<ApiResponse<{ doctor: Doctor }>>(
      '/doctors',
      payload
    );
    return data.data.doctor;
  },

  async update(id: string, payload: Partial<DoctorPayload>) {
    const { data } = await apiClient.patch<ApiResponse<{ doctor: Doctor }>>(
      `/doctors/${id}`,
      payload
    );
    return data.data.doctor;
  },

  async remove(
    id: string,
    options?: { cascade?: boolean; targetDoctorId?: string }
  ) {
    const params: Record<string, string> = {};
    if (options?.targetDoctorId) {
      params.targetDoctorId = options.targetDoctorId;
    } else if (options?.cascade) {
      params.cascade = 'true';
    }
    const { data } = await apiClient.delete<
      ApiResponse<{
        deletedDoctorId: string;
        deletedPatientsCount: number;
        reassignedPatientsCount: number;
      }>
    >(`/doctors/${id}`, { params });
    return data.data;
  },

  async addPatient(doctorId: string, payload: DoctorPatientPayload) {
    const { data } = await apiClient.post<ApiResponse<{ patient: Patient }>>(
      `/doctors/${doctorId}/patients`,
      payload
    );
    return data.data.patient;
  },

  async removePatient(doctorId: string, patientId: string) {
    const { data } = await apiClient.delete<
      ApiResponse<{ deletedPatientId: string; doctorId: string }>
    >(`/doctors/${doctorId}/patients/${patientId}`);
    return data.data;
  },
};
