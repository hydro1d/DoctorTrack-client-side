import { apiClient } from '@/lib/api-client';
import { ensureBackendAwake } from '@/lib/server-warmup';
import type { ApiResponse, AuthSession, PatientGender, User } from '@/types/api';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  age?: number;
  gender?: PatientGender;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  age?: number;
  gender?: PatientGender;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:5000';

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    let res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(credentials),
    });

    if (res.status === 502 || res.status === 504) {
      const awake = await ensureBackendAwake(true);
      if (awake) {
        res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(credentials),
        });
      }
    }

    const payload = (await res.json()) as ApiResponse<AuthSession>;
    if (!res.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Invalid email or password.');
    }
    return payload.data;
  },

  async register(data: RegisterPayload): Promise<AuthSession> {
    let res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (res.status === 502 || res.status === 504) {
      const awake = await ensureBackendAwake(true);
      if (awake) {
        res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(data),
        });
      }
    }

    const payload = (await res.json()) as ApiResponse<AuthSession>;
    if (!res.ok || !payload.success || !payload.data) {
      throw new Error(payload.message || 'Registration failed.');
    }
    return payload.data;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<User> {
    const { data } = await apiClient.patch<ApiResponse<{ user: User }>>(
      '/auth/profile',
      payload
    );
    return data.data.user;
  },

  getGoogleLoginUrl(redirect?: string): string {
    const query = redirect ? `?redirect=${encodeURIComponent(redirect)}` : '';
    return `${API_BASE_URL}/api/auth/google${query}`;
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
