'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { DoctorFormSheet } from '@/components/doctors/doctor-form-sheet';
import { AppShell } from '@/components/layout/app-shell';
import { InlineStatusPicker } from '@/components/patients/inline-status-picker';
import { PatientFormSheet } from '@/components/patients/patient-form-sheet';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton, TableSkeleton } from '@/components/ui/skeleton';
import { WorkloadIndicator } from '@/components/ui/workload-indicator';
import { useAuthStore } from '@/lib/auth-store';
import { extractApiError, formatDate } from '@/lib/utils';
import { doctorService } from '@/services/doctor.service';
import type { Patient } from '@/types/api';

export default function DoctorDetailPage() {
  const params = useParams<{ id: string }>();
  const doctorId = params.id;
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);

  const [editDoctorOpen, setEditDoctorOpen] = useState(false);
  const [patientSheetOpen, setPatientSheetOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [deletingPatient, setDeletingPatient] = useState<Patient | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['doctor', doctorId],
    queryFn: () => doctorService.getById(doctorId),
    enabled: Boolean(token && doctorId),
  });

  const removePatientMutation = useMutation({
    mutationFn: (patientId: string) =>
      doctorService.removePatient(doctorId, patientId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['doctor', doctorId] });
      void queryClient.invalidateQueries({ queryKey: ['doctors'] });
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-analytics'] });
      toast.success('Patient removed from physician caseload');
      setDeletingPatient(null);
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to remove patient.'));
    },
  });

  const doctor = data?.doctor;
  const stats = data?.stats;
  const patients = data?.patients ?? [];

  return (
    <AppShell
      title={doctor?.name ?? 'Physician Profile'}
      subtitle={
        doctor
          ? `${doctor.specialization} · ${doctor.hospital}`
          : 'Review physician details and manage assigned patients'
      }
      breadcrumbs={[
        { label: 'Doctors', href: '/doctors' },
        { label: doctor?.name ?? 'Details' },
      ]}
      action={
        doctor && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditDoctorOpen(true)}
            >
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Edit Doctor</span>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditingPatient(null);
                setPatientSheetOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>Add Patient</span>
            </Button>
          </div>
        )
      }
    >
      {isLoading || !token ? (
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <Skeleton className="h-14 w-14 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-64" />
              </div>
            </div>
          </Card>
          <TableSkeleton rows={5} cols={5} />
        </div>
      ) : isError || !doctor ? (
        <Card className="p-8 text-center">
          <p className="font-heading text-lg font-bold text-ink">
            Physician record not found
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            This doctor may have been removed or the link is invalid.
          </p>
          <Link href="/doctors" className="mt-4 inline-block">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Back to Doctors
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Unified Physician Profile & Stat Strip */}
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4">
                <Avatar name={doctor.name} size="lg" />
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-heading text-xl font-bold tracking-[-0.025em] text-ink">
                      {doctor.name}
                    </h2>
                    <Badge variant="brand">{doctor.specialization}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-ink-body">
                    <p className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                      {doctor.hospital}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                      {doctor.email}
                    </p>
                    <p className="flex items-center gap-1.5 tabular-nums">
                      <Phone className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                      {doctor.phone}
                    </p>
                    <p className="flex items-center gap-1.5 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                      Joined {formatDate(doctor.createdAt)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-hairline pt-4 lg:border-t-0 lg:pt-0 lg:text-right">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Current Caseload
                </p>
                <WorkloadIndicator
                  patientCount={doctor.patientCount}
                  className="lg:items-end"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 divide-y divide-border border-t border-border bg-subtle/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-6 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Total Patients
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-ink tabular-nums">
                  {stats?.totalPatients ?? 0}
                </p>
              </div>
              <div className="px-6 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                  Active Care
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-ink tabular-nums">
                  {stats?.activeCount ?? 0}
                </p>
              </div>
              <div className="px-6 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                  Follow-up
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-ink tabular-nums">
                  {stats?.followUpCount ?? 0}
                </p>
              </div>
              <div className="px-6 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                  Recovered
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-ink tabular-nums">
                  {stats?.recoveredCount ?? 0}
                </p>
              </div>
            </div>
          </Card>

          {/* Assigned Patients Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading text-base font-bold text-ink">
                  Assigned Patients ({patients.length})
                </h3>
                <p className="text-xs text-ink-muted">
                  Click any status pill to update care progress instantaneously
                </p>
              </div>
              <Link
                href="/doctors"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-hover hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All Doctors
              </Link>
            </div>

            {patients.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No patients assigned yet"
                description={`Add a new patient directly under ${doctor.name} to begin tracking their treatment status.`}
                actionLabel="Add Patient"
                onAction={() => {
                  setEditingPatient(null);
                  setPatientSheetOpen(true);
                }}
              />
            ) : (
              <>
                <div className="hidden overflow-visible rounded-xl border border-border/90 bg-surface shadow-card md:block">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border bg-subtle text-xs font-semibold uppercase tracking-wider text-slate-600">
                          <th className="px-5 py-3.5">Patient</th>
                          <th className="px-4 py-3.5">Age / Gender</th>
                          <th className="px-4 py-3.5">Condition</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5">Contact</th>
                          <th className="px-4 py-3.5">Admitted</th>
                          <th className="px-5 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {patients.map((patient) => (
                          <tr
                            key={patient._id}
                            className="hover:bg-subtle transition-colors"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <Avatar name={patient.name} size="sm" />
                                <div className="min-w-0">
                                  <p className="font-semibold text-ink">
                                    {patient.name}
                                  </p>
                                  {patient.notes && (
                                    <p className="mt-0.5 max-w-xs truncate text-xs text-ink-muted">
                                      {patient.notes}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-xs text-ink-body tabular-nums">
                              {patient.age} yrs &middot; {patient.gender}
                            </td>
                            <td className="px-4 py-4">
                              <Badge variant="neutral">{patient.condition}</Badge>
                            </td>
                            <td className="px-4 py-4">
                              <InlineStatusPicker
                                patient={patient}
                                doctorDetailId={doctorId}
                              />
                            </td>
                            <td className="px-4 py-4 text-xs text-ink-muted tabular-nums">
                              {patient.phone}
                            </td>
                            <td className="px-4 py-4 text-xs text-ink-muted tabular-nums whitespace-nowrap">
                              {formatDate(patient.createdAt)}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPatient(patient);
                                    setPatientSheetOpen(true);
                                  }}
                                  aria-label={`Edit ${patient.name}`}
                                  title="Edit patient"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-slate-100 hover:text-ink transition-colors cursor-pointer"
                                >
                                  <Pencil className="h-4 w-4" strokeWidth={1.75} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingPatient(patient)}
                                  aria-label={`Remove ${patient.name}`}
                                  title="Remove patient"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile Cards */}
                <div className="space-y-3 md:hidden">
                  {patients.map((patient) => (
                    <div
                      key={patient._id}
                      className="rounded-xl border border-border/90 bg-surface p-4 shadow-card"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <Avatar name={patient.name} size="sm" />
                          <div>
                            <p className="font-semibold text-ink">{patient.name}</p>
                            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                              {patient.age} yrs &middot; {patient.gender} &middot;{' '}
                              {patient.phone}
                            </p>
                          </div>
                        </div>
                        <InlineStatusPicker
                          patient={patient}
                          doctorDetailId={doctorId}
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-hairline pt-3">
                        <Badge variant="neutral">{patient.condition}</Badge>
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingPatient(patient);
                              setPatientSheetOpen(true);
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeletingPatient(patient)}
                            aria-label={`Remove ${patient.name}`}
                            className="text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <DoctorFormSheet
        open={editDoctorOpen}
        onClose={() => setEditDoctorOpen(false)}
        doctor={doctor ?? null}
      />

      <PatientFormSheet
        open={patientSheetOpen}
        onClose={() => {
          setPatientSheetOpen(false);
          setEditingPatient(null);
        }}
        patient={editingPatient}
        lockedDoctorId={doctorId}
        lockedDoctorName={doctor?.name}
      />

      <ConfirmDialog
        open={Boolean(deletingPatient)}
        onClose={() => setDeletingPatient(null)}
        onConfirm={() =>
          deletingPatient && removePatientMutation.mutate(deletingPatient._id)
        }
        isLoading={removePatientMutation.isPending}
        title="Delete Patient Record"
        description={
          deletingPatient
            ? `Are you sure you want to remove ${deletingPatient.name} from ${doctor?.name ?? 'this doctor'}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Patient"
      />
    </AppShell>
  );
}
