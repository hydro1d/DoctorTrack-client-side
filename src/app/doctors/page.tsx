'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  Building2,
  Download,
  Eye,
  FilterX,
  LayoutGrid,
  List,
  Mail,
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
import { DeleteDoctorDialog } from '@/components/doctors/delete-doctor-dialog';
import { DoctorFormSheet } from '@/components/doctors/doctor-form-sheet';
import { AppShell } from '@/components/layout/app-shell';
import {
  ActiveFilterChips,
  type FilterChip,
} from '@/components/ui/active-filter-chips';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { TableSkeleton } from '@/components/ui/skeleton';
import { WorkloadIndicator } from '@/components/ui/workload-indicator';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/lib/auth-store';
import { exportToCsv, getDatedCsvFilename } from '@/lib/csv';
import { extractApiError, formatDate } from '@/lib/utils';
import { doctorService } from '@/services/doctor.service';
import type { Doctor } from '@/types/api';

const VIEW_MODE_KEY = 'doctortrack_doctors_view_mode';

function DoctorsPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);

  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const limit = Math.max(1, Number(searchParams.get('limit')) || 10);
  const urlSearch = searchParams.get('search') ?? '';
  const specialization = searchParams.get('specialization') ?? '';
  const hospital = searchParams.get('hospital') ?? '';
  const startDate = searchParams.get('startDate') ?? '';
  const endDate = searchParams.get('endDate') ?? '';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebounce(searchInput, 300);

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [deletingDoctor, setDeletingDoctor] = useState<Doctor | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_KEY);
      if (saved === 'table' || saved === 'cards') {
        setViewMode(saved);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  function handleChangeViewMode(nextMode: 'table' | 'cards') {
    setViewMode(nextMode);
    try {
      localStorage.setItem(VIEW_MODE_KEY, nextMode);
    } catch {
      // Ignore storage access restrictions
    }
  }

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setEditingDoctor(null);
      setSheetOpen(true);
    }
  }, [searchParams]);

  const updateUrlParams = useCallback(
    (updates: Record<string, string | number | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      next.delete('action');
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
      specialization,
      hospital,
      startDate,
      endDate,
    }),
    [page, limit, debouncedSearch, specialization, hospital, startDate, endDate]
  );

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['doctors', queryParams],
    queryFn: () => doctorService.list(queryParams),
    placeholderData: keepPreviousData,
    enabled: Boolean(token),
  });

  const meta = data?.meta ?? { page: 1, limit: 10, total: 0, totalPages: 1 };

  useEffect(() => {
    if (!token || meta.page >= meta.totalPages) return;
    const nextParams = { ...queryParams, page: meta.page + 1 };
    void queryClient.prefetchQuery({
      queryKey: ['doctors', nextParams],
      queryFn: () => doctorService.list(nextParams),
      staleTime: 30 * 1000,
    });
  }, [token, meta.page, meta.totalPages, queryParams, queryClient]);

  const prefetchDoctorDetail = useCallback(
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
    mutationFn: ({
      id,
      options,
    }: {
      id: string;
      options: { cascade?: boolean; targetDoctorId?: string };
    }) => doctorService.remove(id, options),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['doctors'] });
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-analytics'] });

      if (res.reassignedPatientsCount > 0) {
        toast.success(
          `Doctor removed and ${res.reassignedPatientsCount} patient(s) reassigned`
        );
      } else if (res.deletedPatientsCount > 0) {
        toast.success(
          `Doctor and ${res.deletedPatientsCount} assigned patient record(s) removed`
        );
      } else {
        toast.success('Doctor removed from directory');
      }
      setDeletingDoctor(null);
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to delete doctor.'));
    },
  });

  const doctors = data?.data?.doctors ?? [];
  const filterOptions = data?.data?.filters ?? {
    specializations: [],
    hospitals: [],
  };

  const hasActiveFilters = Boolean(
    urlSearch || specialization || hospital || startDate || endDate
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
    if (specialization) {
      chips.push({
        key: 'specialization',
        label: `Specialty: ${specialization}`,
        onRemove: () => updateUrlParams({ specialization: undefined, page: 1 }),
      });
    }
    if (hospital) {
      chips.push({
        key: 'hospital',
        label: `Hospital: ${hospital}`,
        onRemove: () => updateUrlParams({ hospital: undefined, page: 1 }),
      });
    }
    if (startDate || endDate) {
      const label =
        startDate && endDate
          ? `Joined: ${startDate} to ${endDate}`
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
  }, [urlSearch, specialization, hospital, startDate, endDate, updateUrlParams]);

  async function handleExportCsv() {
    setIsExporting(true);
    try {
      const res = await doctorService.list({
        ...queryParams,
        page: 1,
        limit: 100,
      });
      const rows = (res.data?.doctors ?? []).map((doc) => [
        doc.name,
        doc.specialization,
        doc.hospital,
        doc.email,
        doc.phone,
        doc.patientCount,
        formatDate(doc.createdAt),
      ]);
      exportToCsv(
        getDatedCsvFilename('doctors'),
        [
          'Physician Name',
          'Specialization',
          'Hospital',
          'Email',
          'Phone',
          'Patient Count',
          'Joined Date',
        ],
        rows
      );
      toast.success(`Exported ${rows.length} doctor record(s) to CSV`);
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to export doctors CSV.'));
    } finally {
      setIsExporting(false);
    }
  }

  function handleOpenCreate() {
    setEditingDoctor(null);
    setSheetOpen(true);
  }

  function handleOpenEdit(doctor: Doctor) {
    setEditingDoctor(doctor);
    setSheetOpen(true);
  }

  return (
    <AppShell
      title="Doctors Directory"
      subtitle="Manage clinical staff, specializations, and patient caseload capacity"
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh doctors list"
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
            aria-label="Export filtered doctors to CSV"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Export CSV</span>
          </Button>
          <Button size="sm" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            <span>Add Doctor</span>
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
              placeholder="Search name, email, hospital..."
              aria-label="Search doctors"
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={specialization}
              onChange={(e) =>
                updateUrlParams({ specialization: e.target.value, page: 1 })
              }
              aria-label="Filter by specialization"
              className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <option value="">All Specialties</option>
              {filterOptions.specializations.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={hospital}
              onChange={(e) =>
                updateUrlParams({ hospital: e.target.value, page: 1 })
              }
              aria-label="Filter by hospital"
              className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <option value="">All Hospitals</option>
              {filterOptions.hospitals.map((hosp) => (
                <option key={hosp} value={hosp}>
                  {hosp}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:col-span-3">
            <input
              type="date"
              value={startDate}
              onChange={(e) =>
                updateUrlParams({ startDate: e.target.value, page: 1 })
              }
              aria-label="Created after date"
              title="Created from date"
              className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) =>
                updateUrlParams({ endDate: e.target.value, page: 1 })
              }
              aria-label="Created before date"
              title="Created to date"
              className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div className="flex items-center justify-end gap-2 lg:col-span-2">
            <div
              className="hidden md:inline-flex rounded-lg border border-border bg-surface p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              role="group"
              aria-label="Toggle layout view"
            >
              <button
                type="button"
                onClick={() => handleChangeViewMode('table')}
                aria-label="Table view"
                aria-pressed={viewMode === 'table'}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-brand-soft text-brand-hover'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <List className="h-4 w-4" strokeWidth={1.85} />
              </button>
              <button
                type="button"
                onClick={() => handleChangeViewMode('cards')}
                aria-label="Card grid view"
                aria-pressed={viewMode === 'cards'}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-brand-soft text-brand-hover'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <LayoutGrid className="h-4 w-4" strokeWidth={1.85} />
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              aria-label="Clear active filters"
              title="Clear active filters"
            >
              <FilterX className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Reset</span>
            </Button>
          </div>
        </div>

        <ActiveFilterChips chips={filterChips} onClearAll={handleResetFilters} />

        {/* Data Area */}
        {isLoading || !token ? (
          <TableSkeleton rows={6} cols={6} />
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={Stethoscope}
            title={
              hasActiveFilters
                ? 'No matching doctors found'
                : 'No doctors registered yet'
            }
            description={
              hasActiveFilters
                ? 'Try clearing or adjusting your search query, specialty, or date filters.'
                : 'Add your first physician to begin assigning patients and monitoring caseloads.'
            }
            actionLabel={hasActiveFilters ? 'Reset Filters' : 'Add First Doctor'}
            onAction={hasActiveFilters ? handleResetFilters : handleOpenCreate}
          />
        ) : (
          <>
            {/* Desktop Elevated Table */}
            {viewMode === 'table' && (
              <div
                className={`hidden overflow-hidden rounded-xl border border-border/90 bg-surface shadow-card md:block transition-opacity ${
                  isFetching ? 'opacity-80' : 'opacity-100'
                }`}
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-subtle text-xs font-semibold uppercase tracking-wider text-slate-600">
                        <th className="px-5 py-3.5">Physician</th>
                        <th className="px-4 py-3.5">Specialization</th>
                        <th className="px-4 py-3.5">Hospital / Clinic</th>
                        <th className="px-4 py-3.5">Contact</th>
                        <th className="px-4 py-3.5">Caseload</th>
                        <th className="px-4 py-3.5">Joined</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {doctors.map((doctor) => (
                        <tr
                          key={doctor._id}
                          onMouseEnter={() => prefetchDoctorDetail(doctor._id)}
                          className="hover:bg-subtle transition-colors"
                        >
                          <td className="px-5 py-4">
                            <Link
                              href={`/doctors/${doctor._id}`}
                              onFocus={() => prefetchDoctorDetail(doctor._id)}
                              className="group flex items-center gap-3"
                            >
                              <Avatar name={doctor.name} size="md" />
                              <div className="min-w-0">
                                <p className="font-semibold text-ink group-hover:text-brand transition-colors">
                                  {doctor.name}
                                </p>
                                <p className="truncate text-xs text-ink-muted">
                                  {doctor.email}
                                </p>
                              </div>
                            </Link>
                          </td>
                          <td className="px-4 py-4">
                            <Badge variant="brand">{doctor.specialization}</Badge>
                          </td>
                          <td className="px-4 py-4 text-ink-body">
                            {doctor.hospital}
                          </td>
                          <td className="px-4 py-4 text-xs text-ink-muted tabular-nums">
                            {doctor.phone}
                          </td>
                          <td className="px-4 py-4">
                            <Link
                              href={`/doctors/${doctor._id}`}
                              onFocus={() => prefetchDoctorDetail(doctor._id)}
                            >
                              <WorkloadIndicator patientCount={doctor.patientCount} />
                            </Link>
                          </td>
                          <td className="px-4 py-4 text-xs text-ink-muted tabular-nums whitespace-nowrap">
                            {formatDate(doctor.createdAt)}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-1">
                              <Link
                                href={`/doctors/${doctor._id}`}
                                onFocus={() => prefetchDoctorDetail(doctor._id)}
                                aria-label={`View ${doctor.name} profile and patients`}
                                title="View profile & patients"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-brand-soft hover:text-brand transition-colors"
                              >
                                <Eye className="h-4 w-4" strokeWidth={1.75} />
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(doctor)}
                                aria-label={`Edit ${doctor.name}`}
                                title="Edit doctor"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-slate-100 hover:text-ink transition-colors cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingDoctor(doctor)}
                                aria-label={`Delete ${doctor.name}`}
                                title="Delete doctor"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Elevated Doctor Grid Cards */}
            <div
              className={`grid gap-4 ${
                viewMode === 'cards'
                  ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                  : 'grid-cols-1 md:hidden'
              } ${isFetching ? 'opacity-80' : 'opacity-100'}`}
            >
              {doctors.map((doctor) => (
                <div
                  key={doctor._id}
                  onMouseEnter={() => prefetchDoctorDetail(doctor._id)}
                  className="flex flex-col justify-between rounded-xl border border-border/90 bg-surface p-5 shadow-card transition-all duration-200 hover:border-[#BFDBFE] hover:shadow-card-hover"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <Link
                        href={`/doctors/${doctor._id}`}
                        onFocus={() => prefetchDoctorDetail(doctor._id)}
                        className="group flex items-center gap-3 min-w-0"
                      >
                        <Avatar name={doctor.name} size="md" />
                        <div className="min-w-0">
                          <p className="truncate font-heading text-sm font-bold text-ink group-hover:text-brand transition-colors">
                            {doctor.name}
                          </p>
                          <Badge variant="brand" className="mt-1">
                            {doctor.specialization}
                          </Badge>
                        </div>
                      </Link>
                      <WorkloadIndicator
                        patientCount={doctor.patientCount}
                        compact
                        className="items-end shrink-0"
                      />
                    </div>

                    <div className="mt-4 space-y-1.5 text-xs text-ink-muted">
                      <p className="flex items-center gap-2 text-ink-body">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />
                        <span className="truncate">{doctor.hospital}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        <span className="truncate">{doctor.email}</span>
                      </p>
                      <p className="flex items-center gap-2 tabular-nums">
                        <Phone className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        <span>{doctor.phone}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-body tabular-nums">
                      <Users className="h-3.5 w-3.5 text-clinical" strokeWidth={2} />
                      {doctor.patientCount} patients
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/doctors/${doctor._id}`}
                        onFocus={() => prefetchDoctorDetail(doctor._id)}
                      >
                        <Button variant="secondary" size="sm">
                          View Patients
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEdit(doctor)}
                        aria-label={`Edit ${doctor.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingDoctor(doctor)}
                        aria-label={`Delete ${doctor.name}`}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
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

      <DoctorFormSheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setEditingDoctor(null);
        }}
        doctor={editingDoctor}
      />

      <DeleteDoctorDialog
        doctor={deletingDoctor}
        isLoading={deleteMutation.isPending}
        onClose={() => setDeletingDoctor(null)}
        onConfirm={(options) =>
          deletingDoctor &&
          deleteMutation.mutate({ id: deletingDoctor._id, options })
        }
      />
    </AppShell>
  );
}

export default function DoctorsPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Doctors Directory">
          <TableSkeleton rows={6} cols={6} />
        </AppShell>
      }
    >
      <DoctorsPageContent />
    </Suspense>
  );
}
