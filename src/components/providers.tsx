'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { useAuthStore } from '@/lib/auth-store';
import type { ApiResponse, AuthSession } from '@/types/api';

function AuthHydrator({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);

  useEffect(() => {
    if (isHydrated && token) return;

    let cancelled = false;
    async function hydrateSession() {
      try {
        const res = await fetch('/api/auth/me', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        });
        if (!res.ok) {
          if (!cancelled) clearSession();
          return;
        }
        const json = (await res.json()) as ApiResponse<AuthSession>;
        if (!cancelled && json.success && json.data?.user && json.data?.token) {
          setSession(json.data.user, json.data.token);
        } else if (!cancelled) {
          clearSession();
        }
      } catch {
        if (!cancelled) clearSession();
      }
    }

    void hydrateSession();
    return () => {
      cancelled = true;
    };
  }, [isHydrated, token, setSession, clearSession]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthHydrator>{children}</AuthHydrator>
      <Toaster
        position="top-right"
        richColors
        toastOptions={{
          style: {
            fontFamily: 'var(--font-inter), system-ui, sans-serif',
            backgroundColor: '#FFFFFF',
            color: '#0F172A',
            borderRadius: '10px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 8px 24px -4px rgba(15, 23, 42, 0.1)',
          },
        }}
      />
    </QueryClientProvider>
  );
}
