/**
 * Regression test for the browser half of easy-reading mode.
 *
 * The API side is covered by test:simplify on the api-server; this guards the
 * Shell behavior: the Simplify toggle must add the `easy-reading` class to
 * <html> (which scales all rem-based sizes) and show the confirmation band,
 * and toggling off must remove both.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Shell } from './Shell';

const customerPersona = {
  id: 'linda-walker',
  name: 'Linda Walker',
  role: 'customer',
  title: 'Customer',
  avatarInitials: 'LW',
  route: '/today',
};

const advisorPersona = {
  id: 'robert-chen',
  name: 'Robert Chen',
  role: 'advisor',
  title: 'Advisor',
  avatarInitials: 'RC',
  route: '/advisor',
};

// Mutable state the mocked store hands to Shell on each render.
const storeState = {
  activePersona: customerPersona as typeof customerPersona | typeof advisorPersona | null,
  simplifyPage: false,
};
const setSimplifyPage = vi.fn();

vi.mock('@/lib/store', () => ({
  useAppStore: () => ({
    activePersona: storeState.activePersona,
    activePersonaId: storeState.activePersona?.id ?? null,
    setActivePersonaId: vi.fn(),
    simplifyPage: storeState.simplifyPage,
    setSimplifyPage,
    personas: [storeState.activePersona].filter(Boolean),
    authUser: { firstName: 'Demo', email: 'demo@example.com' },
    authLoading: false,
    login: vi.fn(),
    loginAsGuest: vi.fn(),
    logout: vi.fn(),
  }),
}));

describe('Shell easy-reading mode', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    storeState.activePersona = customerPersona;
    storeState.simplifyPage = false;
    document.documentElement.classList.remove('easy-reading');
  });

  it('clicking the Simplify toggle requests the mode change', () => {
    render(<Shell>content</Shell>);
    fireEvent.click(document.getElementById('simplify-toggle')!);
    expect(setSimplifyPage).toHaveBeenCalledWith(true);
  });

  it('turning simplify on adds the easy-reading class and shows the confirmation band', () => {
    const { rerender } = render(<Shell>content</Shell>);
    expect(document.documentElement.classList.contains('easy-reading')).toBe(false);
    expect(screen.queryByTestId('banner-simplified-view')).toBeNull();

    storeState.simplifyPage = true;
    rerender(<Shell>content</Shell>);

    expect(document.documentElement.classList.contains('easy-reading')).toBe(true);
    expect(screen.getByTestId('banner-simplified-view')).toBeTruthy();
  });

  it('turning simplify off removes the class and hides the band', () => {
    storeState.simplifyPage = true;
    const { rerender } = render(<Shell>content</Shell>);
    expect(document.documentElement.classList.contains('easy-reading')).toBe(true);

    storeState.simplifyPage = false;
    rerender(<Shell>content</Shell>);

    expect(document.documentElement.classList.contains('easy-reading')).toBe(false);
    expect(screen.queryByTestId('banner-simplified-view')).toBeNull();
  });

  it('easy-reading mode is customer-only — an advisor persona never gets it', () => {
    storeState.activePersona = advisorPersona;
    storeState.simplifyPage = true;
    render(<Shell>content</Shell>);

    expect(document.documentElement.classList.contains('easy-reading')).toBe(false);
    expect(screen.queryByTestId('banner-simplified-view')).toBeNull();
  });
});
