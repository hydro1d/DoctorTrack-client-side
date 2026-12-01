'use client';

import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowRightLeft, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/auth-store';
import { doctorService } from '@/services/doctor.service';
import type { Doctor } from '@/types/api';

interface DeleteDoctorDialogProps {
  doctor: Doctor | null;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: (options: { cascade?: boolean; targetDoctorId?: string }) => void;
}

export function DeleteDoctorDialog({
  doctor,
  isLoading,
  onClose,
  onConfirm,
}: DeleteDoctorDialogProps) {
  const token = useAuthStore((s) => s.token);
  const [mode, setMode] = useState<'reassign' | 'cascade'>('reassign');
  const [targetDoctorId, setTargetDoctorId] = useState('');

  const { data: doctorsList } = useQuery({
    queryKey: ['doctors', { page: 1, limit: 100 }],
    queryFn: () => doctorService.list({ page: 1, limit: 100 }),
    enabled: Boolean(doctor && doctor.patientCount > 0 && token),
  });

  const availableTargets = useMemo(
    () =>
      (doctorsList?.data?.doctors ?? []).filter((d) => d._id !== doctor?._id),
    [doctorsList, doctor?._id]
  );

  useEffect(() => {
    if (!doctor) return;
    if (availableTargets.length > 0) {
      setMode('reassign');
      setTargetDoctorId((prev) =>
        availableTargets.some((d) => d._id === prev)
          ? prev
          : availableTargets[0]!._id
      );
    } else {
      setMode('cascade');
      setTargetDoctorId('');
    }
  }, [doctor, availableTargets]);

  useEffect(() => {
    if (!doctor) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [doctor, isLoading, onClose]);

  if (!doctor) return null;

  const hasPatients = doctor.patientCount > 0;

  function handleConfirm() {
    if (!hasPatients) {
      onConfirm({ cascade: true });
      return;
    }
    if (mode === 'reassign' && targetDoctorId) {
      onConfirm({ targetDoctorId });
      return;
    }
    onConfirm({ cascade: true });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-doctor-title"
    >
      <div
        className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
        onClick={() => !isLoading && onClose()}
      />
      <div className="relative z-10 w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-elevated">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-600/20">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3
                id="delete-doctor-title"
                className="font-heading text-base font-semibold text-ink"
              >
                Remove {doctor.name}
              </h3>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={onClose}
                        aria-label="Close confirmation dialog"
                        className="rounded-lg p-1 text-ink-muted hover:bg-slate-100 hover:text-ink cursor-pointer"
                      >
                <X className="h-4 w-4" />
              </button>
            </div>

            {hasPatients ? (
              <div className="mt-2 space-y-3">
                <p className="text-sm leading-relaxed text-ink-body">
                  <strong>{doctor.name}</strong> currently manages{' '}
                  <strong className="text-ink tabular-nums">
                    {doctor.patientCount}
                  </strong>{' '}
                  assigned patient{doctor.patientCount === 1 ? '' : 's'}. Choose how
                  to handle their active patient records:
                </p>

                {availableTargets.length > 0 && (
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors ${
                      mode === 'reassign'
                        ? 'border-brand bg-brand-soft/40'
                        : 'border-border hover:bg-row-hover'
                    }`}
                  >
                    <input
                      type="radio"
                      name="delete-doctor-mode"
                      checked={mode === 'reassign'}
                      onChange={() => setMode('reassign')}
                      className="mt-1 accent-brand"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                        <ArrowRightLeft className="h-3.5 w-3.5 text-brand" />
                        Reassign patients to another physician (Recommended)
                      </p>
                      <select
                        value={targetDoctorId}
                        onChange={(e) => {
                          setMode('reassign');
                          setTargetDoctorId(e.target.value);
                        }}
                        aria-label="Select replacement physician"
                        className="mt-2 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                      >
                        {availableTargets.map((target) => (
                          <option key={target._id} value={target._id}>
                            {target.name} — {target.specialization} ({target.patientCount} pts)
                          </option>
                        ))}
                      </select>
                    </div>
                  </label>
                )}

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors ${
                    mode === 'cascade'
                      ? 'border-status-roseText/40 bg-status-roseBg/60'
                      : 'border-border hover:bg-row-hover'
                  }`}
                >
                  <input
                    type="radio"
                    name="delete-doctor-mode"
                    checked={mode === 'cascade'}
                    onChange={() => setMode('cascade')}
                    className="mt-1 accent-rose-600"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-status-roseText">
                      <Trash2 className="h-3.5 w-3.5" />
                      Permanently delete doctor and {doctor.patientCount} assigned patient
                      {doctor.patientCount === 1 ? '' : 's'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      Cascade deletion removes all associated patient charts permanently.
                    </p>
                  </div>
                </label>
              </div>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-ink-body">
                Are you sure you want to remove <strong>{doctor.name}</strong> from
                the clinic directory? This physician currently has 0 assigned
                patients.
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            variant={hasPatients && mode === 'reassign' ? 'primary' : 'danger'}
            onClick={handleConfirm}
            isLoading={isLoading}
            disabled={hasPatients && mode === 'reassign' && !targetDoctorId}
          >
            {hasPatients && mode === 'reassign'
              ? `Reassign ${doctor.patientCount} & Remove`
              : hasPatients
                ? `Delete Doctor & ${doctor.patientCount} Patients`
                : 'Remove Doctor'}
          </Button>
        </div>
      </div>
    </div>
  );
}
