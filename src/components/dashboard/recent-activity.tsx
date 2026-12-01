'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { Badge, PatientStatusBadge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelativeTime } from '@/lib/utils';
import type { RecentActivityItem } from '@/types/api';

interface RecentActivityProps {
  items?: RecentActivityItem[];
  isLoading: boolean;
}

export function RecentActivity({ items, isLoading }: RecentActivityProps) {
  return (
    <Card>
      <CardHeader className="border-b border-hairline pb-4">
        <div>
          <CardTitle>Recent Clinical Activity</CardTitle>
          <CardDescription>
            Latest 6 physician onboardings and patient admissions
          </CardDescription>
        </div>
        <Link
          href="/patients"
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover hover:underline"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading || !items ? (
          <div className="divide-y divide-hairline">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between px-6 py-3.5">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-muted">
            No recent activity recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-hairline">
            {items.map((item) => {
              const href =
                item.type === 'doctor'
                  ? `/doctors/${item.id}`
                  : `/patients?search=${encodeURIComponent(item.name)}`;

              return (
                <Link
                  key={`${item.type}-${item.id}`}
                  href={href}
                  className="group flex items-center justify-between gap-4 px-6 py-3.5 transition-colors hover:bg-subtle"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={item.name} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink group-hover:text-brand transition-colors">
                        {item.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-ink-muted">
                        {item.type === 'doctor' ? 'Physician · ' : 'Patient · '}
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {item.type === 'patient' && item.status ? (
                      <PatientStatusBadge status={item.status} />
                    ) : (
                      <Badge variant="brand">Physician</Badge>
                    )}
                    <span className="w-16 text-right text-xs text-ink-muted tabular-nums">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
