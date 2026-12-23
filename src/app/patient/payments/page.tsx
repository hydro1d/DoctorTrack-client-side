'use client';

import { useQuery } from '@tanstack/react-query';
import { CreditCard, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PaymentStatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { TableSkeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/lib/auth-store';
import { formatDate } from '@/lib/utils';
import { paymentService } from '@/services/payment.service';
import type { PaymentRecordStatus, PopulatedDoctorRef } from '@/types/api';

export default function PatientPaymentsPage() {
  const token = useAuthStore((s) => s.token);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState<PaymentRecordStatus | ''>('');

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['patient-payments', page, limit, statusFilter],
    queryFn: () =>
      paymentService.list({
        page,
        limit,
        status: statusFilter || undefined,
      }),
    enabled: Boolean(token),
    placeholderData: (prev) => prev,
  });

  const payments = data?.data.payments ?? [];
  const summary = data?.data.summary;
  const meta = data?.meta;

  return (
    <AppShell
      title="Payment History"
      subtitle="Verified SSLCommerz consultation receipts and pending checkout attempts"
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
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Total Paid</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-status-emeraldText">
                BDT {summary.totalPaidAmount.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Verified Receipts</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-ink">
                {summary.paidCount}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Pending</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-status-amberText">
                {summary.pendingCount}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Total Records</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-ink">
                {summary.totalTransactions}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as PaymentRecordStatus | '');
              setPage(1);
            }}
            aria-label="Filter payments by status"
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
          >
            <option value="">All Payment Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Refunded">Refunded</option>
          </select>

          <Link href="/patient/appointments">
            <Button variant="outline" size="sm">
              Go to My Appointments
            </Button>
          </Link>
        </div>

        {isLoading || !token ? (
          <TableSkeleton rows={5} cols={5} />
        ) : isError ? (
          <div className="rounded-xl border border-rose-200 bg-status-roseBg p-6 text-center">
            <p className="text-sm font-semibold text-status-roseText">
              Unable to load payment history
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No payment transactions yet"
            description="Your consultation checkout receipts will appear here once paid."
            actionLabel="Browse Doctors"
            onAction={() => {
              window.location.href = '/patient/doctors';
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border/90 bg-surface shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left">
                  <thead>
                    <tr className="border-b border-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      <th className="px-5 py-3.5">Transaction ID</th>
                      <th className="px-5 py-3.5">Doctor</th>
                      <th className="px-5 py-3.5">Amount</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline text-sm">
                    {payments.map((payment) => {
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
                            {payment.cardType && (
                              <p className="mt-0.5 text-[11px] text-ink-muted">
                                {payment.cardType}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-medium text-ink">
                              {doctor?.name ?? 'Specialist'}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {doctor?.specialization ?? ''}
                            </p>
                          </td>
                          <td className="px-5 py-4 font-semibold tabular-nums text-ink">
                            {payment.currency} {payment.amount.toLocaleString()}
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
