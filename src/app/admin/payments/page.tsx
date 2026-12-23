'use client';

import { useQuery } from '@tanstack/react-query';
import { CreditCard, RefreshCw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PaymentStatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { TableSkeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/lib/auth-store';
import { formatDate } from '@/lib/utils';
import { paymentService } from '@/services/payment.service';
import type {
  PaymentRecordStatus,
  PopulatedDoctorRef,
  PopulatedUserRef,
} from '@/types/api';

export default function AdminPaymentsPage() {
  const token = useAuthStore((s) => s.token);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentRecordStatus | ''>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'amount' | 'status'>(
    'createdAt'
  );
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const debouncedSearch = useDebounce(searchInput, 300);

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      sortBy,
      sortOrder,
    }),
    [page, limit, debouncedSearch, statusFilter, startDate, endDate, sortBy, sortOrder]
  );

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['admin-payments', queryParams],
    queryFn: () => paymentService.list(queryParams),
    enabled: Boolean(token),
    placeholderData: (prev) => prev,
  });

  const payments = data?.data.payments ?? [];
  const summary = data?.data.summary;
  const meta = data?.meta;

  function resetFilters() {
    setSearchInput('');
    setStatusFilter('');
    setStartDate('');
    setEndDate('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  }

  return (
    <AppShell
      title="Payments & Transactions"
      subtitle="Monitor SSLCommerz transactions, verified settlements, and appointment payment statuses"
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
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Total Transactions</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-ink">
                {summary.totalTransactions}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Verified Paid</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-status-emeraldText">
                BDT {summary.totalPaidAmount.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Paid Count</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-brand">
                {summary.paidCount}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Pending</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-status-amberText">
                {summary.pendingCount}
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-border bg-surface p-4 shadow-card lg:col-span-1">
              <p className="text-xs font-medium text-ink-muted">Failed / Refunded</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-status-roseText">
                {summary.failedCount + summary.refundedCount}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search by transaction ID or card..."
              className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as PaymentRecordStatus | '');
                setPage(1);
              }}
              aria-label="Filter by payment status"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Cancelled">Cancelled</option>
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
                  'createdAt' | 'amount' | 'status',
                  'asc' | 'desc',
                ];
                setSortBy(field);
                setSortOrder(order);
              }}
              aria-label="Sort payments"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="createdAt:desc">Newest First</option>
              <option value="amount:desc">Highest Amount</option>
              <option value="amount:asc">Lowest Amount</option>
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
              Unable to load payment records
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No payment transactions found"
            description="Transactions will appear here once patients initiate SSLCommerz appointment checkouts."
            actionLabel="Clear Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border/90 bg-surface shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left">
                  <thead>
                    <tr className="border-b border-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      <th className="px-5 py-3.5">Transaction ID</th>
                      <th className="px-5 py-3.5">Patient</th>
                      <th className="px-5 py-3.5">Doctor</th>
                      <th className="px-5 py-3.5">Amount</th>
                      <th className="px-5 py-3.5">Gateway / Method</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline text-sm">
                    {payments.map((payment) => {
                      const patient =
                        typeof payment.patientUserId === 'object'
                          ? (payment.patientUserId as PopulatedUserRef)
                          : null;
                      const doctor =
                        typeof payment.doctorId === 'object'
                          ? (payment.doctorId as PopulatedDoctorRef)
                          : null;

                      return (
                        <tr key={payment._id} className="hover:bg-surface-hover">
                          <td className="px-5 py-4">
                            <p className="font-mono text-xs font-semibold text-ink">
                              {payment.tranId}
                            </p>
                            {payment.valId && (
                              <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                                Val: {payment.valId}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-medium text-ink">
                              {patient?.name ?? 'Patient'}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {patient?.email ?? ''}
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
                          <td className="px-5 py-4 font-semibold tabular-nums text-ink">
                            {payment.currency} {payment.amount.toLocaleString()}
                          </td>
                          <td className="px-5 py-4 text-xs text-ink-body">
                            <span className="uppercase font-medium">{payment.gateway}</span>
                            {payment.cardType && (
                              <span className="block text-ink-muted">
                                {payment.cardType}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <PaymentStatusBadge status={payment.status} />
                          </td>
                          <td className="px-5 py-4 text-xs tabular-nums text-ink-muted">
                            {formatDate(payment.verifiedAt || payment.createdAt)}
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
    </AppShell>
  );
}
