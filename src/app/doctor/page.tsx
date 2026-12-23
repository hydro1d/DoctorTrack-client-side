'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  Clock,
  RefreshCw,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/lib/auth-store';
import { extractApiError, formatDate } from '@/lib/utils';
import { appointmentService } from '@/services/appointment.service';
import { doctorPortalService } from '@/services/doctorPortal.service';
import type { Appointment, PopulatedUserRef } from '@/types/api';

export default function DoctorDashboardPage() {
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);
  const [decisionTarget, setDecisionTarget] = useState<{
    appointment: Appointment;
    action: 'Approved' | 'Declined';
  } | null>(null);
  const [doctorNotes, setDoctorNotes] = useState('');

  const {
    data: overview,
    isLoading: overviewLoading,
    isFetching: overviewFetching,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ['doctor-portal-overview'],
    queryFn: () => doctorPortalService.getOverview(),
    enabled: Boolean(token),
  });

  const {
    data: requestsData,
    isLoading: requestsLoading,
    refetch: refetchRequests,
  } = useQuery({
    queryKey: ['doctor-pending-requests'],
    queryFn: () =>
      appointmentService.list({
        page: 1,
        limit: 8,
        sortBy: 'slotStartAt',
        sortOrder: 'asc',
      }),
    enabled: Boolean(token),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
      notes,
    }: {
      id: string;
      status: 'Approved' | 'Declined';
      notes?: string;
    }) =>
      appointmentService.updateStatus(id, {
        status,
        doctorNotes: notes || undefined,
      }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['doctor-portal-overview'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-pending-requests'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
      toast.success(`Appointment ${updated.status.toLowerCase()}`);
      setDecisionTarget(null);
      setDoctorNotes('');
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Unable to update appointment status.'));
    },
  });

  const stats = overview?.stats;
  const doctor = overview?.doctor;
  const upcomingAppointments = overview?.upcomingAppointments ?? [];
  const allRecent = requestsData?.data.appointments ?? [];
  const pendingQueue = allRecent.filter((a) =>
    ['Pending', 'Payment Pending', 'Paid'].includes(a.status)
  );
  const isLoading = overviewLoading || requestsLoading || !token;

  return (
    <AppShell
      title={doctor?.name ? `${doctor.name} — Portal` : 'Doctor Overview'}
      subtitle={
        doctor
          ? `${doctor.specialization} · ${doctor.hospital}`
          : 'Review incoming patient requests, manage appointments, and configure slots'
      }
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void refetchOverview();
              void refetchRequests();
            }}
            disabled={overviewFetching}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${overviewFetching ? 'animate-spin' : ''}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Link href="/doctor/availability">
            <Button size="sm">
              <Clock className="h-4 w-4" />
              <span>Manage Slots</span>
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <Card key={idx}>
                <CardContent className="p-5">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="mt-3 h-7 w-16" />
                </CardContent>
              </Card>
            ))
          ) : (
            <>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-ink-muted">Total Visits</p>
                  <p className="mt-2 font-heading text-3xl font-bold tabular-nums text-ink">
                    {stats?.totalAppointments ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-ink-muted">Pending Requests</p>
                  <p className="mt-2 font-heading text-3xl font-bold tabular-nums text-status-amberText">
                    {stats?.pendingRequests ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-ink-muted">Approved</p>
                  <p className="mt-2 font-heading text-3xl font-bold tabular-nums text-brand">
                    {stats?.approvedUpcoming ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-ink-muted">Completed</p>
                  <p className="mt-2 font-heading text-3xl font-bold tabular-nums text-clinical">
                    {stats?.completedVisits ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card className="col-span-2 lg:col-span-1">
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-ink-muted">Paid Earnings</p>
                  <p className="mt-2 font-heading text-2xl font-bold tabular-nums text-status-emeraldText">
                    BDT {(stats?.paidRevenue ?? 0).toLocaleString()}
                  </p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <h2 className="font-heading text-base font-semibold text-ink">
                  Appointment Request Queue
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Approve or decline incoming patient consultation bookings
                </p>
              </div>
              <Link
                href="/doctor/appointments"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <span>All Appointments</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-20 w-full rounded-lg" />
                  ))}
                </div>
              ) : pendingQueue.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck2}
                  title="All caught up!"
                  description="No pending consultation requests waiting for your review right now."
                />
              ) : (
                <div className="divide-y divide-hairline">
                  {pendingQueue.map((appt) => {
                    const patient =
                      typeof appt.patientUserId === 'object'
                        ? (appt.patientUserId as PopulatedUserRef)
                        : null;
                    return (
                      <div
                        key={appt._id}
                        className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-ink">
                              {patient?.name ?? 'Patient'}
                            </p>
                            <AppointmentStatusBadge status={appt.status} />
                            <PaymentStatusBadge status={appt.paymentStatus} />
                          </div>
                          <p className="mt-1 text-xs font-medium tabular-nums text-brand">
                            {formatDate(appt.appointmentDate)} · {appt.timeSlot}
                          </p>
                          <p className="mt-1 text-xs text-ink-body">{appt.reason}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            onClick={() => {
                              setDoctorNotes('');
                              setDecisionTarget({
                                appointment: appt,
                                action: 'Approved',
                              });
                            }}
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Approve</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setDoctorNotes('');
                              setDecisionTarget({
                                appointment: appt,
                                action: 'Declined',
                              });
                            }}
                          >
                            <X className="h-3.5 w-3.5 text-status-roseText" />
                            <span>Decline</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-ink">
                Upcoming Approved Schedule
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Confirmed patient visits next in line
              </p>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-14 w-full rounded-lg" />
                  ))}
                </div>
              ) : upcomingAppointments.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  No upcoming approved appointments scheduled yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {upcomingAppointments.map((appt) => {
                    const patient =
                      typeof appt.patientUserId === 'object'
                        ? (appt.patientUserId as PopulatedUserRef)
                        : null;
                    return (
                      <div
                        key={appt._id}
                        className="rounded-lg border border-border bg-surface-subtle/60 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-ink">
                            {patient?.name ?? 'Patient'}
                          </p>
                          <span className="text-xs font-semibold tabular-nums text-brand">
                            {appt.timeSlot}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] tabular-nums text-ink-muted">
                          {formatDate(appt.appointmentDate)}
                        </p>
                        <p className="mt-1 line-clamp-1 text-xs text-ink-body">
                          {appt.reason}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {decisionTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
            onClick={() => !statusMutation.isPending && setDecisionTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-elevated">
            <h3 className="font-heading text-base font-bold text-ink">
              {decisionTarget.action === 'Approved'
                ? 'Approve Appointment Request'
                : 'Decline Appointment Request'}
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              {formatDate(decisionTarget.appointment.appointmentDate)} at{' '}
              {decisionTarget.appointment.timeSlot}
            </p>

            <div className="mt-4">
              <label
                htmlFor="decision-notes"
                className="block text-xs font-semibold text-ink"
              >
                Doctor Note for Patient (Optional)
              </label>
              <textarea
                id="decision-notes"
                rows={3}
                value={doctorNotes}
                onChange={(e) => setDoctorNotes(e.target.value)}
                placeholder={
                  decisionTarget.action === 'Approved'
                    ? 'e.g., Please arrive 10 minutes early with past reports.'
                    : 'e.g., Schedule unavailable; please pick another slot.'
                }
                className="mt-1.5 w-full rounded-lg border border-border bg-surface p-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={statusMutation.isPending}
                onClick={() => setDecisionTarget(null)}
              >
                Cancel
              </Button>
              <Button
                variant={decisionTarget.action === 'Declined' ? 'danger' : 'primary'}
                isLoading={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    id: decisionTarget.appointment._id,
                    status: decisionTarget.action,
                    notes: doctorNotes.trim(),
                  })
                }
              >
                Confirm {decisionTarget.action}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={false}
        onClose={() => {}}
        onConfirm={() => {}}
        title=""
        description=""
      />
    </AppShell>
  );
}
