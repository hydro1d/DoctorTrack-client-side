import { create } from 'zustand';
import type { User } from '@/types/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isHydrated: boolean;
  setSession: (user: User, token: string) => void;
  clearSession: () => void;
  setHydrated: (hydrated: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isHydrated: false,
  setSession: (user, token) => set({ user, token, isHydrated: true }),
  clearSession: () => set({ user: null, token: null, isHydrated: true }),
  setHydrated: (isHydrated) => set({ isHydrated }),
}));
