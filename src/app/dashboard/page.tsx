'use client';

import { useQuery } from '@tanstack/react-query';
import { CalendarCheck2, CreditCard, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { ClinicalInsights } from '@/components/dashboard/clinical-insights';
import { KpiCards } from '@/components/dashboard/kpi-cards';
import { RecentActivity } from '@/components/dashboard/recent-activity';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/lib/auth-store';
import { dashboardService } from '@/services/dashboard.service';
import type { AnalyticsRange } from '@/types/api';

function ChartCardSkeleton({ heightClass }: { heightClass: string }) {
  return (
    <Card>
      <CardHeader>
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-3 w-64" />
        </div>
      </CardHeader>
      <CardContent>
        <Skeleton className={`${heightClass} w-full rounded-lg`} />
      </CardContent>
    </Card>
  );
}

const TimelineChart = dynamic(
  () =>
    import('@/components/dashboard/timeline-chart').then((m) => m.TimelineChart),
  { ssr: false, loading: () => <ChartCardSkeleton heightClass="h-[290px]" /> }
);

const WorkloadChart = dynamic(
  () =>
    import('@/components/dashboard/workload-chart').then((m) => m.WorkloadChart),
  { ssr: false, loading: () => <ChartCardSkeleton heightClass="h-[300px]" /> }
);

const ConditionChart = dynamic(
  () =>
    import('@/components/dashboard/condition-chart').then((m) => m.ConditionChart),
  { ssr: false, loading: () => <ChartCardSkeleton heightClass="h-[300px]" /> }
);

export default function DashboardPage() {
  const token = useAuthStore((s) => s.token);
  const [range, setRange] = useState<AnalyticsRange>('30d');

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['dashboard-analytics', range],
    queryFn: () => dashboardService.getAnalytics(range),
    enabled: Boolean(token),
  });

  return (
    <AppShell
      title="Clinic Overview"
      subtitle="Live physician capacity, patient intake velocity, and clinical distribution"
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh analytics"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Link href="/doctors?action=new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              <span>Add Doctor</span>
            </Button>
          </Link>
        </div>
      }
    >
      {isError ? (
        <div className="rounded-xl border border-rose-200 bg-status-roseBg p-6 text-center">
          <p className="font-heading text-sm font-semibold text-status-roseText">
            Unable to load clinic analytics
          </p>
          <p className="mt-1 text-xs text-ink-body">
            Please verify that the DoctTrackAppoint API server is running.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => void refetch()}
          >
            Try Again
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <KpiCards kpis={data?.kpis} isLoading={isLoading || !token} />

          <ClinicalInsights analytics={data} isLoading={isLoading || !token} />

          <TimelineChart
            data={data?.timeline}
            range={range}
            onRangeChange={setRange}
            isLoading={isLoading || !token}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <WorkloadChart
              data={data?.patientsPerDoctor}
              isLoading={isLoading || !token}
            />
            <ConditionChart
              data={data?.conditionDistribution}
              statusDistribution={data?.statusDistribution}
              totalPatients={data?.kpis.totalPatients}
              isLoading={isLoading || !token}
            />
          </div>

          <RecentActivity
            items={data?.recentActivity}
            isLoading={isLoading || !token}
          />

          {data?.platformStats && (
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-heading text-base font-semibold text-ink">
                    Appointment &amp; Revenue Operations
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Live cross-role bookings, SSLCommerz collections, and account totals
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href="/admin/appointments">
                    <Button variant="outline" size="sm">
                      <CalendarCheck2 className="h-3.5 w-3.5" />
                      <span>Appointments</span>
                    </Button>
                  </Link>
                  <Link href="/admin/payments">
                    <Button variant="outline" size="sm">
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>Payments</span>
                    </Button>
                  </Link>
                  <Link href="/admin/users">
                    <Button variant="outline" size="sm">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Users</span>
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                  <div className="rounded-lg border border-border bg-surface-subtle/60 p-3.5">
                    <p className="text-[11px] font-medium text-ink-muted">Total Appointments</p>
                    <p className="mt-1 font-heading text-xl font-bold tabular-nums text-ink">
                      {data.platformStats.totalAppointments}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-subtle/60 p-3.5">
                    <p className="text-[11px] font-medium text-ink-muted">Pending Requests</p>
                    <p className="mt-1 font-heading text-xl font-bold tabular-nums text-status-amberText">
                      {data.platformStats.pendingRequests}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-subtle/60 p-3.5">
                    <p className="text-[11px] font-medium text-ink-muted">Approved / Completed</p>
                    <p className="mt-1 font-heading text-xl font-bold tabular-nums text-accent">
                      {data.platformStats.approvedAppointments +
                        data.platformStats.completedAppointments}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-subtle/60 p-3.5">
                    <p className="text-[11px] font-medium text-ink-muted">Paid Revenue</p>
                    <p className="mt-1 font-heading text-xl font-bold tabular-nums text-status-emeraldText">
                      BDT {data.platformStats.totalRevenue.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-subtle/60 p-3.5 col-span-2 sm:col-span-1">
                    <p className="text-[11px] font-medium text-ink-muted">Registered Users</p>
                    <p className="mt-1 font-heading text-xl font-bold tabular-nums text-ink">
                      {data.platformStats.totalUsers}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </AppShell>
  );
}
