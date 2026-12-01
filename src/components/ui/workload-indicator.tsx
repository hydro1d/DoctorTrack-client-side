import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { getWorkloadMeta } from '@/lib/workload';

interface WorkloadIndicatorProps {
  patientCount: number;
  compact?: boolean;
  className?: string;
}

export function WorkloadIndicator({
  patientCount,
  compact = false,
  className,
}: WorkloadIndicatorProps) {
  const meta = getWorkloadMeta(patientCount);

  return (
    <div className={cn('inline-flex flex-col gap-1.5', className)}>
      <div className="flex items-center gap-2">
        <Badge variant={meta.badgeVariant} className="text-[11px] px-2 py-0">
          {meta.label}
        </Badge>
        {!compact && (
          <span className="text-[11px] font-medium text-ink-muted tabular-nums">
            {patientCount} {patientCount === 1 ? 'pt' : 'pts'}
          </span>
        )}
      </div>
      <div
        className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100"
        title={`${patientCount} assigned patients (${meta.label})`}
      >
        <div
          className={cn('h-full rounded-full transition-all duration-300', meta.barColorClass)}
          style={{ width: `${meta.percent}%` }}
        />
      </div>
    </div>
  );
}
