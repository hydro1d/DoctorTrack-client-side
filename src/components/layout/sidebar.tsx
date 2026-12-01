'use client';

import { LayoutDashboard, LogOut, Stethoscope, Users, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '@/lib/auth-store';
import { cn, getInitials } from '@/lib/utils';
import { authService } from '@/services/auth.service';
import { DoctorTrackLogo } from './logo';

const NAV_ITEMS = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Doctors',
    href: '/doctors',
    icon: Stethoscope,
  },
  {
    label: 'Patients',
    href: '/patients',
    icon: Users,
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);
  const [loggingOut, setLoggingOut] = useState(false);

  const displayName = user?.name || 'Clinic Admin';
  const displayEmail = user?.email || 'admin@doctortrack.com';

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await authService.logout();
      clearSession();
      toast.success('Signed out successfully');
      router.replace('/login');
    } catch {
      clearSession();
      router.replace('/login');
    } finally {
      setLoggingOut(false);
    }
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-surface">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link href="/dashboard" onClick={onCloseMobile}>
            <DoctorTrackLogo />
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle hover:text-ink lg:hidden cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-5" aria-label="Primary navigation">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Practice Portal
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150',
                  isActive
                    ? 'bg-brand-soft font-semibold text-brand-hover'
                    : 'font-medium text-[#475569] hover:bg-subtle hover:text-ink'
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-brand"
                  />
                )}
                <Icon
                  strokeWidth={isActive ? 2.1 : 1.75}
                  className={cn(
                    'h-[18px] w-[18px] shrink-0 transition-colors',
                    isActive
                      ? 'text-brand'
                      : 'text-ink-muted group-hover:text-ink'
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Clean Bottom Admin Profile Strip */}
      <div className="border-t border-border p-3.5">
        <div className="flex items-center justify-between gap-2.5 rounded-xl bg-subtle px-3 py-2.5 border border-border/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#0D9488] text-xs font-semibold text-white">
              {getInitials(displayName)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-ink-muted">
                {displayEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed 248px crisp white sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[248px] lg:border-r lg:border-border">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-[264px] border-r border-border shadow-elevated">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
