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
  const [storedPersonaId, _setActivePersonaId] = useState<string | null>(() => {
    return localStorage.getItem('clarity_persona_id');
  });
  const [personaOwnerId, _setPersonaOwnerId] = useState<string | null>(() => {
    return localStorage.getItem('clarity_persona_owner');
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
  // A lens choice belongs to the world that made it. If the account changes
  // underneath the stored seat (sign out → "Explore the demo" mints a NEW
  // guest world), the seat is stale: pretend none was chosen, so entry falls
  // back to Linda's Today instead of reopening the previous world's lens
  // (e.g. the governance console).
  const activePersonaId =
    authUser && personaOwnerId === authUser.id ? storedPersonaId : null;

  const activePersona = personas.find(p => p.id === activePersonaId) || null;

  const setActivePersonaId = (id: string | null) => {
    if (id && authUser) {
      localStorage.setItem('clarity_persona_id', id);
      localStorage.setItem('clarity_persona_owner', authUser.id);
      _setPersonaOwnerId(authUser.id);
    } else {
      localStorage.removeItem('clarity_persona_id');
      localStorage.removeItem('clarity_persona_owner');
      _setPersonaOwnerId(null);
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
