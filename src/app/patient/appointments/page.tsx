'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarCheck2,
  CreditCard,
  Plus,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { TableSkeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/lib/auth-store';
import { extractApiError, formatDate } from '@/lib/utils';
import { appointmentService } from '@/services/appointment.service';
import { paymentService } from '@/services/payment.service';
import type {
  Appointment,
  AppointmentStatus,
  PopulatedDoctorRef,
} from '@/types/api';

function PatientAppointmentsContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | ''>('');
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(searchInput, 300);

  useEffect(() => {
    const paymentResult = searchParams.get('payment');
    const tranId = searchParams.get('tranId');
    if (!paymentResult) return;

    if (paymentResult === 'success') {
      toast.success(
        tranId
          ? `Payment verified (${tranId}). Your appointment is now awaiting doctor approval.`
          : 'Payment verified successfully!'
      );
    } else if (paymentResult === 'failed') {
      toast.error('Payment failed. You can retry payment from your appointment row.');
    } else if (paymentResult === 'cancelled') {
      toast.info('Payment checkout was cancelled.');
    } else if (paymentResult === 'error') {
      toast.error('Unable to verify payment status with gateway.');
    }
  }, [searchParams]);

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      sortBy: 'slotStartAt' as const,
      sortOrder: 'desc' as const,
    }),
    [page, limit, debouncedSearch, statusFilter]
  );

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['patient-appointments', queryParams],
    queryFn: () => appointmentService.list(queryParams),
    enabled: Boolean(token),
    placeholderData: (prev) => prev,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) =>
      appointmentService.updateStatus(id, {
        status: 'Cancelled',
        cancellationReason: 'Cancelled by patient',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['patient-appointments'] });
      void queryClient.invalidateQueries({
        queryKey: ['patient-dashboard-appointments'],
      });
      toast.success('Appointment cancelled');
      setCancelTarget(null);
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Unable to cancel this appointment.'));
    },
  });

  async function handlePayNow(appointmentId: string) {
    setPayingId(appointmentId);
    try {
      const checkout = await paymentService.initiate(appointmentId);
      toast.success('Redirecting to SSLCommerz...');
      window.location.href = checkout.gatewayPageUrl;
    } catch (err) {
      toast.error(
        extractApiError(err, 'Failed to start SSLCommerz checkout session.')
      );
      setPayingId(null);
    }
  }

  const appointments = data?.data.appointments ?? [];
  const meta = data?.meta;

  return (
    <AppShell
      title="My Appointments"
      subtitle="Track consultation approvals, settle pending fees, or cancel eligible visits"
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Link href="/patient/doctors">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              <span>Book New</span>
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search by reason or slot..."
              className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as AppointmentStatus | '');
                setPage(1);
              }}
              aria-label="Filter by appointment status"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="">All Statuses</option>
              <option value="Payment Pending">Payment Pending</option>
              <option value="Pending">Pending</option>
              <option value="Paid">Paid</option>
              <option value="Approved">Approved</option>
              <option value="Completed">Completed</option>
              <option value="Declined">Declined</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            {(searchInput || statusFilter) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('');
                  setStatusFilter('');
                  setPage(1);
                }}
              >
                Reset
              </Button>
            )}
          </div>
        </div>

        {isLoading || !token ? (
          <TableSkeleton rows={5} cols={6} />
        ) : isError ? (
          <div className="rounded-xl border border-rose-200 bg-status-roseBg p-6 text-center">
            <p className="text-sm font-semibold text-status-roseText">
              Unable to load your appointments
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={CalendarCheck2}
            title="No appointments found"
            description="Reserve your next consultation with a specialist from our directory."
            actionLabel="Find a Doctor"
            onAction={() => {
              window.location.href = '/patient/doctors';
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border/90 bg-surface shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[840px] text-left">
                  <thead>
                    <tr className="border-b border-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      <th className="px-5 py-3.5">Doctor</th>
                      <th className="px-5 py-3.5">Date &amp; Slot</th>
                      <th className="px-5 py-3.5">Reason</th>
                      <th className="px-5 py-3.5">Payment</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline text-sm">
                    {appointments.map((appt) => {
                      const doctor =
                        typeof appt.doctorId === 'object'
                          ? (appt.doctorId as PopulatedDoctorRef)
                          : null;
                      const canPay =
                        appt.consultationFee > 0 &&
                        appt.paymentStatus !== 'Paid' &&
                        !['Cancelled', 'Declined', 'Completed', 'Refunded'].includes(
                          appt.status
                        );
                      const canCancel = [
                        'Pending',
                        'Payment Pending',
                        'Paid',
                        'Approved',
                      ].includes(appt.status);

                      return (
                        <tr key={appt._id} className="hover:bg-surface-hover">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-ink">
                              {doctor?.name ?? 'Specialist'}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {doctor?.specialization ?? ''} · {doctor?.hospital ?? ''}
                            </p>
                          </td>
                          <td className="px-5 py-4 tabular-nums">
                            <p className="font-medium text-ink">
                              {formatDate(appt.appointmentDate)}
                            </p>
                            <p className="text-xs text-ink-muted">{appt.timeSlot}</p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="max-w-xs line-clamp-2 text-xs text-ink-body">
                              {appt.reason}
                            </p>
                            {appt.doctorNotes && (
                              <p className="mt-1 text-[11px] text-clinical">
                                Doctor note: {appt.doctorNotes}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <p className="text-xs font-semibold tabular-nums text-ink">
                              {appt.currency} {appt.consultationFee.toLocaleString()}
                            </p>
                            <div className="mt-1">
                              <PaymentStatusBadge status={appt.paymentStatus} />
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <AppointmentStatusBadge status={appt.status} />
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              {canPay && (
                                <Button
                                  size="sm"
                                  isLoading={payingId === appt._id}
                                  onClick={() => void handlePayNow(appt._id)}
                                >
                                  <CreditCard className="h-3.5 w-3.5" />
                                  <span>Pay Now</span>
                                </Button>
                              )}
                              {canCancel && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setCancelTarget(appt)}
                                >
                                  <XCircle className="h-3.5 w-3.5 text-status-roseText" />
                                  <span>Cancel</span>
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {meta && (
              <Pagination
                page={meta.page}
                limit={meta.limit}
                total={meta.total}
                totalPages={meta.totalPages}
                onPageChange={setPage}
                onLimitChange={(nextLimit) => {
                  setLimit(nextLimit);
                  setPage(1);
                }}
              />
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) cancelMutation.mutate(cancelTarget._id);
        }}
        title="Cancel Appointment"
        description={
          cancelTarget
            ? `Cancel your consultation on ${formatDate(cancelTarget.appointmentDate)} at ${cancelTarget.timeSlot}? The time slot will be released immediately.`
            : ''
        }
        confirmLabel="Confirm Cancellation"
        isLoading={cancelMutation.isPending}
      />
    </AppShell>
  );
}

export default function PatientAppointmentsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <PatientAppointmentsContent />
    </Suspense>
  );
}
