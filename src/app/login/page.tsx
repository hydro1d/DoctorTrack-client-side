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
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { DoctorTrackLogo } from '@/components/layout/logo';
import { ServerWakeBanner } from '@/components/layout/server-wake-banner';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/auth-store';
import { authService } from '@/services/auth.service';
import type { UserRole } from '@/types/api';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    'Google OAuth credentials are not configured on the server yet.',
  google_cancelled: 'Google Sign-In was cancelled.',
  google_invalid_state: 'Google Sign-In session expired. Please try again.',
  google_token_failed: 'Could not exchange Google authorization code.',
  google_profile_failed: 'Could not retrieve your Google profile.',
  google_unverified_email: 'Your Google account email is not verified.',
  account_blocked: 'Your account has been suspended by an administrator.',
};

function getRoleHome(role: UserRole): string {
  if (role === 'admin') return '/dashboard';
  if (role === 'doctor') return '/doctor';
  return '/patient';
}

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

  useEffect(() => {
    const errCode = searchParams.get('error');
    if (errCode) {
      toast.error(
        OAUTH_ERROR_MESSAGES[errCode] || 'Authentication error. Please try again.'
      );
    }
  }, [searchParams]);

  function fillDemo(role: UserRole) {
    if (role === 'admin') {
      setEmail('admin@doctortrack.com');
      setPassword('Admin@123');
      toast.info('Demo Admin credentials filled');
    } else if (role === 'doctor') {
      setEmail('doctor@doctortrack.com');
      setPassword('Doctor@123');
      toast.info('Demo Doctor credentials filled');
    } else {
      setEmail('patient@doctortrack.com');
      setPassword('Patient@123');
      toast.info('Demo Patient credentials filled');
    }
    setFieldErrors({});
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
      const roleHome = getRoleHome(session.user.role);
      const safeRedirect =
        redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//')
          ? redirectTo
          : roleHome;
      router.replace(safeRedirect);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  const googleUrl = authService.getGoogleLoginUrl(
    searchParams.get('redirect') || undefined
  );

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left High-Trust Healthcare Blue Editorial Panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0F2547] via-[#173B7A] to-[#1D58D8] px-12 py-12 text-white lg:col-span-6 lg:flex xl:px-16">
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
              Role-Based Healthcare Appointment Platform
            </span>
            <h1 className="mt-5 font-heading text-3xl font-bold leading-tight tracking-[-0.025em] text-white xl:text-4xl">
              Seamless bookings, clinical schedules, and trusted care coordination.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-blue-100/85">
              DoctTrackAppoint connects patients, physicians, and clinic
              administrators with real-time slot availability, SSLCommerz
              payments, and live operational analytics.
            </p>
          </div>

          <div className="mt-10 max-w-lg rounded-xl border border-white/15 bg-white/[0.08] p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-white/15 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-400/20 text-teal-200">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-heading text-xs font-semibold text-white">
                    DoctTrackAppoint Platform
                  </p>
                  <p className="text-[11px] text-blue-200/80">
                    Double-Booking Safe &middot; Server-Verified Payments
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Live
              </span>
            </div>

            <ul className="mt-4 space-y-2.5 text-xs text-blue-100/90">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-300" />
                <span>Patients: Browse specialists, book open slots &amp; pay securely</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-300" />
                <span>Doctors: Manage weekly slots, approve or complete visits</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-300" />
                <span>Admins: Full roster, role governance, appointments &amp; payments</span>
              </li>
            </ul>
          </div>
        </div>

        <p className="relative z-10 text-xs text-blue-200/70">
          DoctTrackAppoint &middot; Healthcare Appointment &amp; Practice Operations.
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
                Sign in to DoctTrackAppoint
              </h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                Access your Patient, Doctor, or Admin portal.
              </p>
            </div>

            <ServerWakeBanner />

            {/* Evaluator Quick Access */}
            <div className="mt-5 rounded-xl border border-blue-200/70 bg-brand-soft p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-hover">
                <Sparkles className="h-3.5 w-3.5 text-brand" />
                Quick Demo Credentials
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('patient')}
                  className="rounded-full border border-blue-200 bg-surface px-3 py-1 text-xs font-semibold text-brand-hover shadow-sm hover:bg-blue-50 transition-colors cursor-pointer"
                >
                  Patient Demo
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('doctor')}
                  className="rounded-full border border-teal-200 bg-surface px-3 py-1 text-xs font-semibold text-clinical shadow-sm hover:bg-teal-50 transition-colors cursor-pointer"
                >
                  Doctor Demo
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin')}
                  className="rounded-full border border-slate-200 bg-surface px-3 py-1 text-xs font-semibold text-ink shadow-sm hover:bg-subtle transition-colors cursor-pointer"
                >
                  Admin Demo
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-ink"
                >
                  Email Address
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
                    placeholder="you@example.com"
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
                className="w-full"
              >
                <span>Sign in to Portal</span>
                {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Or continue with
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <a
              href={googleUrl}
              className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:bg-subtle hover:border-slate-300 transition-colors"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </a>

            <p className="mt-6 text-center text-xs text-ink-muted">
              New patient?{' '}
              <Link
                href="/register"
                className="font-semibold text-brand hover:text-brand-hover hover:underline"
              >
                Create an account
              </Link>
            </p>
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
