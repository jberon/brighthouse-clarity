/**
 * Regression tests for cross-world seat staleness.
 *
 * A lens (persona) choice is stored in the browser, but it belongs to the
 * world that chose it: after signing out and minting a NEW guest world, the
 * stored seat must be ignored — entry falls back to Linda's Today — instead
 * of reopening the previous world's lens (e.g. the governance console, which
 * a fresh visitor must never land on first).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { AppStoreProvider, useAppStore } from './store';

const authState = {
  user: { id: 'guest-B', role: 'presenter' } as { id: string; role?: string } | null,
};

vi.mock('@workspace/replit-auth-web', () => ({
  useAuth: () => ({
    user: authState.user,
    isLoading: false,
    login: vi.fn(),
    loginAsGuest: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('@workspace/api-client-react', () => ({
  useListPersonas: () => ({ data: [] }),
  getListPersonasQueryKey: () => ['personas'],
}));

function Probe() {
  const { activePersonaId, setActivePersonaId } = useAppStore();
  return (
    <div>
      <span data-testid="active-persona">{activePersonaId ?? 'none'}</span>
      <button data-testid="pick-robert" onClick={() => setActivePersonaId('robert-chen')}>
        pick
      </button>
    </div>
  );
}

describe('persona seat ownership', () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    authState.user = { id: 'guest-B', role: 'presenter' };
  });

  it('ignores a seat stored by a different world (sign out → new world)', () => {
    localStorage.setItem('clarity_persona_id', 'admin-governance');
    localStorage.setItem('clarity_persona_owner', 'guest-A');
    render(
      <AppStoreProvider>
        <Probe />
      </AppStoreProvider>,
    );
    expect(screen.getByTestId('active-persona').textContent).toBe('none');
  });

  it('ignores a legacy seat that has no owner stamp', () => {
    localStorage.setItem('clarity_persona_id', 'admin-governance');
    render(
      <AppStoreProvider>
        <Probe />
      </AppStoreProvider>,
    );
    expect(screen.getByTestId('active-persona').textContent).toBe('none');
  });

  it('keeps the seat when the same world returns', () => {
    localStorage.setItem('clarity_persona_id', 'admin-governance');
    localStorage.setItem('clarity_persona_owner', 'guest-B');
    render(
      <AppStoreProvider>
        <Probe />
      </AppStoreProvider>,
    );
    expect(screen.getByTestId('active-persona').textContent).toBe('admin-governance');
  });

  it('stamps the current world when a seat is chosen', () => {
    render(
      <AppStoreProvider>
        <Probe />
      </AppStoreProvider>,
    );
    fireEvent.click(screen.getByTestId('pick-robert'));
    expect(screen.getByTestId('active-persona').textContent).toBe('robert-chen');
    expect(localStorage.getItem('clarity_persona_owner')).toBe('guest-B');
  });
});
