export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta: ApiMeta | null;
  errors: Record<string, string[]> | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin';
}

export interface AuthSession {
  user: User;
  token: string;
}

export interface Doctor {
  _id: string;
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  patientCount: number;
  createdAt: string;
  updatedAt: string;
}

export type PatientStatus = 'Active' | 'Follow-up' | 'Recovered';
export type PatientGender = 'Male' | 'Female' | 'Other';

export interface PopulatedDoctorRef {
  _id: string;
  name: string;
  specialization: string;
  hospital: string;
}

export interface Patient {
  _id: string;
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email?: string;
  condition: string;
  status: PatientStatus;
  notes?: string;
  doctorId: string | PopulatedDoctorRef;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorListResponse {
  doctors: Doctor[];
  filters: {
    specializations: string[];
    hospitals: string[];
  };
}

export interface DoctorDetailResponse {
  doctor: Doctor;
  stats: {
    totalPatients: number;
    activeCount: number;
    followUpCount: number;
    recoveredCount: number;
  };
  patients: Patient[];
}

export interface PatientListResponse {
  patients: Patient[];
  filters: {
    conditions: string[];
    doctors: PopulatedDoctorRef[];
  };
}

export type AnalyticsRange = '7d' | '30d' | '90d' | 'all';

export interface RecentActivityItem {
  id: string;
  type: 'doctor' | 'patient';
  name: string;
  subtitle: string;
  status: PatientStatus | null;
  doctorId: string;
  createdAt: string;
}

export interface GlobalSearchResponse {
  doctors: Array<{
    _id: string;
    name: string;
    specialization: string;
    hospital: string;
  }>;
  patients: Patient[];
}

export interface DashboardAnalytics {
  range: AnalyticsRange;
  kpis: {
    totalDoctors: number;
    totalPatients: number;
    avgPatientsPerDoctor: number;
    newAdmissions30d: number;
    prevAdmissions30d: number;
    admissionsTrendPercent: number;
  };
  timeline: Array<{
    date: string;
    label: string;
    doctors: number;
    patients: number;
  }>;
  patientsPerDoctor: Array<{
    doctorId: string;
    name: string;
    specialization: string;
    hospital: string;
    patientCount: number;
  }>;
  conditionDistribution: Array<{
    condition: string;
    count: number;
    percentage: number;
  }>;
  statusDistribution: Array<{
    status: PatientStatus;
    count: number;
  }>;
  recentActivity: RecentActivityItem[];
}

export interface DoctorQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  specialization?: string;
  hospital?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'createdAt' | 'name' | 'specialization' | 'hospital' | 'patientCount';
  sortOrder?: 'asc' | 'desc';
}

export interface PatientQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  condition?: string;
  status?: PatientStatus | '';
  doctorId?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'createdAt' | 'name' | 'age' | 'condition' | 'status';
  sortOrder?: 'asc' | 'desc';
}
