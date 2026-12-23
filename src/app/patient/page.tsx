'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarCheck2,
  CreditCard,
  Search,
  Stethoscope,
} from 'lucide-react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/lib/auth-store';
import { formatDate } from '@/lib/utils';
import { appointmentService } from '@/services/appointment.service';
import { paymentService } from '@/services/payment.service';
import type { PopulatedDoctorRef } from '@/types/api';

export default function PatientDashboardPage() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  const { data: apptData, isLoading: apptLoading } = useQuery({
    queryKey: ['patient-dashboard-appointments'],
    queryFn: () =>
      appointmentService.list({
        page: 1,
        limit: 5,
        sortBy: 'slotStartAt',
        sortOrder: 'desc',
      }),
    enabled: Boolean(token),
  });

  const { data: payData, isLoading: payLoading } = useQuery({
    queryKey: ['patient-dashboard-payments'],
    queryFn: () => paymentService.list({ page: 1, limit: 5 }),
    enabled: Boolean(token),
  });

  const appointments = apptData?.data.appointments ?? [];
  const summary = apptData?.data.summary;
  const paymentSummary = payData?.data.summary;
  const isLoading = apptLoading || payLoading || !token;

  return (
    <AppShell
      title={`Welcome back${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`}
      subtitle="Manage upcoming consultations, track booking approvals, and review receipts"
      action={
        <Link href="/patient/doctors">
          <Button size="sm">
            <Search className="h-4 w-4" />
            <span>Find &amp; Book Doctor</span>
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, idx) => (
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
                  <p className="text-xs font-medium text-ink-muted">Total Bookings</p>
                  <p className="mt-2 font-heading text-3xl font-bold tabular-nums text-ink">
                    {summary?.total ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-ink-muted">
                    Upcoming / Approved
                  </p>
                  <p className="mt-2 font-heading text-3xl font-bold tabular-nums text-brand">
                    {summary?.approved ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-ink-muted">
                    Pending Review / Payment
                  </p>
                  <p className="mt-2 font-heading text-3xl font-bold tabular-nums text-status-amberText">
                    {summary?.pending ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-ink-muted">Total Paid</p>
                  <p className="mt-2 font-heading text-3xl font-bold tabular-nums text-status-emeraldText">
                    BDT {(paymentSummary?.totalPaidAmount ?? 0).toLocaleString()}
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
                  Recent Appointments
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Latest doctor visits and pending requests
                </p>
              </div>
              <Link
                href="/patient/appointments"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-16 w-full rounded-lg" />
                  ))}
                </div>
              ) : appointments.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck2}
                  title="No appointments booked yet"
                  description="Browse our verified specialists and reserve an available time slot."
                  actionLabel="Browse Doctors"
                  onAction={() => {
                    window.location.href = '/patient/doctors';
                  }}
                />
              ) : (
                <div className="divide-y divide-hairline">
                  {appointments.map((appt) => {
                    const doctor =
                      typeof appt.doctorId === 'object'
                        ? (appt.doctorId as PopulatedDoctorRef)
                        : null;
                    return (
                      <div
                        key={appt._id}
                        className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm font-semibold text-ink">
                            {doctor?.name ?? 'Specialist'}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {doctor?.specialization ?? 'Clinic Visit'} ·{' '}
                            {formatDate(appt.appointmentDate)} at {appt.timeSlot}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-body line-clamp-1">
                            {appt.reason}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <PaymentStatusBadge status={appt.paymentStatus} />
                          <AppointmentStatusBadge status={appt.status} />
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
                Quick Actions
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Patient self-service shortcuts
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link
                href="/patient/doctors"
                className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/60 p-3.5 transition-colors hover:border-blue-200 hover:bg-brand-soft/40"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    <Stethoscope className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">Find a Doctor</p>
                    <p className="text-xs text-ink-muted">
                      Search by specialty &amp; book slots
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href="/patient/appointments"
                className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/60 p-3.5 transition-colors hover:border-blue-200 hover:bg-brand-soft/40"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-clinical-soft text-clinical">
                    <CalendarCheck2 className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">My Appointments</p>
                    <p className="text-xs text-ink-muted">
                      Track status, pay fees, or cancel
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href="/patient/payments"
                className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/60 p-3.5 transition-colors hover:border-blue-200 hover:bg-brand-soft/40"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">Payment History</p>
                    <p className="text-xs text-ink-muted">
                      View verified SSLCommerz receipts
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-ink-muted" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
