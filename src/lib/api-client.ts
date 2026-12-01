import axios from 'axios';
import { useAuthStore } from './auth-store';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:5000';

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRedirectingOn401 = false;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    if (status === 401 && typeof window !== 'undefined' && !isRedirectingOn401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login') {
        isRedirectingOn401 = true;
        useAuthStore.getState().clearSession();
        try {
          await fetch('/api/auth/logout', { method: 'POST' });
        } catch {
          // Ignore logout proxy cleanup failure
        }
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
