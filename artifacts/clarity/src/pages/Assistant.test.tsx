/**
 * Regression test for the assistant half of easy-reading mode.
 *
 * The Simplify confirmation band promises "the assistant will answer in
 * shorter, plainer sentences too". That promise depends on the Assistant
 * page forwarding the `simplify` flag on every sendMessage request. This
 * guards that wiring: Simplify on => `simplify: true` in the request body,
 * Simplify off => not true (false/omitted).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import AssistantPage from './Assistant';

const sendMutate = vi.fn();

vi.mock('@workspace/api-client-react', () => ({
  useListConversations: () => ({
    data: [{ id: 'conv-1' }],
    isLoading: false,
  }),
  useCreateConversation: () => ({ mutate: vi.fn(), isPending: false }),
  useGetConversation: () => ({
    data: { id: 'conv-1', messages: [] },
    isLoading: false,
  }),
  getGetConversationQueryKey: (id: string) => ['getConversation', id],
  useSendMessage: () => ({ mutate: sendMutate, isPending: false }),
  useCreateHandoff: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

// Mutable state the mocked store hands to the page on each render.
const storeState = {
  simplifyPage: false,
};

vi.mock('@/lib/store', () => ({
  CUSTOMER_ID: 'linda-walker',
  useAppStore: () => ({
    activePersonaId: 'linda-walker',
    simplifyPage: storeState.simplifyPage,
  }),
}));

function sendAMessage(text: string) {
  render(<AssistantPage />);
  const input = screen.getByPlaceholderText(/ask a question/i);
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.closest('form')!);
}

describe('Assistant simplify flag', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    storeState.simplifyPage = false;
  });

  it('sends simplify: true when easy-reading mode is on', () => {
    storeState.simplifyPage = true;
    sendAMessage('What does my rider cover?');

    expect(sendMutate).toHaveBeenCalledTimes(1);
    const [payload] = sendMutate.mock.calls[0];
    expect(payload.conversationId).toBe('conv-1');
    expect(payload.data).toMatchObject({
      content: 'What does my rider cover?',
      simplify: true,
    });
  });

  it('does not send simplify: true when easy-reading mode is off', () => {
    sendAMessage('What does my rider cover?');

    expect(sendMutate).toHaveBeenCalledTimes(1);
    const [payload] = sendMutate.mock.calls[0];
    expect(payload.data.content).toBe('What does my rider cover?');
    // Off must mean off: the flag is either omitted or explicitly falsy.
    expect(payload.data.simplify ?? false).toBe(false);
  });
});
