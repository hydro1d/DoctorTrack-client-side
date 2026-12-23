import { create } from 'zustand';

export type ServerWarmupStatus = 'idle' | 'waking' | 'ready' | 'unreachable';

interface ServerStatusState {
  status: ServerWarmupStatus;
  setStatus: (status: ServerWarmupStatus) => void;
}

export const useServerStatusStore = create<ServerStatusState>((set) => ({
  status: 'idle',
  setStatus: (status) => set({ status }),
}));

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:5000';

let inflightWarmup: Promise<boolean> | null = null;
let lastSuccessAt = 0;
const WARM_TTL_MS = 5 * 60 * 1000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Directly pings the backend /api/health endpoint from the browser so Render
 * free-tier instances begin waking up the moment any frontend page opens,
 * avoiding Vercel serverless proxy 10s timeouts during 30-50s cold starts.
 */
export function ensureBackendAwake(force = false): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(true);

  if (!force && Date.now() - lastSuccessAt < WARM_TTL_MS) {
    useServerStatusStore.getState().setStatus('ready');
    return Promise.resolve(true);
  }

  if (inflightWarmup) return inflightWarmup;

  inflightWarmup = (async () => {
    const store = useServerStatusStore.getState();
    let slowTimer: ReturnType<typeof setTimeout> | null = null;

    if (store.status !== 'ready') {
      slowTimer = setTimeout(() => {
        if (useServerStatusStore.getState().status !== 'ready') {
          useServerStatusStore.getState().setStatus('waking');
        }
      }, 1500);
    }

    const deadline = Date.now() + 65000;
    try {
      while (Date.now() < deadline) {
        const controller = new AbortController();
        const perAttemptTimeout = setTimeout(() => controller.abort(), 30000);
        try {
          const res = await fetch(`${API_BASE_URL}/api/health`, {
            method: 'GET',
            cache: 'no-store',
            signal: controller.signal,
          });
          clearTimeout(perAttemptTimeout);

          if (res.ok) {
            lastSuccessAt = Date.now();
            useServerStatusStore.getState().setStatus('ready');
            return true;
          }
        } catch {
          clearTimeout(perAttemptTimeout);
        }

        // Wait briefly while Render spins up container before retrying
        await sleep(2000);
      }

      useServerStatusStore.getState().setStatus('unreachable');
      return false;
    } finally {
      if (slowTimer) clearTimeout(slowTimer);
      inflightWarmup = null;
    }
  })();

  return inflightWarmup;
}
