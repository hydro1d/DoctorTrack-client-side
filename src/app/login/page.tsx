'use client';

import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { DoctorTrackLogo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/auth-store';
import { authService } from '@/services/auth.service';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  function handleFillDemo() {
    setEmail('admin@doctortrack.com');
    setPassword('Admin@123');
    setFieldErrors({});
    toast.info('Demo admin credentials filled');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errs = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: errs.email?.[0],
        password: errs.password?.[0],
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await authService.login(parsed.data);
      setSession(session.user, session.token);
      toast.success(`Welcome back, ${session.user.name}`);
      const redirectTo = searchParams.get('redirect');
      const safeRedirect =
        redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//')
          ? redirectTo
          : '/dashboard';
      router.replace(safeRedirect);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left High-Trust Healthcare Blue Editorial Panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0F2547] via-[#173B7A] to-[#1D58D8] px-12 py-12 text-white lg:col-span-6 lg:flex xl:px-16">
        {/* Crisp architectural dot-grid texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        <div className="relative z-10">
          <DoctorTrackLogo inverted />

          <div className="mt-14 max-w-lg">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-sky-100">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
              Outpatient Practice Intelligence
            </span>
            <h1 className="mt-5 font-heading text-3xl font-bold leading-tight tracking-[-0.025em] text-white xl:text-4xl">
              Precision clinical operations for modern care teams.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-blue-100/85">
              DoctorTrack unites physician rosters, patient caseloads, and real-time
              clinic analytics in one crisp, high-trust administrative workspace.
            </p>
          </div>

          {/* Clean Glass-Bordered Clinical Preview Card */}
          <div className="mt-10 max-w-lg rounded-xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-white/15 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-400/20 text-teal-200">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-heading text-xs font-semibold text-white">
                    Live Practice Telemetry
                  </p>
                  <p className="text-[11px] text-blue-200/80">
                    99.9% Indexed Query Speed &middot; Real-time Care Analytics
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Active
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 tabular-nums">
              <div>
                <p className="text-[11px] text-blue-200/75">Physicians</p>
                <p className="mt-0.5 font-heading text-xl font-bold text-white">15</p>
              </div>
              <div>
                <p className="text-[11px] text-blue-200/75">Active Cohort</p>
                <p className="mt-0.5 font-heading text-xl font-bold text-white">68+</p>
              </div>
              <div>
                <p className="text-[11px] text-blue-200/75">Query Plan</p>
                <p className="mt-0.5 font-heading text-xl font-bold text-teal-200">IXSCAN</p>
              </div>
            </div>

            <ul className="mt-4 space-y-2 border-t border-white/15 pt-3.5 text-xs text-blue-100/90">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-300" />
                <span>Cmd+K global search across doctors and patients</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-300" />
                <span>Optimistic inline care status &amp; chart drill-downs</span>
              </li>
            </ul>
          </div>
        </div>

        <p className="relative z-10 text-xs text-blue-200/70">
          DoctorTrack Administrative Portal &middot; Built with SimplePractice &amp;
          Stripe clarity.
        </p>
      </section>

      {/* Right Bright Canvas with Razor-Sharp White Card */}
      <section className="flex flex-col justify-center bg-canvas px-6 py-12 sm:px-10 lg:col-span-6">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <DoctorTrackLogo />
          </div>

          <div className="rounded-xl border border-border bg-surface p-7 shadow-card sm:p-9">
            <div>
              <h2 className="font-heading text-2xl font-bold tracking-[-0.025em] text-ink">
                Sign in to DoctorTrack
              </h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                Enter your administrator credentials to access the care portal.
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-blue-200/70 bg-brand-soft p-3.5">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-hover">
                  <Sparkles className="h-3.5 w-3.5 text-brand" />
                  Evaluator Quick Access
                </p>
                <p className="mt-0.5 truncate text-[11px] text-ink-body">
                  admin@doctortrack.com / Admin@123
                </p>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="shrink-0 rounded-full border border-blue-200 bg-surface px-3 py-1.5 text-xs font-semibold text-brand-hover shadow-sm hover:bg-blue-50 transition-colors cursor-pointer"
              >
                Fill Demo Admin Credentials
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-ink"
                >
                  Work Email
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    strokeWidth={1.75}
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="admin@doctortrack.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs text-rose-600">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-ink"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    strokeWidth={1.75}
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-10 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 text-xs text-rose-600">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                isLoading={isSubmitting}
                className="w-full mt-2"
              >
                <span>Sign in to Portal</span>
                {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              </Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading sign-in portal...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
