'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { extractApiError } from '@/lib/utils';
import { doctorService } from '@/services/doctor.service';
import { patientService } from '@/services/patient.service';
import type {
  Patient,
  PatientGender,
  PatientStatus,
  PopulatedDoctorRef,
} from '@/types/api';

const patientFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  age: z.coerce.number().int().min(0, 'Age must be 0+').max(130, 'Age must be 130 or less'),
  gender: z.enum(['Male', 'Female', 'Other']),
  phone: z.string().trim().min(7, 'Phone number is required'),
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .optional()
    .or(z.literal('')),
  condition: z.string().trim().min(2, 'Condition is required'),
  status: z.enum(['Active', 'Follow-up', 'Recovered']),
  notes: z.string().trim().max(1000).optional().default(''),
  doctorId: z.string().min(1, 'Please assign a doctor'),
});

const CONDITION_SUGGESTIONS = [
  'Hypertension',
  'Type 2 Diabetes',
  'Migraine',
  'Asthma',
  'Osteoarthritis',
  'Anxiety Disorder',
  'Cardiac Arrhythmia',
  'Contact Dermatitis',
  'Hypothyroidism',
  'Sleep Apnea',
];

const EMPTY_DOCTORS: PopulatedDoctorRef[] = [];

interface PatientFormSheetProps {
  open: boolean;
  onClose: () => void;
  patient?: Patient | null;
  doctors?: PopulatedDoctorRef[];
  lockedDoctorId?: string;
  lockedDoctorName?: string;
}

export function PatientFormSheet({
  open,
  onClose,
  patient,
  doctors = EMPTY_DOCTORS,
  lockedDoctorId,
  lockedDoctorName,
}: PatientFormSheetProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(patient);

  const [name, setName] = useState('');
  const [age, setAge] = useState('34');
  const [gender, setGender] = useState<PatientGender>('Female');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [condition, setCondition] = useState('');
  const [status, setStatus] = useState<PatientStatus>('Active');
  const [notes, setNotes] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const firstDoctorId = doctors[0]?._id ?? '';

  useEffect(() => {
    if (!open) return;
    if (patient) {
      setName(patient.name);
      setAge(String(patient.age));
      setGender(patient.gender);
      setPhone(patient.phone);
      setEmail(patient.email ?? '');
      setCondition(patient.condition);
      setStatus(patient.status);
      setNotes(patient.notes ?? '');
      const currentDocId =
        typeof patient.doctorId === 'string'
          ? patient.doctorId
          : patient.doctorId?._id ?? '';
      setDoctorId(lockedDoctorId || currentDocId);
    } else {
      setName('');
      setAge('');
      setGender('Female');
      setPhone('');
      setEmail('');
      setCondition('');
      setStatus('Active');
      setNotes('');
      setDoctorId(lockedDoctorId || firstDoctorId);
    }
    setErrors({});
  }, [open, patient, lockedDoctorId, firstDoctorId]);

  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof patientFormSchema>) => {
      if (patient) {
        return patientService.update(patient._id, values);
      }
      if (lockedDoctorId) {
        return doctorService.addPatient(lockedDoctorId, {
          name: values.name,
          age: values.age,
          gender: values.gender,
          phone: values.phone,
          email: values.email,
          condition: values.condition,
          status: values.status,
          notes: values.notes,
        });
      }
      return patientService.create(values);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      void queryClient.invalidateQueries({ queryKey: ['doctors'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-analytics'] });
      if (lockedDoctorId) {
        void queryClient.invalidateQueries({ queryKey: ['doctor', lockedDoctorId] });
      }
      const assignedId =
        typeof saved.doctorId === 'string' ? saved.doctorId : saved.doctorId?._id;
      if (assignedId) {
        void queryClient.invalidateQueries({ queryKey: ['doctor', assignedId] });
      }
      toast.success(
        isEditing ? `${saved.name} updated` : `${saved.name} registered`
      );
      onClose();
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to save patient record.'));
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = patientFormSchema.safeParse({
      name,
      age,
      gender,
      phone,
      email,
      condition,
      status,
      notes,
      doctorId: lockedDoctorId || doctorId,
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
      title={isEditing ? 'Edit Patient Record' : 'Register New Patient'}
      description={
        lockedDoctorName
          ? `Assigning patient directly under ${lockedDoctorName}.`
          : 'Enter clinical demographics, primary condition, and attending physician.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="pat-name" className="block text-xs font-semibold text-ink">
            Patient Name <span className="text-status-roseText">*</span>
          </label>
          <input
            id="pat-name"
            type="text"
            placeholder="Olivia Carter"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-status-roseText">{errors.name}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pat-age" className="block text-xs font-semibold text-ink">
              Age <span className="text-status-roseText">*</span>
            </label>
            <input
              id="pat-age"
              type="number"
              min={0}
              max={130}
              placeholder="34"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
            />
            {errors.age && (
              <p className="mt-1 text-xs text-status-roseText">{errors.age}</p>
            )}
          </div>

          <div>
            <label htmlFor="pat-gender" className="block text-xs font-semibold text-ink">
              Gender <span className="text-status-roseText">*</span>
            </label>
            <select
              id="pat-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as PatientGender)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pat-phone" className="block text-xs font-semibold text-ink">
              Phone Number <span className="text-status-roseText">*</span>
            </label>
            <input
              id="pat-phone"
              type="tel"
              placeholder="+1 (415) 610-1234"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-status-roseText">{errors.phone}</p>
            )}
          </div>

          <div>
            <label htmlFor="pat-email" className="block text-xs font-semibold text-ink">
              Email (Optional)
            </label>
            <input
              id="pat-email"
              type="email"
              placeholder="olivia@patientmail.org"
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
            <label htmlFor="pat-condition" className="block text-xs font-semibold text-ink">
              Primary Condition <span className="text-status-roseText">*</span>
            </label>
            <input
              id="pat-condition"
              type="text"
              list="condition-suggestions"
              placeholder="Hypertension"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
            <datalist id="condition-suggestions">
              {CONDITION_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
            {errors.condition && (
              <p className="mt-1 text-xs text-status-roseText">{errors.condition}</p>
            )}
          </div>

          <div>
            <label htmlFor="pat-status" className="block text-xs font-semibold text-ink">
              Care Status <span className="text-status-roseText">*</span>
            </label>
            <select
              id="pat-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as PatientStatus)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <option value="Active">Active</option>
              <option value="Follow-up">Follow-up</option>
              <option value="Recovered">Recovered</option>
            </select>
          </div>
        </div>

        {!lockedDoctorId && (
          <div>
            <label htmlFor="pat-doctor" className="block text-xs font-semibold text-ink">
              Assigned Physician <span className="text-status-roseText">*</span>
            </label>
            <select
              id="pat-doctor"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <option value="">Select a doctor...</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name} — {doc.specialization}
                </option>
              ))}
            </select>
            {errors.doctorId && (
              <p className="mt-1 text-xs text-status-roseText">{errors.doctorId}</p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="pat-notes" className="block text-xs font-semibold text-ink">
            Clinical Notes
          </label>
          <textarea
            id="pat-notes"
            rows={3}
            placeholder="Optional intake observations or follow-up instructions..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-border bg-surface p-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
          />
          {errors.notes && (
            <p className="mt-1 text-xs text-status-roseText">{errors.notes}</p>
          )}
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
            {isEditing ? 'Save Changes' : 'Add Patient'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
