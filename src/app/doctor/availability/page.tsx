'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/lib/auth-store';
import { extractApiError } from '@/lib/utils';
import { doctorPortalService } from '@/services/doctorPortal.service';
import type { DoctorAvailability } from '@/types/api';

const DAY_LABELS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const DEFAULT_SCHEDULE: DoctorAvailability[] = DAY_LABELS.map((_, idx) => ({
  dayOfWeek: idx,
  startTime: '09:00',
  endTime: '17:00',
  slotDurationMinutes: 30,
  isActive: idx >= 1 && idx <= 6,
}));

export default function DoctorAvailabilityPage() {
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);

  const [isAvailable, setIsAvailable] = useState(true);
  const [consultationFee, setConsultationFee] = useState('1200');
  const [schedule, setSchedule] = useState<DoctorAvailability[]>(DEFAULT_SCHEDULE);

  const { data: overview, isLoading } = useQuery({
    queryKey: ['doctor-portal-overview'],
    queryFn: () => doctorPortalService.getOverview(),
    enabled: Boolean(token),
  });

  useEffect(() => {
    if (!overview?.doctor) return;
    setIsAvailable(overview.doctor.isAvailable !== false);
    setConsultationFee(String(overview.doctor.consultationFee ?? 1200));
    if (overview.doctor.availability && overview.doctor.availability.length > 0) {
      const merged = DAY_LABELS.map((_, dayIdx) => {
        const existing = overview.doctor.availability?.find(
          (a) => a.dayOfWeek === dayIdx
        );
        return (
          existing || {
            dayOfWeek: dayIdx,
            startTime: '09:00',
            endTime: '17:00',
            slotDurationMinutes: 30,
            isActive: false,
          }
        );
      });
      setSchedule(merged);
    }
  }, [overview]);

  const mutation = useMutation({
    mutationFn: () =>
      doctorPortalService.updateProfile({
        isAvailable,
        consultationFee: Number(consultationFee),
        availability: schedule,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['doctor-portal-overview'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-slots'] });
      toast.success('Availability & consultation fee saved');
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Unable to save availability schedule.'));
    },
  });

  function updateDay(
    dayOfWeek: number,
    patch: Partial<DoctorAvailability>
  ) {
    setSchedule((prev) =>
      prev.map((item) =>
        item.dayOfWeek === dayOfWeek ? { ...item, ...patch } : item
      )
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const feeNum = Number(consultationFee);
    if (Number.isNaN(feeNum) || feeNum < 0) {
      toast.error('Please enter a valid consultation fee.');
      return;
    }
    mutation.mutate();
  }

  return (
    <AppShell
      title="Availability & Time Slots"
      subtitle="Control weekly clinic hours, slot durations, and live booking acceptance"
    >
      {isLoading || !token ? (
        <Skeleton className="h-96 max-w-4xl rounded-xl" />
      ) : (
        <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
          <Card>
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-ink">
                Booking Status &amp; Fee
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Toggle whether patients can reserve new slots and configure fee
              </p>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/60 p-4">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Accepting New Bookings
                  </p>
                  <p className="text-xs text-ink-muted">
                    Disable temporarily when on leave
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  aria-label="Accepting new bookings"
                  className="h-5 w-5 rounded border-border text-brand focus:ring-brand cursor-pointer"
                />
              </div>

              <div>
                <label
                  htmlFor="doc-fee-input"
                  className="block text-xs font-semibold text-ink"
                >
                  Consultation Fee (BDT)
                </label>
                <input
                  id="doc-fee-input"
                  type="number"
                  min={0}
                  max={100000}
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm tabular-nums text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-brand" />
                <h2 className="font-heading text-base font-semibold text-ink">
                  Weekly Slot Windows
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Patients can book open intervals generated dynamically from these windows
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {schedule.map((slot) => (
                <div
                  key={slot.dayOfWeek}
                  className="grid grid-cols-1 items-center gap-3 rounded-xl border border-border bg-surface-subtle/40 p-3.5 sm:grid-cols-12"
                >
                  <div className="flex items-center gap-2.5 sm:col-span-3">
                    <input
                      type="checkbox"
                      id={`day-${slot.dayOfWeek}`}
                      checked={slot.isActive}
                      onChange={(e) =>
                        updateDay(slot.dayOfWeek, { isActive: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-border text-brand cursor-pointer"
                    />
                    <label
                      htmlFor={`day-${slot.dayOfWeek}`}
                      className="text-sm font-semibold text-ink cursor-pointer"
                    >
                      {DAY_LABELS[slot.dayOfWeek]}
                    </label>
                  </div>

                  <div className="flex items-center gap-2 sm:col-span-6">
                    <input
                      type="time"
                      disabled={!slot.isActive}
                      value={slot.startTime}
                      onChange={(e) =>
                        updateDay(slot.dayOfWeek, { startTime: e.target.value })
                      }
                      aria-label={`${DAY_LABELS[slot.dayOfWeek]} start time`}
                      className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs tabular-nums text-ink disabled:opacity-50"
                    />
                    <span className="text-xs text-ink-muted">to</span>
                    <input
                      type="time"
                      disabled={!slot.isActive}
                      value={slot.endTime}
                      onChange={(e) =>
                        updateDay(slot.dayOfWeek, { endTime: e.target.value })
                      }
                      aria-label={`${DAY_LABELS[slot.dayOfWeek]} end time`}
                      className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs tabular-nums text-ink disabled:opacity-50"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <select
                      disabled={!slot.isActive}
                      value={slot.slotDurationMinutes}
                      onChange={(e) =>
                        updateDay(slot.dayOfWeek, {
                          slotDurationMinutes: Number(e.target.value),
                        })
                      }
                      aria-label={`${DAY_LABELS[slot.dayOfWeek]} slot duration`}
                      className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-ink disabled:opacity-50"
                    >
                      <option value={15}>15 min slots</option>
                      <option value={20}>20 min slots</option>
                      <option value={30}>30 min slots</option>
                      <option value={45}>45 min slots</option>
                      <option value={60}>60 min slots</option>
                    </select>
                  </div>
                </div>
              ))}

              <div className="flex justify-end border-t border-hairline pt-4">
                <Button type="submit" isLoading={mutation.isPending}>
                  <Save className="h-4 w-4" />
                  <span>Save Weekly Schedule</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}
    </AppShell>
  );
}
