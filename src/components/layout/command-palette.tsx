'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck2,
  CreditCard,
  LayoutDashboard,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DoctorFormSheet } from '@/components/doctors/doctor-form-sheet';
import { PatientFormSheet } from '@/components/patients/patient-form-sheet';
import { Avatar } from '@/components/ui/avatar';
import { PatientStatusBadge } from '@/components/ui/badge';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/lib/auth-store';
import { doctorService } from '@/services/doctor.service';
import { searchService } from '@/services/search.service';
import type { Patient } from '@/types/api';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type PaletteEntry =
  | {
      id: string;
      group: 'navigation' | 'actions';
      label: string;
      hint: string;
      icon:
        | 'dashboard'
        | 'doctors'
        | 'patients'
        | 'appointments'
        | 'payments'
        | 'users'
        | 'add-doctor'
        | 'add-patient';
      onSelect: () => void;
    }
  | {
      id: string;
      group: 'doctor';
      label: string;
      hint: string;
      doctorId: string;
      onSelect: () => void;
    }
  | {
      id: string;
      group: 'patient';
      label: string;
      hint: string;
      patient: Patient;
      onSelect: () => void;
    };

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const shouldReduceMotion = useReducedMotion();

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query.trim(), 200);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const [doctorSheetOpen, setDoctorSheetOpen] = useState(false);
  const [patientSheetOpen, setPatientSheetOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(timer);
  }, [open]);

  const { data: searchResults, isFetching } = useQuery({
    queryKey: ['global-search', debouncedQuery],
    queryFn: () => searchService.query(debouncedQuery),
    enabled: Boolean(open && token && debouncedQuery.length >= 1),
    staleTime: 15 * 1000,
  });

  const { data: doctorsForSheet } = useQuery({
    queryKey: ['doctors', { page: 1, limit: 100 }],
    queryFn: () => doctorService.list({ page: 1, limit: 100 }),
    enabled: Boolean(patientSheetOpen && token && user?.role === 'admin'),
  });

  const closePalette = useCallback(() => onOpenChange(false), [onOpenChange]);

  const entries: PaletteEntry[] = useMemo(() => {
    const list: PaletteEntry[] = [];
    const role = user?.role ?? 'admin';

    if (debouncedQuery.length >= 1 && searchResults) {
      for (const doc of searchResults.doctors) {
        list.push({
          id: `doc-${doc._id}`,
          group: 'doctor',
          label: doc.name,
          hint: `${doc.specialization} · ${doc.hospital}`,
          doctorId: doc._id,
          onSelect: () => {
            closePalette();
            if (role === 'patient') {
              router.push(`/patient/doctors/${doc._id}`);
            } else if (role === 'doctor') {
              router.push('/doctor/appointments');
            } else {
              router.push(`/doctors/${doc._id}`);
            }
          },
        });
      }

      if (role === 'admin') {
        for (const pat of searchResults.patients) {
          list.push({
            id: `pat-${pat._id}`,
            group: 'patient',
            label: pat.name,
            hint: `${pat.condition} · ${pat.age} yrs`,
            patient: pat,
            onSelect: () => {
              closePalette();
              setEditingPatient(pat);
              setPatientSheetOpen(true);
            },
          });
        }
      }
    }

    const qLower = query.trim().toLowerCase();

    const staticNav: PaletteEntry[] =
      role === 'patient'
        ? [
            {
              id: 'nav-patient-home',
              group: 'navigation',
              label: 'Go to Patient Dashboard',
              hint: 'Overview, upcoming visits & payment stats',
              icon: 'dashboard',
              onSelect: () => {
                closePalette();
                router.push('/patient');
              },
            },
            {
              id: 'nav-patient-doctors',
              group: 'navigation',
              label: 'Browse Doctors & Book Slot',
              hint: 'Search specialists and available appointment slots',
              icon: 'doctors',
              onSelect: () => {
                closePalette();
                router.push('/patient/doctors');
              },
            },
            {
              id: 'nav-patient-appts',
              group: 'navigation',
              label: 'My Appointments',
              hint: 'Track appointment approval, payment & cancellations',
              icon: 'appointments',
              onSelect: () => {
                closePalette();
                router.push('/patient/appointments');
              },
            },
            {
              id: 'nav-patient-payments',
              group: 'navigation',
              label: 'Payment History',
              hint: 'View SSLCommerz transactions and receipts',
              icon: 'payments',
              onSelect: () => {
                closePalette();
                router.push('/patient/payments');
              },
            },
          ]
        : role === 'doctor'
          ? [
              {
                id: 'nav-doctor-home',
                group: 'navigation',
                label: 'Go to Physician Dashboard',
                hint: 'Pending requests, schedule & consultation stats',
                icon: 'dashboard',
                onSelect: () => {
                  closePalette();
                  router.push('/doctor');
                },
              },
              {
                id: 'nav-doctor-appts',
                group: 'navigation',
                label: 'Appointment Requests & Schedule',
                hint: 'Approve, decline, or complete patient visits',
                icon: 'appointments',
                onSelect: () => {
                  closePalette();
                  router.push('/doctor/appointments');
                },
              },
              {
                id: 'nav-doctor-avail',
                group: 'navigation',
                label: 'Manage Availability Slots',
                hint: 'Configure weekly schedule & consultation fee',
                icon: 'doctors',
                onSelect: () => {
                  closePalette();
                  router.push('/doctor/availability');
                },
              },
            ]
          : [
              {
                id: 'nav-dashboard',
                group: 'navigation',
                label: 'Go to Dashboard',
                hint: 'Clinic KPIs, intake timeline & analytics',
                icon: 'dashboard',
                onSelect: () => {
                  closePalette();
                  router.push('/dashboard');
                },
              },
              {
                id: 'nav-doctors',
                group: 'navigation',
                label: 'Go to Doctors',
                hint: 'Physician directory & caseload capacity',
                icon: 'doctors',
                onSelect: () => {
                  closePalette();
                  router.push('/doctors');
                },
              },
              {
                id: 'nav-patients',
                group: 'navigation',
                label: 'Go to Patients',
                hint: 'Clinical patient roster & status filters',
                icon: 'patients',
                onSelect: () => {
                  closePalette();
                  router.push('/patients');
                },
              },
              {
                id: 'nav-admin-appts',
                group: 'navigation',
                label: 'Go to All Appointments',
                hint: 'Monitor bookings across all doctors and patients',
                icon: 'appointments',
                onSelect: () => {
                  closePalette();
                  router.push('/admin/appointments');
                },
              },
              {
                id: 'nav-admin-users',
                group: 'navigation',
                label: 'Go to Users & Roles',
                hint: 'Change roles, block or unblock accounts',
                icon: 'users',
                onSelect: () => {
                  closePalette();
                  router.push('/admin/users');
                },
              },
              {
                id: 'nav-admin-payments',
                group: 'navigation',
                label: 'Go to Payments Monitor',
                hint: 'Inspect SSLCommerz sandbox transactions',
                icon: 'payments',
                onSelect: () => {
                  closePalette();
                  router.push('/admin/payments');
                },
              },
            ];

    const staticActions: PaletteEntry[] =
      role === 'admin'
        ? [
            {
              id: 'act-add-doctor',
              group: 'actions',
              label: 'Add New Doctor',
              hint: 'Onboard a specialist into the clinic',
              icon: 'add-doctor',
              onSelect: () => {
                closePalette();
                setDoctorSheetOpen(true);
              },
            },
            {
              id: 'act-add-patient',
              group: 'actions',
              label: 'Add New Patient',
              hint: 'Register a clinical patient and assign a physician',
              icon: 'add-patient',
              onSelect: () => {
                closePalette();
                setEditingPatient(null);
                setPatientSheetOpen(true);
              },
            },
          ]
        : [];

    const matchesFilter = (item: PaletteEntry) =>
      !qLower ||
      item.label.toLowerCase().includes(qLower) ||
      item.hint.toLowerCase().includes(qLower);

    list.push(...staticActions.filter(matchesFilter), ...staticNav.filter(matchesFilter));
    return list;
  }, [debouncedQuery, searchResults, query, user?.role, closePalette, router]);

  useEffect(() => {
    setActiveIndex(0);
  }, [entries.length, debouncedQuery]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closePalette();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        entries.length ? (prev - 1 + entries.length) % entries.length : 0
      );
      return;
    }
    if (e.key === 'Enter' && entries[activeIndex]) {
      e.preventDefault();
      entries[activeIndex]!.onSelect();
    }
  }

  function renderIcon(entry: PaletteEntry) {
    if (entry.group === 'doctor' || entry.group === 'patient') {
      return <Avatar name={entry.label} size="sm" />;
    }
    switch (entry.icon) {
      case 'dashboard':
        return <LayoutDashboard className="h-4 w-4 text-brand" />;
      case 'doctors':
        return <Stethoscope className="h-4 w-4 text-brand" />;
      case 'patients':
        return <Users className="h-4 w-4 text-clinical" />;
      case 'appointments':
        return <CalendarCheck2 className="h-4 w-4 text-brand" />;
      case 'payments':
        return <CreditCard className="h-4 w-4 text-clinical" />;
      case 'users':
        return <ShieldCheck className="h-4 w-4 text-indigo" />;
      case 'add-doctor':
        return <Plus className="h-4 w-4 text-brand" />;
      case 'add-patient':
        return <UserPlus className="h-4 w-4 text-clinical" />;
    }
  }

  const doctorEntries = entries.filter((e) => e.group === 'doctor');
  const patientEntries = entries.filter((e) => e.group === 'patient');
  const actionEntries = entries.filter((e) => e.group === 'actions');
  const navEntries = entries.filter((e) => e.group === 'navigation');

  const sections: Array<{ title: string; items: PaletteEntry[] }> = [
    { title: 'Doctors', items: doctorEntries },
    { title: 'Patients (click to edit)', items: patientEntries },
    { title: 'Quick Actions', items: actionEntries },
    { title: 'Navigation', items: navEntries },
  ].filter((sec) => sec.items.length > 0);

  return (
    <>
      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
            role="dialog"
            aria-modal="true"
            aria-label="Global command palette"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.14 }}
              className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
              onClick={closePalette}
            />

            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -8 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -8 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.15 }}
              onKeyDown={handleKeyDown}
              className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-border bg-surface shadow-elevated"
            >
              <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
                <Search className="h-4 w-4 shrink-0 text-ink-muted" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search doctors, patients, or jump to an action..."
                  aria-label="Command palette search"
                  className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                />
                {isFetching && (
                  <Loader2 className="h-4 w-4 animate-spin text-brand shrink-0" />
                )}
                <button
                  type="button"
                  onClick={closePalette}
                  aria-label="Close command palette"
                  className="rounded-md p-1 text-ink-muted hover:bg-slate-100 hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-[58vh] overflow-y-auto p-2">
                {sections.length === 0 ? (
                  <div className="py-10 text-center text-sm text-ink-muted">
                    No matching results for &ldquo;{query}&rdquo;.
                  </div>
                ) : (
                  sections.map((section) => (
                    <div key={section.title} className="mb-2 last:mb-0">
                      <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        {section.title}
                      </p>
                      <div className="space-y-0.5">
                        {section.items.map((item) => {
                          const globalIdx = entries.findIndex((e) => e.id === item.id);
                          const isActive = globalIdx === activeIndex;

                          return (
                            <button
                              key={item.id}
                              type="button"
                              onMouseEnter={() => {
                                setActiveIndex(globalIdx);
                                if (item.group === 'doctor') {
                                  void queryClient.prefetchQuery({
                                    queryKey: ['doctor', item.doctorId],
                                    queryFn: () => doctorService.getById(item.doctorId),
                                    staleTime: 30 * 1000,
                                  });
                                }
                              }}
                              onClick={item.onSelect}
                              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-brand-soft text-ink'
                                  : 'text-ink-body hover:bg-subtle'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subtle">
                                  {renderIcon(item)}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-ink">
                                    {item.label}
                                  </p>
                                  <p className="truncate text-xs text-ink-muted">
                                    {item.hint}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {item.group === 'patient' && (
                                  <PatientStatusBadge status={item.patient.status} />
                                )}
                                <ArrowRight
                                  className={`h-3.5 w-3.5 transition-opacity ${
                                    isActive ? 'opacity-100 text-brand' : 'opacity-0'
                                  }`}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border bg-canvas/80 px-4 py-2 text-[11px] text-ink-muted">
                <div className="flex items-center gap-3">
                  <span>
                    <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                      ↑↓
                    </kbd>{' '}
                    navigate
                  </span>
                  <span>
                    <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                      ↵
                    </kbd>{' '}
                    select
                  </span>
                </div>
                <span>
                  <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                    Esc
                  </kbd>{' '}
                  close
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <DoctorFormSheet
        open={doctorSheetOpen}
        onClose={() => setDoctorSheetOpen(false)}
      />

      <PatientFormSheet
        open={patientSheetOpen}
        onClose={() => {
          setPatientSheetOpen(false);
          setEditingPatient(null);
        }}
        patient={editingPatient}
        doctors={doctorsForSheet?.data?.doctors ?? []}
      />
    </>
  );
}
