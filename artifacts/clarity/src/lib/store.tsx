import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Persona, useListPersonas, getListPersonasQueryKey } from '@workspace/api-client-react';
import { useAuth, type AuthUser } from '@workspace/replit-auth-web';

interface AppStoreContextType {
  activePersonaId: string | null;
  activePersona: Persona | null;
  setActivePersonaId: (id: string | null) => void;
  simplifyPage: boolean;
  setSimplifyPage: (val: boolean) => void;
  personas: Persona[];
  authUser: AuthUser | null;
  authLoading: boolean;
  login: () => void;
  loginAsGuest: () => Promise<void>;
  logout: () => void;
}

const AppStoreContext = createContext<AppStoreContextType | undefined>(undefined);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [activePersonaId, _setActivePersonaId] = useState<string | null>(() => {
    return localStorage.getItem('clarity_persona_id');
  });

  const [simplifyPage, _setSimplifyPage] = useState<boolean>(() => {
    return localStorage.getItem('clarity_simplify') === 'true';
  });

  const { user: authUser, isLoading: authLoading, login, loginAsGuest, logout } = useAuth();

  // Only fetch world data once signed in — every API surface is account-scoped.
  const { data: allPersonas = [] } = useListPersonas({
    query: { queryKey: getListPersonasQueryKey(), enabled: !!authUser },
  });
  // The governance lens is presenter-only; the server enforces this on every
  // /api/admin/* route — hiding it here just keeps the UI honest.
  const personas = allPersonas.filter(
    (p) => p.role !== 'admin' || authUser?.role === 'presenter',
  );
  const activePersona = personas.find(p => p.id === activePersonaId) || null;

  const setActivePersonaId = (id: string | null) => {
    if (id) {
      localStorage.setItem('clarity_persona_id', id);
    } else {
      localStorage.removeItem('clarity_persona_id');
    }
    _setActivePersonaId(id);
  };

  const setSimplifyPage = (val: boolean) => {
    localStorage.setItem('clarity_simplify', val ? 'true' : 'false');
    _setSimplifyPage(val);
  };

  return (
    <AppStoreContext.Provider
      value={{
        activePersonaId,
        activePersona,
        setActivePersonaId,
        simplifyPage,
        setSimplifyPage,
        personas,
        authUser,
        authLoading,
        login,
        loginAsGuest,
        logout
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const context = useContext(AppStoreContext);
  if (!context) {
    throw new Error('useAppStore must be used within AppStoreProvider');
  }
  return context;
}

// Canonical demo persona IDs — the synthetic world has exactly one customer,
// one advisor. Pages fetch by these so deep links work before a persona is chosen.
export const CUSTOMER_ID = 'linda-walker';
export const ADVISOR_ID = 'robert-chen';
