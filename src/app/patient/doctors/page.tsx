'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  CalendarPlus,
  RefreshCw,
  Search,
  Stethoscope,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/lib/auth-store';
import { doctorService } from '@/services/doctor.service';

export default function PatientDoctorsPage() {
  const token = useAuthStore((s) => s.token);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(9);
  const [searchInput, setSearchInput] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [hospital, setHospital] = useState('');
  const [availableOnly, setAvailableOnly] = useState('true');
  const [sortBy, setSortBy] = useState<
    'createdAt' | 'name' | 'consultationFee' | 'experienceYears'
  >('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const debouncedSearch = useDebounce(searchInput, 300);

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch || undefined,
      specialization: specialization || undefined,
      hospital: hospital || undefined,
      availableOnly: availableOnly || undefined,
      sortBy,
      sortOrder,
    }),
    [
      page,
      limit,
      debouncedSearch,
      specialization,
      hospital,
      availableOnly,
      sortBy,
      sortOrder,
    ]
  );

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['patient-doctors', queryParams],
    queryFn: () => doctorService.list(queryParams),
    enabled: Boolean(token),
    placeholderData: (prev) => prev,
  });

  const doctors = data?.data.doctors ?? [];
  const specializations = data?.data.filters.specializations ?? [];
  const hospitals = data?.data.filters.hospitals ?? [];
  const meta = data?.meta;

  function resetFilters() {
    setSearchInput('');
    setSpecialization('');
    setHospital('');
    setAvailableOnly('');
    setSortBy('name');
    setSortOrder('asc');
    setPage(1);
  }

  return (
    <AppShell
      title="Find a Specialist"
      subtitle="Search verified physicians, compare consultation fees, and book live time slots"
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search by doctor name, specialty, or hospital..."
              className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={specialization}
              onChange={(e) => {
                setSpecialization(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by specialization"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="">All Specialties</option>
              {specializations.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>

            <select
              value={hospital}
              onChange={(e) => {
                setHospital(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by hospital"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="">All Hospitals</option>
              {hospitals.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>

            <select
              value={availableOnly}
              onChange={(e) => {
                setAvailableOnly(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by availability"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="true">Accepting Bookings</option>
              <option value="">All Doctors</option>
            </select>

            <select
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split(':') as [
                  'createdAt' | 'name' | 'consultationFee' | 'experienceYears',
                  'asc' | 'desc',
                ];
                setSortBy(field);
                setSortOrder(order);
                setPage(1);
              }}
              aria-label="Sort doctors"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="name:asc">Name (A-Z)</option>
              <option value="consultationFee:asc">Fee: Low to High</option>
              <option value="consultationFee:desc">Fee: High to Low</option>
              <option value="experienceYears:desc">Most Experienced</option>
            </select>

            {(searchInput || specialization || hospital || availableOnly !== 'true') && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Reset
              </Button>
            )}
          </div>
        </div>

        {isLoading || !token ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-border bg-surface p-5 shadow-card"
              >
                <Skeleton className="h-12 w-12 rounded-full" />
                <Skeleton className="mt-4 h-4 w-40" />
                <Skeleton className="mt-2 h-3 w-28" />
                <Skeleton className="mt-6 h-9 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-rose-200 bg-status-roseBg p-6 text-center">
            <p className="text-sm font-semibold text-status-roseText">
              Unable to load specialists directory
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
              Try Again
            </Button>
          </div>
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={Stethoscope}
            title="No specialists match your search"
            description="Try clearing filters or selecting another medical specialization."
            actionLabel="Show All Doctors"
            onAction={resetFilters}
          />
        ) : (
          <div className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => (
                <div
                  key={doctor._id}
                  className="flex flex-col justify-between rounded-xl border border-border/90 bg-surface p-5 shadow-card transition-all duration-200 hover:border-[#BFDBFE] hover:shadow-card-hover"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={doctor.name} size="md" />
                        <div>
                          <h3 className="font-heading text-base font-semibold text-ink">
                            {doctor.name}
                          </h3>
                          <Badge variant="brand" className="mt-1">
                            {doctor.specialization}
                          </Badge>
                        </div>
                      </div>
                      <Badge variant={doctor.isAvailable !== false ? 'emerald' : 'neutral'}>
                        {doctor.isAvailable !== false ? 'Available' : 'Unavailable'}
                      </Badge>
                    </div>

                    <div className="mt-4 space-y-1.5 text-xs text-ink-body">
                      <p className="flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-ink-muted" />
                        <span>{doctor.hospital}</span>
                      </p>
                      <p className="text-ink-muted">
                        Experience:{' '}
                        <span className="font-semibold text-ink tabular-nums">
                          {doctor.experienceYears ?? 5} years
                        </span>
                      </p>
                    </div>

                    {doctor.bio && (
                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                        {doctor.bio}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-hairline pt-4">
                    <div>
                      <p className="text-[11px] font-medium text-ink-muted">
                        Consultation Fee
                      </p>
                      <p className="font-heading text-base font-bold tabular-nums text-ink">
                        {doctor.currency ?? 'BDT'}{' '}
                        {(doctor.consultationFee ?? 1200).toLocaleString()}
                      </p>
                    </div>

                    <Link href={`/patient/doctors/${doctor._id}`}>
                      <Button size="sm" disabled={doctor.isAvailable === false}>
                        <CalendarPlus className="h-3.5 w-3.5" />
                        <span>View Slots &amp; Book</span>
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {meta && (
              <Pagination
                page={meta.page}
                limit={meta.limit}
                total={meta.total}
                totalPages={meta.totalPages}
                onPageChange={setPage}
                onLimitChange={(nextLimit) => {
                  setLimit(nextLimit);
                  setPage(1);
                }}
              />
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
