'use client';

import { useMutation } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useAuthStore } from '@/lib/auth-store';
import { extractApiError } from '@/lib/utils';
import { authService } from '@/services/auth.service';
import type { PatientGender } from '@/types/api';

export default function PatientProfilePage() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const setSession = useAuthStore((s) => s.setSession);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<PatientGender>('Female');

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setAge(user.age !== undefined ? String(user.age) : '');
    setGender(user.gender || 'Female');
  }, [user]);

  const mutation = useMutation({
    mutationFn: () =>
      authService.updateProfile({
        name: name.trim(),
        phone: phone.trim() || undefined,
        age: age.trim() ? Number(age) : undefined,
        gender,
      }),
    onSuccess: (updatedUser) => {
      if (token) {
        setSession(updatedUser, token);
      }
      toast.success('Personal profile updated');
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to update profile.'));
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    mutation.mutate();
  }

  return (
    <AppShell
      title="Personal Profile"
      subtitle="Keep your contact details and demographics up to date for clinic visits"
    >
      <div className="max-w-2xl">
        <Card>
          <CardHeader className="flex flex-row items-center gap-4">
            <Avatar name={user?.name || 'Patient'} size="lg" />
            <div>
              <h2 className="font-heading text-lg font-bold text-ink">
                {user?.name || 'Patient Account'}
              </h2>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-xs text-ink-muted">{user?.email}</span>
                <Badge variant="brand" className="capitalize">
                  {user?.role ?? 'patient'}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="patient-name"
                  className="block text-xs font-semibold text-ink"
                >
                  Full Name
                </label>
                <input
                  id="patient-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="patient-phone"
                    className="block text-xs font-semibold text-ink"
                  >
                    Phone Number
                  </label>
                  <input
                    id="patient-phone"
                    type="tel"
                    placeholder="+880 1711-000000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patient-age"
                    className="block text-xs font-semibold text-ink"
                  >
                    Age
                  </label>
                  <input
                    id="patient-age"
                    type="number"
                    min={0}
                    max={120}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm tabular-nums text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patient-gender"
                    className="block text-xs font-semibold text-ink"
                  >
                    Gender
                  </label>
                  <select
                    id="patient-gender"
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

              <div className="flex justify-end border-t border-hairline pt-4">
                <Button type="submit" isLoading={mutation.isPending}>
                  <Save className="h-4 w-4" />
                  <span>Save Changes</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
