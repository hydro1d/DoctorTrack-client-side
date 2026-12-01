'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  Download,
  FilterX,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  Trash2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { InlineStatusPicker } from '@/components/patients/inline-status-picker';
import { PatientFormSheet } from '@/components/patients/patient-form-sheet';
import {
  ActiveFilterChips,
  type FilterChip,
} from '@/components/ui/active-filter-chips';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { TableSkeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/lib/auth-store';
import { exportToCsv, getDatedCsvFilename } from '@/lib/csv';
import { extractApiError, formatDate } from '@/lib/utils';
import { doctorService } from '@/services/doctor.service';
import { patientService } from '@/services/patient.service';
import type { Patient, PatientStatus, PopulatedDoctorRef } from '@/types/api';

function getDoctorRef(
  doctorId: string | PopulatedDoctorRef
): PopulatedDoctorRef | null {
  if (typeof doctorId === 'object' && doctorId !== null) {
    return doctorId;
  }
  return null;
}

function PatientsPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);

  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const limit = Math.max(1, Number(searchParams.get('limit')) || 10);
  const urlSearch = searchParams.get('search') ?? '';
  const condition = searchParams.get('condition') ?? '';
  const status = (searchParams.get('status') ?? '') as PatientStatus | '';
  const doctorId = searchParams.get('doctorId') ?? '';
  const startDate = searchParams.get('startDate') ?? '';
  const endDate = searchParams.get('endDate') ?? '';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebounce(searchInput, 300);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [deletingPatient, setDeletingPatient] = useState<Patient | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const updateUrlParams = useCallback(
    (updates: Record<string, string | number | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === '') {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      updateUrlParams({ search: debouncedSearch, page: 1 });
    }
  }, [debouncedSearch, urlSearch, updateUrlParams]);

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch,
      condition,
      status,
      doctorId,
      startDate,
      endDate,
    }),
    [page, limit, debouncedSearch, condition, status, doctorId, startDate, endDate]
  );

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['patients', queryParams],
    queryFn: () => patientService.list(queryParams),
    placeholderData: keepPreviousData,
    enabled: Boolean(token),
  });

  const meta = data?.meta ?? { page: 1, limit: 10, total: 0, totalPages: 1 };

  useEffect(() => {
    if (!token || meta.page >= meta.totalPages) return;
    const nextParams = { ...queryParams, page: meta.page + 1 };
    void queryClient.prefetchQuery({
      queryKey: ['patients', nextParams],
      queryFn: () => patientService.list(nextParams),
      staleTime: 30 * 1000,
    });
  }, [token, meta.page, meta.totalPages, queryParams, queryClient]);

  const prefetchDoctor = useCallback(
    (id: string) => {
      void queryClient.prefetchQuery({
        queryKey: ['doctor', id],
        queryFn: () => doctorService.getById(id),
        staleTime: 30 * 1000,
      });
    },
    [queryClient]
  );

  const deleteMutation = useMutation({
    mutationFn: (id: string) => patientService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      void queryClient.invalidateQueries({ queryKey: ['doctors'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-analytics'] });
      toast.success('Patient record deleted');
      setDeletingPatient(null);
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to delete patient.'));
    },
  });

  const patients = data?.data?.patients ?? [];
  const filterOptions = data?.data?.filters ?? {
    conditions: [],
    doctors: [],
  };

  const hasActiveFilters = Boolean(
    urlSearch || condition || status || doctorId || startDate || endDate
  );

  const handleResetFilters = useCallback(() => {
    setSearchInput('');
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  const filterChips: FilterChip[] = useMemo(() => {
    const chips: FilterChip[] = [];
    if (urlSearch) {
      chips.push({
        key: 'search',
        label: `Search: "${urlSearch}"`,
        onRemove: () => {
          setSearchInput('');
          updateUrlParams({ search: undefined, page: 1 });
        },
      });
    }
    if (condition) {
      chips.push({
        key: 'condition',
        label: `Condition: ${condition}`,
        onRemove: () => updateUrlParams({ condition: undefined, page: 1 }),
      });
    }
    if (status) {
      chips.push({
        key: 'status',
        label: `Status: ${status}`,
        onRemove: () => updateUrlParams({ status: undefined, page: 1 }),
      });
    }
    if (doctorId) {
      const matchedDoctor = filterOptions.doctors.find((d) => d._id === doctorId);
      chips.push({
        key: 'doctorId',
        label: `Doctor: ${matchedDoctor?.name ?? 'Selected'}`,
        onRemove: () => updateUrlParams({ doctorId: undefined, page: 1 }),
      });
    }
    if (startDate || endDate) {
      const label =
        startDate && endDate
          ? `Date: ${startDate} to ${endDate}`
          : startDate
            ? `From: ${startDate}`
            : `Until: ${endDate}`;
      chips.push({
        key: 'date',
        label,
        onRemove: () =>
          updateUrlParams({ startDate: undefined, endDate: undefined, page: 1 }),
      });
    }
    return chips;
  }, [
    urlSearch,
    condition,
    status,
    doctorId,
    startDate,
    endDate,
    filterOptions.doctors,
    updateUrlParams,
  ]);

  async function handleExportCsv() {
    setIsExporting(true);
    try {
      const res = await patientService.list({
        ...queryParams,
        page: 1,
        limit: 100,
      });
      const rows = (res.data?.patients ?? []).map((p) => {
        const docRef = getDoctorRef(p.doctorId);
        return [
          p.name,
          p.age,
          p.gender,
          p.phone,
          p.email ?? '',
          p.condition,
          p.status,
          docRef?.name ?? '',
          docRef?.specialization ?? '',
          formatDate(p.createdAt),
        ];
      });
      exportToCsv(
        getDatedCsvFilename('patients'),
        [
          'Patient Name',
          'Age',
          'Gender',
          'Phone',
          'Email',
          'Condition',
          'Status',
          'Assigned Doctor',
          'Specialization',
          'Admitted Date',
        ],
        rows
      );
      toast.success(`Exported ${rows.length} patient record(s) to CSV`);
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to export patients CSV.'));
    } finally {
      setIsExporting(false);
    }
  }

  function handleOpenCreate() {
    setEditingPatient(null);
    setSheetOpen(true);
  }

  function handleOpenEdit(patient: Patient) {
    setEditingPatient(patient);
    setSheetOpen(true);
  }

  return (
    <AppShell
      title="Patients Directory"
      subtitle="Search, filter, update status inline, and coordinate care across physicians"
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh patients list"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
            />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            isLoading={isExporting}
            disabled={meta.total === 0}
            aria-label="Export filtered patients to CSV"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Export CSV</span>
          </Button>
          <Button size="sm" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            <span>Add Patient</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Crisp Toolbar sitting cleanly on Cool Alabaster canvas */}
        <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-3">
            <Search
              strokeWidth={1.75}
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search patient, condition, phone..."
              aria-label="Search patients"
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={condition}
              onChange={(e) =>
                updateUrlParams({ condition: e.target.value, page: 1 })
              }
              aria-label="Filter by condition"
              className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <option value="">All Conditions</option>
              {filterOptions.conditions.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={status}
              onChange={(e) =>
                updateUrlParams({ status: e.target.value, page: 1 })
              }
              aria-label="Filter by care status"
              className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Follow-up">Follow-up</option>
              <option value="Recovered">Recovered</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={doctorId}
              onChange={(e) =>
                updateUrlParams({ doctorId: e.target.value, page: 1 })
              }
              aria-label="Filter by assigned doctor"
              className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <option value="">All Doctors</option>
              {filterOptions.doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:col-span-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) =>
                updateUrlParams({ startDate: e.target.value, page: 1 })
              }
              aria-label="Admitted from date"
              title="Admitted from date"
              className="h-9 w-full rounded-lg border border-border bg-surface px-2 text-xs text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) =>
                updateUrlParams({ endDate: e.target.value, page: 1 })
              }
              aria-label="Admitted to date"
              title="Admitted to date"
              className="h-9 w-full rounded-lg border border-border bg-surface px-2 text-xs text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div className="flex items-center justify-end lg:col-span-1">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              aria-label="Clear active filters"
              title="Clear active filters"
              className="w-full lg:w-auto"
            >
              <FilterX className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Reset</span>
            </Button>
          </div>
        </div>

        <ActiveFilterChips chips={filterChips} onClearAll={handleResetFilters} />

        {/* Data Table / Mobile Cards */}
        {isLoading || !token ? (
          <TableSkeleton rows={6} cols={6} />
        ) : patients.length === 0 ? (
          <EmptyState
            icon={Users}
            title={
              hasActiveFilters
                ? 'No patients match your filters'
                : 'No patients registered yet'
            }
            description={
              hasActiveFilters
                ? 'Reset filters or widen your date range to view more patient records.'
                : 'Register your first patient and assign them to an attending physician.'
            }
            actionLabel={hasActiveFilters ? 'Reset Filters' : 'Add First Patient'}
            onAction={hasActiveFilters ? handleResetFilters : handleOpenCreate}
          />
        ) : (
          <>
            {/* Desktop Elevated Table */}
            <div
              className={`hidden overflow-visible rounded-xl border border-border/90 bg-surface shadow-card md:block transition-opacity ${
                isFetching ? 'opacity-80' : 'opacity-100'
              }`}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-subtle text-xs font-semibold uppercase tracking-wider text-slate-600">
                      <th className="px-5 py-3.5">Patient</th>
                      <th className="px-4 py-3.5">Demographics</th>
                      <th className="px-4 py-3.5">Condition</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Assigned Doctor</th>
                      <th className="px-4 py-3.5">Admitted</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {patients.map((patient) => {
                      const docRef = getDoctorRef(patient.doctorId);
                      return (
                        <tr
                          key={patient._id}
                          className="hover:bg-subtle transition-colors"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar name={patient.name} size="sm" />
                              <div>
                                <p className="font-semibold text-ink">
                                  {patient.name}
                                </p>
                                <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                                  {patient.phone}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-xs text-ink-body tabular-nums">
                            {patient.age} yrs &middot; {patient.gender}
                          </td>
                          <td className="px-4 py-4">
                            <Badge variant="neutral">{patient.condition}</Badge>
                          </td>
                          <td className="px-4 py-4">
                            <InlineStatusPicker patient={patient} />
                          </td>
                          <td className="px-4 py-4">
                            {docRef ? (
                              <Link
                                href={`/doctors/${docRef._id}`}
                                onMouseEnter={() => prefetchDoctor(docRef._id)}
                                onFocus={() => prefetchDoctor(docRef._id)}
                                className="group inline-flex flex-col"
                              >
                                <span className="font-semibold text-ink group-hover:text-brand transition-colors">
                                  {docRef.name}
                                </span>
                                <span className="text-[11px] text-ink-muted">
                                  {docRef.specialization}
                                </span>
                              </Link>
                            ) : (
                              <span className="text-xs text-ink-muted">—</span>
                            )}
                          </td>
                          <td className="px-4 py-4 text-xs text-ink-muted tabular-nums whitespace-nowrap">
                            {formatDate(patient.createdAt)}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(patient)}
                                aria-label={`Edit ${patient.name}`}
                                title="Edit patient"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-slate-100 hover:text-ink transition-colors cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingPatient(patient)}
                                aria-label={`Delete ${patient.name}`}
                                title="Delete patient"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="space-y-3 md:hidden">
              {patients.map((patient) => {
                const docRef = getDoctorRef(patient.doctorId);
                return (
                  <div
                    key={patient._id}
                    className="rounded-xl border border-border/90 bg-surface p-4 shadow-card"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <Avatar name={patient.name} size="sm" />
                        <div>
                          <p className="font-semibold text-ink">{patient.name}</p>
                          <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                            {patient.age} yrs &middot; {patient.gender}
                          </p>
                        </div>
                      </div>
                      <InlineStatusPicker patient={patient} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Badge variant="neutral">{patient.condition}</Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-ink-muted tabular-nums">
                        <Phone className="h-3 w-3" strokeWidth={1.75} />
                        {patient.phone}
                      </span>
                    </div>

                    {docRef && (
                      <Link
                        href={`/doctors/${docRef._id}`}
                        onFocus={() => prefetchDoctor(docRef._id)}
                        className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-brand"
                      >
                        <Stethoscope className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {docRef.name} ({docRef.specialization})
                      </Link>
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3">
                      <span className="text-[11px] text-ink-muted tabular-nums">
                        Admitted {formatDate(patient.createdAt)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEdit(patient)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingPatient(patient)}
                          aria-label={`Delete ${patient.name}`}
                          className="text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination
              page={meta.page}
              limit={meta.limit}
              total={meta.total}
              totalPages={meta.totalPages}
              onPageChange={(nextPage) => updateUrlParams({ page: nextPage })}
              onLimitChange={(nextLimit) =>
                updateUrlParams({ limit: nextLimit, page: 1 })
              }
            />
          </>
        )}
      </div>

      <PatientFormSheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setEditingPatient(null);
        }}
        patient={editingPatient}
        doctors={filterOptions.doctors}
      />

      <ConfirmDialog
        open={Boolean(deletingPatient)}
        onClose={() => setDeletingPatient(null)}
        onConfirm={() =>
          deletingPatient && deleteMutation.mutate(deletingPatient._id)
        }
        isLoading={deleteMutation.isPending}
        title="Delete Patient Record"
        description={
          deletingPatient
            ? `Are you sure you want to permanently delete ${deletingPatient.name}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Patient"
      />
    </AppShell>
  );
}

export default function PatientsPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Patients Directory">
          <TableSkeleton rows={6} cols={6} />
        </AppShell>
      }
    >
      <PatientsPageContent />
    </Suspense>
  );
}
