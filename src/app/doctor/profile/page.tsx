'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/lib/auth-store';
import { extractApiError } from '@/lib/utils';
import { doctorPortalService } from '@/services/doctorPortal.service';

export default function DoctorProfilePage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const setSession = useAuthStore((s) => s.setSession);

  const [name, setName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [hospital, setHospital] = useState('');
  const [phone, setPhone] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [bio, setBio] = useState('');

  const { data: overview, isLoading } = useQuery({
    queryKey: ['doctor-portal-overview'],
    queryFn: () => doctorPortalService.getOverview(),
    enabled: Boolean(token),
  });

  useEffect(() => {
    const doc = overview?.doctor;
    if (!doc) return;
    setName(doc.name || '');
    setSpecialization(doc.specialization || '');
    setHospital(doc.hospital || '');
    setPhone(doc.phone || '');
    setExperienceYears(String(doc.experienceYears ?? 5));
    setBio(doc.bio || '');
  }, [overview]);

  const mutation = useMutation({
    mutationFn: () =>
      doctorPortalService.updateProfile({
        name: name.trim(),
        specialization: specialization.trim(),
        hospital: hospital.trim(),
        phone: phone.trim(),
        experienceYears: Number(experienceYears) || 0,
        bio: bio.trim(),
      }),
    onSuccess: (updatedDoctor) => {
      void queryClient.invalidateQueries({ queryKey: ['doctor-portal-overview'] });
      void queryClient.invalidateQueries({ queryKey: ['doctors'] });
      if (user && token) {
        setSession({ ...user, name: updatedDoctor.name }, token);
      }
      toast.success('Professional profile updated');
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to update doctor profile.'));
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2 || specialization.trim().length < 2 || hospital.trim().length < 2) {
      toast.error('Please fill in name, specialization, and hospital.');
      return;
    }
    mutation.mutate();
  }

  return (
    <AppShell
      title="Professional Profile"
      subtitle="Update credentials, clinical specialty, hospital affiliation, and patient-facing biography"
    >
      {isLoading || !token ? (
        <Skeleton className="h-96 max-w-2xl rounded-xl" />
      ) : (
        <div className="max-w-2xl">
          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <Avatar name={name || overview?.doctor?.name || 'Doctor'} size="lg" />
              <div>
                <h2 className="font-heading text-lg font-bold text-ink">
                  {overview?.doctor?.name}
                </h2>
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant="clinical">
                    {overview?.doctor?.specialization}
                  </Badge>
                  <span className="text-xs text-ink-muted">
                    {overview?.doctor?.email}
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="prof-name"
                      className="block text-xs font-semibold text-ink"
                    >
                      Display Name
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prof-spec"
                      className="block text-xs font-semibold text-ink"
                    >
                      Specialization
                    </label>
                    <input
                      id="prof-spec"
                      type="text"
                      required
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prof-hospital"
                      className="block text-xs font-semibold text-ink"
                    >
                      Hospital / Clinic
                    </label>
                    <input
                      id="prof-hospital"
                      type="text"
                      required
                      value={hospital}
                      onChange={(e) => setHospital(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prof-exp"
                      className="block text-xs font-semibold text-ink"
                    >
                      Experience (Yrs)
                    </label>
                    <input
                      id="prof-exp"
                      type="number"
                      min={0}
                      max={70}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm tabular-nums text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="prof-phone"
                    className="block text-xs font-semibold text-ink"
                  >
                    Clinic Phone Number
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prof-bio"
                    className="block text-xs font-semibold text-ink"
                  >
                    Clinical Biography
                  </label>
                  <textarea
                    id="prof-bio"
                    rows={4}
                    maxLength={800}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your clinical background, degrees, and areas of focus..."
                    className="mt-1.5 w-full rounded-lg border border-border bg-surface p-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                  />
                </div>

                <div className="flex justify-end border-t border-hairline pt-4">
                  <Button type="submit" isLoading={mutation.isPending}>
                    <Save className="h-4 w-4" />
                    <span>Save Profile</span>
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
