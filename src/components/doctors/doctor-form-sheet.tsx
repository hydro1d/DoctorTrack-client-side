'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { extractApiError } from '@/lib/utils';
import { doctorService } from '@/services/doctor.service';
import type { Doctor } from '@/types/api';

const doctorFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  specialization: z.string().trim().min(2, 'Specialization is required'),
  hospital: z.string().trim().min(2, 'Hospital name is required'),
  phone: z.string().trim().min(7, 'Phone number is required'),
  email: z.string().trim().email('Please provide a valid email address'),
  consultationFee: z.coerce.number().min(0, 'Fee must be 0 or higher').max(100000),
  experienceYears: z.coerce.number().min(0, 'Years must be 0 or higher').max(70),
});

const SPECIALIZATION_SUGGESTIONS = [
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'Orthopedics',
  'Dermatology',
  'Internal Medicine',
  'Endocrinology',
  'Pulmonology',
  'Psychiatry',
];

interface DoctorFormSheetProps {
  open: boolean;
  onClose: () => void;
  doctor?: Doctor | null;
}

export function DoctorFormSheet({ open, onClose, doctor }: DoctorFormSheetProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(doctor);

  const [name, setName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [hospital, setHospital] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [consultationFee, setConsultationFee] = useState('1200');
  const [experienceYears, setExperienceYears] = useState('5');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    if (doctor) {
      setName(doctor.name);
      setSpecialization(doctor.specialization);
      setHospital(doctor.hospital);
      setPhone(doctor.phone);
      setEmail(doctor.email);
      setConsultationFee(String(doctor.consultationFee ?? 1200));
      setExperienceYears(String(doctor.experienceYears ?? 5));
    } else {
      setName('');
      setSpecialization('');
      setHospital('');
      setPhone('');
      setEmail('');
      setConsultationFee('1200');
      setExperienceYears('5');
    }
    setErrors({});
  }, [open, doctor]);

  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof doctorFormSchema>) => {
      if (doctor) {
        return doctorService.update(doctor._id, values);
      }
      return doctorService.create(values);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['doctors'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor', saved._id] });
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-analytics'] });
      toast.success(
        isEditing ? `${saved.name} updated` : `${saved.name} added to directory`
      );
      onClose();
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to save doctor record.'));
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = doctorFormSchema.safeParse({
      name,
      specialization,
      hospital,
      phone,
      email,
      consultationFee,
      experienceYears,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      const fieldErrors = parsed.error.flatten().fieldErrors;
      for (const [key, messages] of Object.entries(fieldErrors)) {
        if (messages?.[0]) nextErrors[key] = messages[0];
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    mutation.mutate(parsed.data);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Physician Profile' : 'Add New Doctor'}
      description={
        isEditing
          ? 'Update credentials, department specialization, or clinic contact information.'
          : 'Onboard a new physician into the DoctTrackAppoint care directory.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="doc-name" className="block text-xs font-semibold text-ink">
            Full Name <span className="text-status-roseText">*</span>
          </label>
          <input
            id="doc-name"
            type="text"
            placeholder="Dr. Clara Bennett"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-status-roseText">{errors.name}</p>
          )}
        </div>

        <div>
          <label htmlFor="doc-spec" className="block text-xs font-semibold text-ink">
            Specialization <span className="text-status-roseText">*</span>
          </label>
          <input
            id="doc-spec"
            type="text"
            list="specialization-options"
            placeholder="Cardiology"
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
          />
          <datalist id="specialization-options">
            {SPECIALIZATION_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          {errors.specialization && (
            <p className="mt-1 text-xs text-status-roseText">
              {errors.specialization}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="doc-hospital" className="block text-xs font-semibold text-ink">
            Hospital / Clinic <span className="text-status-roseText">*</span>
          </label>
          <input
            id="doc-hospital"
            type="text"
            placeholder="St. Jude Medical Center"
            value={hospital}
            onChange={(e) => setHospital(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
          />
          {errors.hospital && (
            <p className="mt-1 text-xs text-status-roseText">{errors.hospital}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="doc-phone" className="block text-xs font-semibold text-ink">
              Phone Number <span className="text-status-roseText">*</span>
            </label>
            <input
              id="doc-phone"
              type="tel"
              placeholder="+1 (415) 555-0142"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-status-roseText">{errors.phone}</p>
            )}
          </div>

          <div>
            <label htmlFor="doc-email" className="block text-xs font-semibold text-ink">
              Work Email <span className="text-status-roseText">*</span>
            </label>
            <input
              id="doc-email"
              type="email"
              placeholder="clara.bennett@stjude.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-status-roseText">{errors.email}</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="doc-fee" className="block text-xs font-semibold text-ink">
              Consultation Fee (BDT)
            </label>
            <input
              id="doc-fee"
              type="number"
              min={0}
              max={100000}
              value={consultationFee}
              onChange={(e) => setConsultationFee(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm tabular-nums text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
            {errors.consultationFee && (
              <p className="mt-1 text-xs text-status-roseText">
                {errors.consultationFee}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="doc-exp" className="block text-xs font-semibold text-ink">
              Experience (Years)
            </label>
            <input
              id="doc-exp"
              type="number"
              min={0}
              max={70}
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm tabular-nums text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
            {errors.experienceYears && (
              <p className="mt-1 text-xs text-status-roseText">
                {errors.experienceYears}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            {isEditing ? 'Save Changes' : 'Create Doctor'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
