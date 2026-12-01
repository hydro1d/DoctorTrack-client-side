import { ArrowLeft, Compass } from 'lucide-react';
import Link from 'next/link';
import { DoctorTrackLogo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 py-12">
      <DoctorTrackLogo className="mb-8" />
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-8 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand ring-1 ring-inset ring-blue-600/15">
          <Compass className="h-6 w-6" strokeWidth={1.75} />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-brand tabular-nums">
          404 &middot; Page Not Found
        </p>
        <h1 className="mt-2 font-heading text-xl font-bold tracking-[-0.025em] text-ink">
          We couldn&apos;t find that clinical record
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          The page or record URL may have moved or no longer exists in the directory.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link href="/dashboard">
            <Button>
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
          <Link href="/doctors">
            <Button variant="outline">Doctors</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
