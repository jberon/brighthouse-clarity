/**
 * Regression tests for the zero-click front door.
 *
 * A fresh visitor gets a private guest world minted automatically — no
 * sign-in step. These tests guard the recovery paths the demo depends on:
 * a stalled mint must surface the manual front door after the timeout
 * instead of an indefinite splash, and a rejected mint (e.g. the guest
 * rate limit) must surface it immediately.
 */
import type { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, cleanup } from '@testing-library/react';
import App from './App';

// Mutable per-test behavior for the mocked store's loginAsGuest.
const storeState = {
  loginAsGuest: (() => new Promise<void>(() => {})) as () => Promise<void>,
};

vi.mock('@/lib/store', () => ({
  AppStoreProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useAppStore: () => ({
    activePersonaId: null,
    activePersona: null,
    setActivePersonaId: vi.fn(),
    simplifyPage: false,
    setSimplifyPage: vi.fn(),
    personas: [],
    authUser: null,
    authLoading: false,
    login: vi.fn(),
    loginAsGuest: storeState.loginAsGuest,
    logout: vi.fn(),
  }),
}));

describe('zero-click front door', () => {
  beforeEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the world-setup splash, not the landing page, while minting is in flight', () => {
    storeState.loginAsGuest = () => new Promise(() => {});
    render(<App />);
    expect(screen.getByTestId('text-splash-message')).toBeTruthy();
    expect(screen.queryByTestId('button-explore-demo')).toBeNull();
  });

  it('falls back to the manual front door if minting stalls past the timeout', () => {
    vi.useFakeTimers();
    storeState.loginAsGuest = () => new Promise(() => {});
    render(<App />);
    expect(screen.queryByTestId('button-explore-demo')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(8000);
    });

    expect(screen.getByTestId('button-explore-demo')).toBeTruthy();
  });

  it('falls back to the manual front door immediately when minting is rejected', async () => {
    storeState.loginAsGuest = () => Promise.reject(new Error('rate limited'));
    render(<App />);
    expect(await screen.findByTestId('button-explore-demo')).toBeTruthy();
  });
});
