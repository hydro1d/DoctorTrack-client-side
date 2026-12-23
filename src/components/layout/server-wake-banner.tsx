'use client';

import { useServerStatusStore } from '@/lib/server-warmup';

export function ServerWakeBanner() {
  const status = useServerStatusStore((s) => s.status);

  if (status !== 'waking' && status !== 'unreachable') {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mt-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
        status === 'waking'
          ? 'border-amber-200 bg-amber-50 text-amber-800'
          : 'border-rose-200 bg-rose-50 text-rose-700'
      }`}
    >
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${
          status === 'waking' ? 'animate-pulse bg-amber-500' : 'bg-rose-500'
        }`}
      />
      <span>
        {status === 'waking'
          ? 'Waking up cloud API server (first visit may take ~30–45s)...'
          : 'API server is taking longer than expected to respond.'}
      </span>
    </div>
  );
}
