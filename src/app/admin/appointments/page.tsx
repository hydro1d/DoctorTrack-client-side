'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck2, RefreshCw, Search, Trash2 } from 'lucide-react';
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
  AppointmentPaymentStatus,
  AppointmentStatus,
  PopulatedDoctorRef,
  PopulatedUserRef,
} from '@/types/api';

const APPOINTMENT_STATUS_FILTERS: Array<AppointmentStatus | ''> = [
  '',
  'Pending',
  'Payment Pending',
  'Paid',
  'Approved',
  'Declined',
  'Completed',
  'Cancelled',
  'Refunded',
];

const ADMIN_UPDATABLE_STATUSES: AppointmentStatus[] = [
  'Approved',
  'Declined',
  'Completed',
  'Cancelled',
  'Refunded',
];

export default function AdminAppointmentsPage() {
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | ''>('');
  const [paymentFilter, setPaymentFilter] = useState<
    AppointmentPaymentStatus | ''
  >('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'slotStartAt' | 'createdAt' | 'status'>(
    'slotStartAt'
  );
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);

  const debouncedSearch = useDebounce(searchInput, 300);

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      paymentStatus: paymentFilter || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      sortBy,
      sortOrder,
    }),
    [
      page,
      limit,
      debouncedSearch,
      statusFilter,
      paymentFilter,
      startDate,
      endDate,
      sortBy,
      sortOrder,
    ]
  );

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['admin-appointments', queryParams],
    queryFn: () => appointmentService.list(queryParams),
    enabled: Boolean(token),
    placeholderData: (prev) => prev,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) =>
      appointmentService.updateStatus(id, { status }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-analytics'] });
      toast.success(`Appointment marked as ${updated.status}`);
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Unable to update appointment status.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => appointmentService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-analytics'] });
      toast.success('Appointment removed');
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to delete appointment.'));
    },
  });

  const appointments = data?.data.appointments ?? [];
  const summary = data?.data.summary;
  const meta = data?.meta;

  function resetFilters() {
    setSearchInput('');
    setStatusFilter('');
    setPaymentFilter('');
    setStartDate('');
    setEndDate('');
    setSortBy('slotStartAt');
    setSortOrder('desc');
    setPage(1);
  }

  return (
    <AppShell
      title="All Appointments"
      subtitle="Oversee every patient booking, verify slot capacity, and intervene on appointment statuses"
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
        {summary && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Total Bookings</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-ink">
                {summary.total}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Pending / Payment</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-status-amberText">
                {summary.pending}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Approved</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-brand">
                {summary.approved}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Completed</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-status-emeraldText">
                {summary.completed}
              </p>
            </div>
          </div>
        )}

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
              placeholder="Search reason or slot..."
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
              aria-label="Filter by appointment status"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            >
              {APPOINTMENT_STATUS_FILTERS.map((s) => (
                <option key={s || 'all'} value={s}>
                  {s ? s : 'All Statuses'}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => {
                setPaymentFilter(e.target.value as AppointmentPaymentStatus | '');
                setPage(1);
              }}
              aria-label="Filter by payment status"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="">All Payments</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Unpaid">Unpaid</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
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
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split(':') as [
                  'slotStartAt' | 'createdAt' | 'status',
                  'asc' | 'desc',
                ];
                setSortBy(field);
                setSortOrder(order);
              }}
              aria-label="Sort appointments"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="slotStartAt:desc">Slot Date (Newest)</option>
              <option value="slotStartAt:asc">Slot Date (Oldest)</option>
              <option value="createdAt:desc">Booked (Newest)</option>
            </select>

            {(searchInput || statusFilter || paymentFilter || startDate || endDate) && (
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
            description="No bookings match the selected status, payment, or date filters."
            actionLabel="Clear Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border/90 bg-surface shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left">
                  <thead>
                    <tr className="border-b border-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      <th className="px-5 py-3.5">Patient</th>
                      <th className="px-5 py-3.5">Doctor</th>
                      <th className="px-5 py-3.5">Schedule</th>
                      <th className="px-5 py-3.5">Fee / Payment</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline text-sm">
                    {appointments.map((appt) => {
                      const patient =
                        typeof appt.patientUserId === 'object'
                          ? (appt.patientUserId as PopulatedUserRef)
                          : null;
                      const doctor =
                        typeof appt.doctorId === 'object'
                          ? (appt.doctorId as PopulatedDoctorRef)
                          : null;

                      return (
                        <tr key={appt._id} className="hover:bg-surface-hover">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-ink">
                              {patient?.name ?? 'Patient'}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {patient?.email ?? ''}
                            </p>
                            <p className="mt-1 line-clamp-1 text-xs text-ink-body">
                              {appt.reason}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-medium text-ink">
                              {doctor?.name ?? 'Doctor'}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {doctor?.specialization ?? ''}
                            </p>
                          </td>
                          <td className="px-5 py-4 tabular-nums">
                            <p className="font-medium text-ink">
                              {formatDate(appt.appointmentDate)}
                            </p>
                            <p className="text-xs text-ink-muted">{appt.timeSlot}</p>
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
                              <select
                                aria-label="Change appointment status"
                                value=""
                                disabled={statusMutation.isPending}
                                onChange={(e) => {
                                  const nextStatus = e.target.value as AppointmentStatus;
                                  if (nextStatus) {
                                    statusMutation.mutate({
                                      id: appt._id,
                                      status: nextStatus,
                                    });
                                  }
                                }}
                                className="h-8 rounded-lg border border-border bg-surface px-2 text-xs font-medium text-ink focus:border-brand focus:outline-none"
                              >
                                <option value="">Set status...</option>
                                {ADMIN_UPDATABLE_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(appt)}
                                aria-label="Delete appointment"
                                className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-status-roseBg hover:text-status-roseText cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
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
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget._id);
        }}
        title="Delete Appointment Record"
        description="Permanently delete this appointment record? This action cannot be undone."
        confirmLabel="Delete Appointment"
        isLoading={deleteMutation.isPending}
      />
    </AppShell>
  );
}
