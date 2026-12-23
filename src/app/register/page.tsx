'use client';

import { ArrowRight, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { DoctorTrackLogo } from '@/components/layout/logo';
import { ServerWakeBanner } from '@/components/layout/server-wake-banner';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/auth-store';
import { authService } from '@/services/auth.service';
import type { PatientGender } from '@/types/api';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().trim().max(30).optional(),
  age: z.coerce.number().int().min(0).max(130).optional(),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
});

export default function RegisterPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<PatientGender>('Female');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});

    const parsed = registerSchema.safeParse({
      name,
      email,
      password,
      phone: phone || undefined,
      age: age ? Number(age) : undefined,
      gender,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      const errs = parsed.error.flatten().fieldErrors;
      for (const [k, msgs] of Object.entries(errs)) {
        if (msgs?.[0]) next[k] = msgs[0];
      }
      setFieldErrors(next);
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await authService.register(parsed.data);
      setSession(session.user, session.token);
      toast.success(`Welcome to DoctTrackAppoint, ${session.user.name}!`);
      router.replace('/patient');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <DoctorTrackLogo />
        </div>

        <div className="rounded-xl border border-border bg-surface p-7 shadow-card sm:p-9">
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-[-0.025em] text-ink">
              Create your patient account
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Book verified appointments, track status, and manage your care.
            </p>
          </div>

          <ServerWakeBanner />

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-ink">
                Full Name
              </label>
              <div className="relative mt-1.5">
                <User
                  strokeWidth={1.75}
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                />
                <input
                  id="reg-name"
                  type="text"
                  placeholder="Aarav Rahman"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                />
              </div>
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-ink">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail
                  strokeWidth={1.75}
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                />
                <input
                  id="reg-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label htmlFor="reg-age" className="block text-xs font-semibold text-ink">
                  Age
                </label>
                <input
                  id="reg-age"
                  type="number"
                  min={0}
                  max={130}
                  placeholder="28"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                />
              </div>

              <div className="sm:col-span-1">
                <label htmlFor="reg-gender" className="block text-xs font-semibold text-ink">
                  Gender
                </label>
                <select
                  id="reg-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as PatientGender)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="sm:col-span-1">
                <label htmlFor="reg-phone" className="block text-xs font-semibold text-ink">
                  Phone
                </label>
                <div className="relative mt-1.5">
                  <Phone
                    strokeWidth={1.75}
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="reg-phone"
                    type="tel"
                    placeholder="+880..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-10 w-full rounded-lg border border-border bg-surface pl-8 pr-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-ink">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  strokeWidth={1.75}
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-10 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.password}</p>
              )}
            </div>

            <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">
              <span>Create Account</span>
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
            href={authService.getGoogleLoginUrl()}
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
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-semibold text-brand hover:text-brand-hover hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
