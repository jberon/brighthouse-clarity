import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getCurrentAuthUser,
  setAuthTokenGetter,
  startGuestSession,
  useResetDemo,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';

/** Canonical demo persona — the customer whose world this app shows. */
export const CUSTOMER_ID = 'linda-walker';

const TOKEN_KEY = 'clarity-mobile.session-token';

// Module-level token so the auth getter can read it synchronously.
let currentToken: string | null = null;
setAuthTokenGetter(() => currentToken);

interface SessionState {
  ready: boolean;
  error: string | null;
  retry: () => void;
  resetDemo: (onDone?: (message: string) => void) => void;
  resetting: boolean;
}

const SessionContext = createContext<SessionState | null>(null);

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<number>(0);
  const queryClient = useQueryClient();
  const resetMutation = useResetDemo();

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setError(null);
      try {
        // Reuse a stored guest session when it is still valid.
        const stored = await AsyncStorage.getItem(TOKEN_KEY);
        if (stored) {
          currentToken = stored;
          try {
            const me = await getCurrentAuthUser();
            if (me.user) {
              if (!cancelled) setReady(true);
              return;
            }
          } catch {
            // Fall through and mint a fresh guest session.
          }
          currentToken = null;
        }

        const session = await startGuestSession();
        currentToken = session.token;
        await AsyncStorage.setItem(TOKEN_KEY, session.token);
        if (!cancelled) setReady(true);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Could not start a session.',
          );
        }
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  const resetDemo = useCallback(
    (onDone?: (message: string) => void) => {
      resetMutation.mutate(undefined, {
        onSuccess: (data) => {
          // The endpoint reseeds only the server — clear all client caches so
          // no stale screens linger after a reset.
          queryClient.clear();
          onDone?.(data?.message ?? 'Demo data reset.');
        },
        onError: (err) => {
          onDone?.(
            err instanceof Error ? err.message : 'Reset failed — try again.',
          );
        },
      });
    },
    [queryClient, resetMutation],
  );

  const value = useMemo(
    () => ({
      ready,
      error,
      retry,
      resetDemo,
      resetting: resetMutation.isPending,
    }),
    [ready, error, retry, resetDemo, resetMutation.isPending],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
