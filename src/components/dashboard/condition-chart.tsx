'use client';

import { useRouter } from 'next/navigation';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { DashboardAnalytics } from '@/types/api';

const CONDITION_COLORS = [
  '#2563EB',
  '#0D9488',
  '#6366F1',
  '#0EA5E9',
  '#F59E0B',
  '#10B981',
  '#8B5CF6',
  '#64748B',
];

interface ConditionChartProps {
  data?: DashboardAnalytics['conditionDistribution'];
  statusDistribution?: DashboardAnalytics['statusDistribution'];
  totalPatients?: number;
  isLoading: boolean;
}

export function ConditionChart({
  data,
  statusDistribution,
  totalPatients = 0,
  isLoading,
}: ConditionChartProps) {
  const router = useRouter();
  const topConditions = (data ?? []).slice(0, 7);

  function drillDownCondition(condition: string) {
    router.push(`/patients?condition=${encodeURIComponent(condition)}`);
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Condition Distribution</CardTitle>
          <CardDescription>
            Click any slice or condition to filter the patient roster
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading || !data ? (
          <Skeleton className="h-[300px] w-full rounded-lg" />
        ) : topConditions.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-ink-muted">
            No patient condition records available yet.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid items-center gap-4 sm:grid-cols-12">
              <div className="relative h-[220px] sm:col-span-6">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={topConditions}
                      dataKey="count"
                      nameKey="condition"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={86}
                      paddingAngle={2.5}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      className="cursor-pointer focus:outline-none"
                      onClick={(sliceData) => {
                        const cond = (sliceData as { condition?: string })?.condition;
                        if (cond) drillDownCondition(cond);
                      }}
                    >
                      {topConditions.map((item, idx) => (
                        <Cell
                          key={item.condition}
                          fill={CONDITION_COLORS[idx % CONDITION_COLORS.length]}
                          className="cursor-pointer transition-opacity hover:opacity-85"
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0]?.payload as
                          | (typeof topConditions)[number]
                          | undefined;
                        if (!row) return null;
                        return (
                          <div className="rounded-lg border border-border bg-surface px-3 py-2 shadow-lg">
                            <p className="text-xs font-semibold text-ink">
                              {row.condition}
                            </p>
                            <p className="mt-0.5 text-xs text-ink-body tabular-nums">
                              {row.count} patients ({row.percentage}%) &middot; Click to filter
                            </p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Centered total metric inside donut hole */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-heading text-2xl font-bold text-ink tabular-nums">
                    {totalPatients}
                  </span>
                  <span className="text-[11px] font-medium text-ink-muted">
                    Patients
                  </span>
                </div>
              </div>

              <div className="space-y-1 sm:col-span-6">
                {topConditions.map((item, idx) => (
                  <button
                    key={item.condition}
                    type="button"
                    onClick={() => drillDownCondition(item.condition)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-brand-soft/70 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 truncate text-ink-body">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            CONDITION_COLORS[idx % CONDITION_COLORS.length],
                        }}
                      />
                      <span className="truncate font-medium">{item.condition}</span>
                    </span>
                    <span className="shrink-0 font-semibold text-ink tabular-nums">
                      {item.count}{' '}
                      <span className="font-normal text-ink-muted">
                        ({item.percentage}%)
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {statusDistribution && statusDistribution.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                {statusDistribution.map((s) => (
                  <button
                    key={s.status}
                    type="button"
                    onClick={() =>
                      router.push(`/patients?status=${encodeURIComponent(s.status)}`)
                    }
                    className="flex items-center gap-2 rounded-lg bg-subtle px-3 py-1.5 text-xs hover:bg-brand-soft hover:text-brand-hover transition-colors cursor-pointer"
                  >
                    <span className="text-ink-muted">{s.status}</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {s.count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
