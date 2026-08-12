/**
 * Regression tests for the demo front door.
 *
 * The landing page is the only gate, and "Explore the demo" is the only way
 * in: no sign-in buttons anywhere on the front door (removed deliberately —
 * the demo must feel one-press). Returning visitors with a live session see
 * the landing page too — nobody is fast-forwarded into a seat just for
 * opening the link. These tests pin that contract.
 */
import type { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import App from './App';

const storeState = {
  authUser: null as null | { firstName: string },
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
    authUser: storeState.authUser,
    authLoading: false,
    login: vi.fn(),
    loginAsGuest: vi.fn(() => new Promise<void>(() => {})),
    logout: vi.fn(),
  }),
}));

describe('demo front door', () => {
  beforeEach(() => {
    cleanup();
    storeState.authUser = null;
    window.history.replaceState(null, '', '/');
  });

  it('a fresh visitor sees the landing page with the explore buttons', () => {
    render(<App />);
    expect(screen.getByTestId('button-explore-demo')).toBeTruthy();
    expect(screen.getByTestId('button-explore-demo-footer')).toBeTruthy();
  });

  it('the front door has no sign-in buttons or sign-in copy', () => {
    render(<App />);
    expect(screen.queryByTestId('button-sign-in-hero')).toBeNull();
    expect(screen.queryByTestId('button-sign-in-footer')).toBeNull();
    // "Sign in" as an action must not appear anywhere on the front door.
    // (The hyphenated "no sign-in" reassurance copy is intentionally allowed.)
    expect(screen.queryByText(/sign in/i)).toBeNull();
  });

  it('a returning visitor with a live world still sees the landing page', () => {
    storeState.authUser = { firstName: 'Guest' };
    render(<App />);
    expect(screen.getByTestId('button-explore-demo')).toBeTruthy();
    // No auto-forwarding: the URL must stay on the front door.
    expect(window.location.pathname).toBe('/');
  });
});
