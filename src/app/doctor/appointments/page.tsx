'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarCheck2,
  Check,
  CheckCheck,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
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
import type {
  Appointment,
  AppointmentStatus,
  PopulatedUserRef,
} from '@/types/api';

export default function DoctorAppointmentsPage() {
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | ''>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [actionConfirm, setActionConfirm] = useState<{
    appointment: Appointment;
    status: AppointmentStatus;
    title: string;
    description: string;
  } | null>(null);

  const debouncedSearch = useDebounce(searchInput, 300);

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      sortBy: 'slotStartAt' as const,
      sortOrder,
    }),
    [page, limit, debouncedSearch, statusFilter, startDate, endDate, sortOrder]
  );

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['doctor-appointments', queryParams],
    queryFn: () => appointmentService.list(queryParams),
    enabled: Boolean(token),
    placeholderData: (prev) => prev,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) =>
      appointmentService.updateStatus(id, { status }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-portal-overview'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-pending-requests'] });
      toast.success(`Appointment marked as ${updated.status}`);
      setActionConfirm(null);
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Unable to update status.'));
    },
  });

  const appointments = data?.data.appointments ?? [];
  const meta = data?.meta;

  function resetFilters() {
    setSearchInput('');
    setStatusFilter('');
    setStartDate('');
    setEndDate('');
    setSortOrder('desc');
    setPage(1);
  }

  return (
    <AppShell
      title="My Schedule & Requests"
      subtitle="Approve patient consultations, update visit outcomes, and manage upcoming sessions"
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search visit reason or slot..."
              className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as AppointmentStatus | '');
                setPage(1);
              }}
              aria-label="Filter by status"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Payment Pending">Payment Pending</option>
              <option value="Paid">Paid</option>
              <option value="Approved">Approved</option>
              <option value="Completed">Completed</option>
              <option value="Declined">Declined</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              aria-label="Start date"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              aria-label="End date"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            />

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
              aria-label="Sort schedule"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="desc">Newest Date First</option>
              <option value="asc">Earliest Date First</option>
            </select>

            {(searchInput || statusFilter || startDate || endDate) && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Reset
              </Button>
            )}
          </div>
        </div>

        {isLoading || !token ? (
          <TableSkeleton rows={6} cols={6} />
        ) : isError ? (
          <div className="rounded-xl border border-rose-200 bg-status-roseBg p-6 text-center">
            <p className="text-sm font-semibold text-status-roseText">
              Unable to load appointments
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={CalendarCheck2}
            title="No appointments found"
            description="Patient consultations booked under your profile will appear here."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border/90 bg-surface shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left">
                  <thead>
                    <tr className="border-b border-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      <th className="px-5 py-3.5">Patient</th>
                      <th className="px-5 py-3.5">Date &amp; Slot</th>
                      <th className="px-5 py-3.5">Reason &amp; Notes</th>
                      <th className="px-5 py-3.5">Payment</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Workflow Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline text-sm">
                    {appointments.map((appt) => {
                      const patient =
                        typeof appt.patientUserId === 'object'
                          ? (appt.patientUserId as PopulatedUserRef)
                          : null;
                      const canApproveDecline = [
                        'Pending',
                        'Payment Pending',
                        'Paid',
                      ].includes(appt.status);
                      const canCompleteOrCancel = appt.status === 'Approved';

                      return (
                        <tr key={appt._id} className="hover:bg-surface-hover">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-ink">
                              {patient?.name ?? 'Patient'}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {patient?.email ?? ''}
                            </p>
                            {patient?.phone && (
                              <p className="text-xs tabular-nums text-ink-muted">
                                {patient.phone}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4 tabular-nums">
                            <p className="font-medium text-ink">
                              {formatDate(appt.appointmentDate)}
                            </p>
                            <p className="text-xs text-ink-muted">{appt.timeSlot}</p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="max-w-xs line-clamp-2 text-xs font-medium text-ink-body">
                              {appt.reason}
                            </p>
                            {appt.notes && (
                              <p className="mt-0.5 max-w-xs line-clamp-1 text-[11px] text-ink-muted">
                                {appt.notes}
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
                              {canApproveDecline && (
                                <>
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      setActionConfirm({
                                        appointment: appt,
                                        status: 'Approved',
                                        title: 'Approve Consultation',
                                        description: `Approve appointment with ${patient?.name ?? 'this patient'} on ${formatDate(appt.appointmentDate)} at ${appt.timeSlot}?`,
                                      })
                                    }
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Approve</span>
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      setActionConfirm({
                                        appointment: appt,
                                        status: 'Declined',
                                        title: 'Decline Consultation',
                                        description: `Decline appointment request on ${formatDate(appt.appointmentDate)} at ${appt.timeSlot}?`,
                                      })
                                    }
                                  >
                                    <X className="h-3.5 w-3.5 text-status-roseText" />
                                    <span>Decline</span>
                                  </Button>
                                </>
                              )}

                              {canCompleteOrCancel && (
                                <>
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    className="bg-clinical hover:bg-clinical/90 bg-none"
                                    onClick={() =>
                                      setActionConfirm({
                                        appointment: appt,
                                        status: 'Completed',
                                        title: 'Mark Consultation Completed',
                                        description: `Confirm that consultation on ${formatDate(appt.appointmentDate)} at ${appt.timeSlot} has been completed?`,
                                      })
                                    }
                                  >
                                    <CheckCheck className="h-3.5 w-3.5" />
                                    <span>Complete</span>
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      setActionConfirm({
                                        appointment: appt,
                                        status: 'Cancelled',
                                        title: 'Cancel Approved Appointment',
                                        description: `Cancel this approved appointment? The slot will become open again.`,
                                      })
                                    }
                                  >
                                    Cancel
                                  </Button>
                                </>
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
        open={Boolean(actionConfirm)}
        onClose={() => setActionConfirm(null)}
        onConfirm={() => {
          if (actionConfirm) {
            statusMutation.mutate({
              id: actionConfirm.appointment._id,
              status: actionConfirm.status,
            });
          }
        }}
        title={actionConfirm?.title ?? ''}
        description={actionConfirm?.description ?? ''}
        confirmLabel={`Confirm ${actionConfirm?.status ?? ''}`}
        isLoading={statusMutation.isPending}
      />
    </AppShell>
  );
}
