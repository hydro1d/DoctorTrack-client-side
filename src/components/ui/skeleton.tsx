import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-slate-200/70', className)}
      aria-hidden="true"
    />
  );
}

export function TableSkeleton({
  rows = 6,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/90 bg-surface shadow-card">
      <div className="border-b border-border bg-subtle px-5 py-3.5">
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((_, idx) => (
            <Skeleton key={idx} className="h-3 w-20" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-hairline">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="px-5 py-4">
            <div
              className="grid items-center gap-4"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: cols }).map((__, cIdx) => (
                <Skeleton
                  key={cIdx}
                  className={cn('h-4', cIdx === 0 ? 'w-36' : 'w-24')}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
