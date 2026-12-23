'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Mail,
  Phone,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/lib/auth-store';
import { extractApiError } from '@/lib/utils';
import { appointmentService } from '@/services/appointment.service';
import { doctorService } from '@/services/doctor.service';
import { paymentService } from '@/services/payment.service';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function PatientDoctorDetailBookingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);
  const doctorId = params.id;

  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);

  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ['patient-doctor-detail', doctorId],
    queryFn: () => doctorService.getById(doctorId),
    enabled: Boolean(token && doctorId),
  });

  const {
    data: slotsData,
    isLoading: slotsLoading,
    refetch: refetchSlots,
  } = useQuery({
    queryKey: ['doctor-slots', doctorId, selectedDate],
    queryFn: () => doctorService.getAvailableSlots(doctorId, selectedDate),
    enabled: Boolean(token && doctorId && selectedDate),
  });

  const bookingMutation = useMutation({
    mutationFn: () =>
      appointmentService.create({
        doctorId,
        appointmentDate: selectedDate,
        timeSlot: selectedSlot,
        reason: reason.trim(),
        notes: notes.trim() || undefined,
      }),
    onSuccess: async (appointment) => {
      void queryClient.invalidateQueries({ queryKey: ['doctor-slots', doctorId] });
      void queryClient.invalidateQueries({
        queryKey: ['patient-dashboard-appointments'],
      });
      void queryClient.invalidateQueries({ queryKey: ['patient-appointments'] });

      if (appointment.consultationFee > 0) {
        setIsInitiatingPayment(true);
        try {
          const checkout = await paymentService.initiate(appointment._id);
          toast.success('Redirecting to SSLCommerz payment gateway...');
          window.location.href = checkout.gatewayPageUrl;
          return;
        } catch (err) {
          toast.warning(
            extractApiError(
              err,
              'Appointment saved as Payment Pending. Complete payment from My Appointments once SSLCommerz is configured.'
            )
          );
          router.push('/patient/appointments');
          return;
        } finally {
          setIsInitiatingPayment(false);
        }
      }

      toast.success('Appointment request submitted!');
      router.push('/patient/appointments');
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Unable to book this slot.'));
      void refetchSlots();
    },
  });

  const doctor = detail?.doctor;
  const slots = slotsData?.slots ?? [];
  const fee = slotsData?.consultationFee ?? doctor?.consultationFee ?? 1200;
  const currency = slotsData?.currency ?? doctor?.currency ?? 'BDT';

  function handleBookingSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSlot) {
      toast.error('Please pick an available time slot.');
      return;
    }
    if (reason.trim().length < 3) {
      toast.error('Please enter your consultation reason (at least 3 characters).');
      return;
    }
    bookingMutation.mutate();
  }

  return (
    <AppShell
      title={doctor?.name ?? 'Doctor Profile & Booking'}
      subtitle="Inspect physician availability and reserve a confirmed consultation slot"
      action={
        <Link href="/patient/doctors">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Specialists</span>
          </Button>
        </Link>
      }
    >
      {detailLoading || !token ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-96 rounded-xl lg:col-span-2" />
        </div>
      ) : !doctor ? (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm font-semibold text-ink">Doctor profile not found.</p>
            <Link href="/patient/doctors" className="mt-4 inline-block">
              <Button size="sm">Return to Directory</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="h-fit">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <Avatar name={doctor.name} size="lg" />
                <div>
                  <h2 className="font-heading text-lg font-bold text-ink">
                    {doctor.name}
                  </h2>
                  <Badge variant="brand" className="mt-1">
                    {doctor.specialization}
                  </Badge>
                </div>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-hairline pt-4 text-sm text-ink-body">
                <p className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-ink-muted" />
                  <span>{doctor.hospital}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-ink-muted" />
                  <span className="tabular-nums">{doctor.phone}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-ink-muted" />
                  <span className="truncate">{doctor.email}</span>
                </p>
              </div>

              {doctor.bio && (
                <p className="mt-4 border-t border-hairline pt-4 text-xs leading-relaxed text-ink-muted">
                  {doctor.bio}
                </p>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-subtle p-3.5">
                <div>
                  <p className="text-[11px] font-medium text-ink-muted">Experience</p>
                  <p className="mt-0.5 font-heading text-base font-bold tabular-nums text-ink">
                    {doctor.experienceYears ?? 5} yrs
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-ink-muted">
                    Consultation Fee
                  </p>
                  <p className="mt-0.5 font-heading text-base font-bold tabular-nums text-brand">
                    {currency} {fee.toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <h2 className="font-heading text-base font-semibold text-ink">
                Book an Appointment
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Choose a date, pick an open slot, and complete checkout via SSLCommerz
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleBookingSubmit} className="space-y-6">
                <div>
                  <label
                    htmlFor="booking-date"
                    className="flex items-center gap-1.5 text-xs font-semibold text-ink"
                  >
                    <Calendar className="h-3.5 w-3.5 text-brand" />
                    <span>1. Select Appointment Date</span>
                  </label>
                  <input
                    id="booking-date"
                    type="date"
                    min={getTodayIso()}
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setSelectedSlot('');
                    }}
                    className="mt-2 h-10 w-full max-w-xs rounded-lg border border-border bg-surface px-3 text-sm tabular-nums text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                  />
                </div>

                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Clock className="h-3.5 w-3.5 text-brand" />
                    <span>2. Select Available Time Slot</span>
                  </p>

                  {slotsLoading ? (
                    <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                      {Array.from({ length: 8 }).map((_, idx) => (
                        <Skeleton key={idx} className="h-10 rounded-lg" />
                      ))}
                    </div>
                  ) : doctor.isAvailable === false || slots.length === 0 ? (
                    <div className="mt-3 rounded-lg border border-border bg-surface-subtle p-4 text-xs text-ink-muted">
                      No consultation slots available on this date. Please try another day.
                    </div>
                  ) : (
                    <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                      {slots.map((slot) => {
                        const isSelected = selectedSlot === slot.time;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setSelectedSlot(slot.time)}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold tabular-nums transition-all ${
                              !slot.available
                                ? 'cursor-not-allowed border-border bg-slate-100 text-slate-400 line-through'
                                : isSelected
                                  ? 'border-brand bg-brand text-white shadow-sm cursor-pointer'
                                  : 'border-border bg-surface text-ink hover:border-brand hover:bg-brand-soft cursor-pointer'
                            }`}
                          >
                            {slot.time}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid gap-4">
                  <div>
                    <label
                      htmlFor="visit-reason"
                      className="block text-xs font-semibold text-ink"
                    >
                      3. Reason for Visit <span className="text-status-roseText">*</span>
                    </label>
                    <input
                      id="visit-reason"
                      type="text"
                      required
                      maxLength={300}
                      placeholder="e.g., Follow-up blood pressure check and ECG review"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="visit-notes"
                      className="block text-xs font-semibold text-ink"
                    >
                      Additional Notes (Optional)
                    </label>
                    <textarea
                      id="visit-notes"
                      rows={3}
                      maxLength={1000}
                      placeholder="Share symptoms, current medications, or previous lab context..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-border bg-surface p-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-blue-200/80 bg-brand-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-ink-body">
                    <p className="font-semibold text-ink">
                      {selectedSlot
                        ? `Selected: ${selectedDate} at ${selectedSlot}`
                        : 'Select a date & slot to proceed'}
                    </p>
                    <p className="mt-0.5 text-ink-muted">
                      Fee: {currency} {fee.toLocaleString()} (verified server-side via SSLCommerz)
                    </p>
                  </div>

                  <Button
                    type="submit"
                    disabled={!selectedSlot || doctor.isAvailable === false}
                    isLoading={bookingMutation.isPending || isInitiatingPayment}
                  >
                    {fee > 0 ? (
                      <>
                        <CreditCard className="h-4 w-4" />
                        <span>Book &amp; Pay {currency} {fee.toLocaleString()}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Confirm Booking</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
