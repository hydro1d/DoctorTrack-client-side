'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { DashboardAnalytics } from '@/types/api';

interface WorkloadChartProps {
  data?: DashboardAnalytics['patientsPerDoctor'];
  isLoading: boolean;
}

export function WorkloadChart({ data, isLoading }: WorkloadChartProps) {
  const router = useRouter();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const topDoctors = (data ?? []).slice(0, 8).map((doc) => ({
    ...doc,
    shortName: doc.name.replace(/^Dr\.\s*/i, ''),
  }));

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Patients per Doctor</CardTitle>
          <CardDescription>
            Click any physician bar to open their profile &amp; caseload
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading || !data ? (
          <Skeleton className="h-[300px] w-full rounded-lg" />
        ) : topDoctors.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-ink-muted">
            No doctor workload data available yet.
          </div>
        ) : (
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topDoctors}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={120}
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#EFF6FF', opacity: 0.7 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0]?.payload as
                      | (typeof topDoctors)[number]
                      | undefined;
                    if (!row) return null;
                    return (
                      <div className="rounded-lg border border-border bg-surface px-3.5 py-2.5 shadow-lg">
                        <p className="text-xs font-semibold text-ink">{row.name}</p>
                        <p className="text-[11px] text-ink-muted">
                          {row.specialization} &middot; {row.hospital}
                        </p>
                        <p className="mt-1.5 text-xs font-semibold text-brand tabular-nums">
                          {row.patientCount} assigned patients &middot; Click to view
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="patientCount"
                  name="Patients"
                  radius={[0, 6, 6, 0]}
                  barSize={20}
                  className="cursor-pointer"
                  onMouseEnter={(_bar, idx) => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={(barData) => {
                    const id = (barData as { doctorId?: string })?.doctorId;
                    if (id) router.push(`/doctors/${id}`);
                  }}
                >
                  {topDoctors.map((doc, idx) => {
                    const isHovered = hoveredIndex === idx;
                    const fill =
                      doc.patientCount >= 7
                        ? isHovered
                          ? '#B45309'
                          : '#D97706'
                        : isHovered
                          ? '#1D4ED8'
                          : '#2563EB';
                    return (
                      <Cell
                        key={doc.doctorId}
                        fill={fill}
                        className="cursor-pointer transition-colors"
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
