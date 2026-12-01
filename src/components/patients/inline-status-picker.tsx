'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { cn, extractApiError } from '@/lib/utils';
import { patientService } from '@/services/patient.service';
import type {
  ApiResponse,
  DoctorDetailResponse,
  Patient,
  PatientListResponse,
  PatientStatus,
} from '@/types/api';

const STATUS_OPTIONS: Array<{
  value: PatientStatus;
  pillClass: string;
  dotClass: string;
}> = [
  {
    value: 'Active',
    pillClass: 'bg-blue-50 text-blue-700 ring-blue-600/20 hover:bg-blue-100/70',
    dotClass: 'bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.55)]',
  },
  {
    value: 'Follow-up',
    pillClass: 'bg-amber-50 text-amber-700 ring-amber-600/20 hover:bg-amber-100/70',
    dotClass: 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.55)]',
  },
  {
    value: 'Recovered',
    pillClass: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 hover:bg-emerald-100/70',
    dotClass: 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.55)]',
  },
];

interface InlineStatusPickerProps {
  patient: Patient;
  doctorDetailId?: string;
}

export function InlineStatusPicker({
  patient,
  doctorDetailId,
}: InlineStatusPickerProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const mutation = useMutation({
    mutationFn: (nextStatus: PatientStatus) =>
      patientService.update(patient._id, { status: nextStatus }),
    onMutate: async (nextStatus) => {
      setOpen(false);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['patients'] }),
        doctorDetailId
          ? queryClient.cancelQueries({ queryKey: ['doctor', doctorDetailId] })
          : Promise.resolve(),
      ]);

      const prevPatientsSnapshots = queryClient.getQueriesData<
        ApiResponse<PatientListResponse>
      >({ queryKey: ['patients'] });

      const prevDoctorDetail = doctorDetailId
        ? queryClient.getQueryData<DoctorDetailResponse>(['doctor', doctorDetailId])
        : undefined;

      queryClient.setQueriesData<ApiResponse<PatientListResponse>>(
        { queryKey: ['patients'] },
        (old) => {
          if (!old?.data?.patients) return old;
          return {
            ...old,
            data: {
              ...old.data,
              patients: old.data.patients.map((item) =>
                item._id === patient._id ? { ...item, status: nextStatus } : item
              ),
            },
          };
        }
      );

      if (doctorDetailId && prevDoctorDetail) {
        const updatedPatients = prevDoctorDetail.patients.map((item) =>
          item._id === patient._id ? { ...item, status: nextStatus } : item
        );
        queryClient.setQueryData<DoctorDetailResponse>(
          ['doctor', doctorDetailId],
          {
            ...prevDoctorDetail,
            patients: updatedPatients,
            stats: {
              totalPatients: updatedPatients.length,
              activeCount: updatedPatients.filter((p) => p.status === 'Active').length,
              followUpCount: updatedPatients.filter((p) => p.status === 'Follow-up').length,
              recoveredCount: updatedPatients.filter((p) => p.status === 'Recovered').length,
            },
          }
        );
      }

      return { prevPatientsSnapshots, prevDoctorDetail };
    },
    onError: (err, _nextStatus, context) => {
      if (context?.prevPatientsSnapshots) {
        for (const [key, snapshot] of context.prevPatientsSnapshots) {
          queryClient.setQueryData(key, snapshot);
        }
      }
      if (doctorDetailId && context?.prevDoctorDetail) {
        queryClient.setQueryData(
          ['doctor', doctorDetailId],
          context.prevDoctorDetail
        );
      }
      toast.error(extractApiError(err, 'Could not update patient status. Reverted.'));
    },
    onSuccess: (_updated, nextStatus) => {
      toast.success(`${patient.name} marked as ${nextStatus}`);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-analytics'] });
      if (doctorDetailId) {
        void queryClient.invalidateQueries({ queryKey: ['doctor', doctorDetailId] });
      }
    },
  });

  const currentMeta =
    STATUS_OPTIONS.find((s) => s.value === patient.status) ?? STATUS_OPTIONS[0]!;

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Change care status for ${patient.name}, currently ${patient.status}`}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5 ring-1 ring-inset transition-colors cursor-pointer',
          currentMeta.pillClass
        )}
      >
        <span className={cn('h-1.5 w-1.5 rounded-full', currentMeta.dotClass)} />
        <span>{patient.status}</span>
        <ChevronDown className="h-3 w-3 opacity-70" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select patient status"
          className="absolute left-0 z-30 mt-1.5 w-40 rounded-xl border border-border bg-surface p-1 shadow-elevated"
        >
          {STATUS_OPTIONS.map((option) => {
            const isSelected = option.value === patient.status;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  if (option.value === patient.status) {
                    setOpen(false);
                    return;
                  }
                  mutation.mutate(option.value);
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  isSelected
                    ? 'bg-brand-soft text-brand-hover'
                    : 'text-ink-body hover:bg-subtle hover:text-ink'
                )}
              >
                <span className="flex items-center gap-2">
                  <span className={cn('h-2 w-2 rounded-full', option.dotClass)} />
                  {option.value}
                </span>
                {isSelected && <Check className="h-3.5 w-3.5 text-brand" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
