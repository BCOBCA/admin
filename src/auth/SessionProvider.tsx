import { createContext, useContext, useEffect, useState, useSyncExternalStore, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';
import { api } from '../services/api';
import type { AdminUser } from '../services/client';

const preferenceKey = 'bcobca-admin-remember';
function restoreAllowed() {
  if (Platform.OS !== 'web') return false;
  try { return localStorage.getItem(preferenceKey) === 'yes' || sessionStorage.getItem(preferenceKey) === 'yes'; }
  catch { return false; }
}
function rememberSession(remember: boolean | null) {
  if (Platform.OS !== 'web') return;
  try {
    localStorage.removeItem(preferenceKey); sessionStorage.removeItem(preferenceKey);
    if (remember !== null) (remember ? localStorage : sessionStorage).setItem(preferenceKey, 'yes');
  } catch { /* Storage restrictions must not prevent an in-memory session. */ }
}

type Session = { user: AdminUser | null; ready: boolean; error: string; login: (identifier: string, password: string, remember: boolean) => Promise<void>; logout: () => Promise<void> };
const SessionContext = createContext<Session | null>(null);
let initialization: Promise<void> | null = null;

export function SessionProvider({ children }: PropsWithChildren) {
  const snapshot = useSyncExternalStore(api.subscribe, api.getSnapshot, api.getSnapshot);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    initialization ??= restoreAllowed() ? api.restore() : Promise.resolve();
    void initialization.finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (ready && !snapshot.user) rememberSession(null);
  }, [ready, snapshot.user]);

  useEffect(() => {
    if (!snapshot.user) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => { void api.ensureFresh().catch(() => { /* Client publishes expiry after failed renewal. */ }); };
    const schedule = () => {
      if (stopped) return;
      const remaining = snapshot.expiresAt - Date.now();
      if (remaining <= 0) { check(); return; }
      timer = setTimeout(schedule, Math.min(remaining, 2147483647));
    };
    schedule();
    // A transient network failure must not stop maintenance until the next focus.
    const interval = setInterval(() => {
      if (Platform.OS !== 'web' || document.visibilityState !== 'hidden' && navigator.onLine !== false) check();
    }, 30000);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') check(); });
    if (Platform.OS === 'web') {
      window.addEventListener('focus', check);
      window.addEventListener('online', check);
      document.addEventListener('visibilitychange', check);
    }
    return () => {
      stopped = true; clearTimeout(timer); clearInterval(interval); subscription.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('focus', check); window.removeEventListener('online', check);
        document.removeEventListener('visibilitychange', check);
      }
    };
  }, [snapshot.user, snapshot.expiresAt]);

  const login = async (identifier: string, password: string, remember: boolean) => {
    await api.login(identifier, password); rememberSession(remember);
  };
  const logout = async () => {
    rememberSession(null);
    try { await api.logout(); } catch { /* Local logout remains effective if the server is unreachable. */ }
  };
  return <SessionContext.Provider value={{ user: snapshot.user, error: snapshot.error, ready, login, logout }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('SessionProvider is required.');
  return session;
}
