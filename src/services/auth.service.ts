import { apiClient } from '@/lib/api-client';
import type { ApiResponse, AuthSession } from '@/types/api';

export interface LoginCredentials {
  email: string;
  password: string;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(credentials),
    });

    const payload = (await res.json()) as ApiResponse<AuthSession>;
    if (!res.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Invalid email or password.');
    }
    return payload.data;
  },

  async logout(): Promise<void> {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore cross-origin cookie cleanup errors if already unauthenticated
    }
  },
};
