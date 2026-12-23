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

export type UserRole = 'patient' | 'doctor' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isBlocked?: boolean;
  authProvider?: 'local' | 'google';
  phone?: string;
  age?: number;
  gender?: PatientGender;
  doctorProfileId?: string | null;
}

export interface AuthSession {
  user: User;
  token: string;
}

export interface DoctorAvailability {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  isActive: boolean;
}

export interface Doctor {
  _id: string;
  userId?: string | null;
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  bio?: string;
  experienceYears?: number;
  consultationFee?: number;
  currency?: string;
  isAvailable?: boolean;
  availability?: DoctorAvailability[];
  patientCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorSlot {
  time: string;
  available: boolean;
  reason?: 'booked' | 'past';
}

export interface DoctorSlotsResponse {
  doctorId: string;
  date: string;
  isAvailable: boolean;
  consultationFee: number;
  currency: string;
  slots: DoctorSlot[];
}

export type PatientStatus = 'Active' | 'Follow-up' | 'Recovered';
export type PatientGender = 'Male' | 'Female' | 'Other';

export interface PopulatedDoctorRef {
  _id: string;
  name: string;
  specialization: string;
  hospital: string;
  phone?: string;
  email?: string;
  consultationFee?: number;
  currency?: string;
}

export interface PopulatedUserRef {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  age?: number;
  gender?: PatientGender;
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

export type AppointmentStatus =
  | 'Pending'
  | 'Payment Pending'
  | 'Paid'
  | 'Approved'
  | 'Declined'
  | 'Completed'
  | 'Cancelled'
  | 'Refunded';

export type AppointmentPaymentStatus =
  | 'Unpaid'
  | 'Pending'
  | 'Paid'
  | 'Failed'
  | 'Cancelled'
  | 'Refunded';

export interface Appointment {
  _id: string;
  patientUserId: string | PopulatedUserRef;
  doctorId: string | PopulatedDoctorRef;
  appointmentDate: string;
  timeSlot: string;
  slotStartAt: string;
  reason: string;
  notes?: string;
  doctorNotes?: string;
  consultationFee: number;
  currency: string;
  status: AppointmentStatus;
  paymentStatus: AppointmentPaymentStatus;
  cancelledBy?: 'patient' | 'doctor' | 'admin';
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentListResponse {
  appointments: Appointment[];
  summary: {
    total: number;
    pending: number;
    approved: number;
    completed: number;
  };
}

export type PaymentRecordStatus =
  | 'Pending'
  | 'Paid'
  | 'Failed'
  | 'Cancelled'
  | 'Refunded';

export interface PaymentRecord {
  _id: string;
  appointmentId:
    | string
    | {
        _id: string;
        appointmentDate: string;
        timeSlot: string;
        status: AppointmentStatus;
        reason: string;
      };
  patientUserId: string | PopulatedUserRef;
  doctorId: string | PopulatedDoctorRef;
  tranId: string;
  valId?: string;
  bankTranId?: string;
  cardType?: string;
  amount: number;
  currency: string;
  gateway: 'sslcommerz';
  status: PaymentRecordStatus;
  verifiedAt?: string;
  createdAt: string;
}

export interface PaymentListResponse {
  payments: PaymentRecord[];
  summary: {
    totalTransactions: number;
    totalPaidAmount: number;
    paidCount: number;
    pendingCount: number;
    failedCount: number;
    refundedCount: number;
  };
}

export interface AdminUserRecord {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  isBlocked: boolean;
  authProvider: 'local' | 'google';
  phone?: string;
  age?: number;
  gender?: PatientGender;
  doctorProfileId?: PopulatedDoctorRef | null;
  createdAt: string;
}

export interface AdminUserListResponse {
  users: AdminUserRecord[];
  summary: {
    totalUsers: number;
    patientsCount: number;
    doctorsCount: number;
    adminsCount: number;
    blockedCount: number;
  };
}

export interface DoctorPortalOverviewResponse {
  doctor: Doctor;
  stats: {
    totalAppointments: number;
    pendingRequests: number;
    approvedUpcoming: number;
    completedVisits: number;
    declinedCount: number;
    paidRevenue: number;
  };
  upcomingAppointments: Appointment[];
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
    consultationFee?: number;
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
  platformStats?: {
    totalAppointments: number;
    pendingRequests: number;
    approvedAppointments: number;
    completedAppointments: number;
    totalRevenue: number;
    paidTransactions: number;
    pendingTransactions: number;
    totalUsers: number;
    registeredPatients: number;
    registeredDoctors: number;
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
  availableOnly?: string;
  startDate?: string;
  endDate?: string;
  sortBy?:
    | 'createdAt'
    | 'name'
    | 'specialization'
    | 'hospital'
    | 'patientCount'
    | 'consultationFee'
    | 'experienceYears';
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
