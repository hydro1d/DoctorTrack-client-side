import { Sparkles } from 'lucide-react';
import Link from 'next/link';
import type { DashboardAnalytics } from '@/types/api';

interface ClinicalInsightsProps {
  analytics?: DashboardAnalytics;
  isLoading: boolean;
}

export function ClinicalInsights({ analytics, isLoading }: ClinicalInsightsProps) {
  if (isLoading || !analytics) return null;

  const topDoctor = analytics.patientsPerDoctor[0];
  const avg = analytics.kpis.avgPatientsPerDoctor;
  const topCondition = analytics.conditionDistribution[0];

  if (!topDoctor && !topCondition) return null;

  const ratio =
    avg > 0 && topDoctor
      ? Number((topDoctor.patientCount / avg).toFixed(1))
      : null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-[#BFDBFE]/70 bg-gradient-to-r from-[#EFF6FF] via-[#F0FDFA] to-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-sm ring-1 ring-blue-100">
        <Sparkles className="h-3.5 w-3.5" />
      </div>
      <p className="text-xs leading-relaxed text-ink-body sm:text-[13px]">
        <strong className="font-semibold text-ink">Clinical Insight:</strong>{' '}
        {topDoctor && topDoctor.patientCount > 0 ? (
          <>
            <Link
              href={`/doctors/${topDoctor.doctorId}`}
              className="font-semibold text-brand hover:underline"
            >
              {topDoctor.name}
            </Link>{' '}
            currently manages the highest caseload (
            <span className="font-semibold text-ink tabular-nums">
              {topDoctor.patientCount} patients
            </span>
            {ratio ? ` — ${ratio}× clinic average` : ''}).
          </>
        ) : (
          'Directory ready for initial patient assignment.'
        )}
        {topCondition && (
          <>
            {' '}
            Most prevalent condition:{' '}
            <Link
              href={`/patients?condition=${encodeURIComponent(topCondition.condition)}`}
              className="font-semibold text-clinical hover:underline"
            >
              {topCondition.condition} ({topCondition.percentage}%)
            </Link>
            .
          </>
        )}
      </p>
    </div>
  );
}
