'use client';

import { ChevronDown, ChevronRight, LogOut, Menu, Search, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '@/lib/auth-store';
import { getInitials } from '@/lib/utils';
import { authService } from '@/services/auth.service';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface TopbarProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  action?: React.ReactNode;
  onOpenMobileMenu: () => void;
  onOpenCommandPalette: () => void;
}

export function Topbar({
  title,
  subtitle,
  breadcrumbs,
  action,
  onOpenMobileMenu,
  onOpenCommandPalette,
}: TopbarProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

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

  const displayName = user?.name || 'DoctTrackAppoint User';
  const displayEmail = user?.email || '';
  const roleLabel =
    user?.role === 'doctor'
      ? 'Physician'
      : user?.role === 'patient'
        ? 'Patient'
        : 'Admin Access';

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/85 backdrop-blur-md">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-ink-body hover:bg-subtle lg:hidden cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>

          <div className="min-w-0">
            {breadcrumbs && breadcrumbs.length > 0 && (
              <nav
                className="mb-0.5 flex items-center gap-1 text-xs text-ink-muted"
                aria-label="Breadcrumb"
              >
                {breadcrumbs.map((crumb, idx) => (
                  <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1">
                    {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-400" />}
                    {crumb.href ? (
                      <Link
                        href={crumb.href}
                        className="hover:text-brand transition-colors"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="font-medium text-ink-body">{crumb.label}</span>
                    )}
                  </span>
                ))}
              </nav>
            )}
            <h1 className="truncate font-heading text-lg font-bold tracking-[-0.025em] text-ink sm:text-xl">
              {title}
            </h1>
            {subtitle && (
              <p className="hidden text-xs text-ink-muted sm:block">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open global command palette"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-subtle px-2.5 text-xs text-ink-muted hover:border-slate-300 hover:bg-white hover:text-ink transition-colors cursor-pointer sm:px-3"
          >
            <Search className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
            <span className="hidden md:inline">Search doctors, patients...</span>
            <kbd className="hidden rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted sm:inline">
              ⌘K
            </kbd>
          </button>

          {action}

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-left hover:border-slate-300 hover:bg-subtle transition-colors cursor-pointer"
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand-hover">
                {getInitials(displayName)}
              </div>
              <div className="hidden md:block">
                <p className="text-xs font-semibold leading-none text-ink">
                  {displayName}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-surface p-1.5 shadow-elevated"
              >
                <div className="border-b border-hairline px-3 py-2.5">
                  <p className="text-xs font-semibold text-ink">{displayName}</p>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {displayEmail}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-clinical-soft px-2.5 py-0.5 text-[11px] font-medium text-clinical ring-1 ring-inset ring-teal-600/20">
                    <ShieldCheck className="h-3 w-3" />
                    {roleLabel}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  role="menuitem"
                  className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" />
                  {loggingOut ? 'Signing out...' : 'Sign out'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
