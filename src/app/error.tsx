'use client';

import { AlertCircle, Home, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { DoctorTrackLogo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 py-12">
      <DoctorTrackLogo className="mb-8" />
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-8 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-600/20">
          <AlertCircle className="h-6 w-6" strokeWidth={1.75} />
        </div>
        <h1 className="mt-4 font-heading text-xl font-bold tracking-[-0.025em] text-ink">
          Something interrupted this view
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {error.message ||
            'An unexpected error occurred while loading clinical data.'}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button onClick={reset}>
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>
          <Link href="/dashboard">
            <Button variant="outline">
              <Home className="h-4 w-4" />
              Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
