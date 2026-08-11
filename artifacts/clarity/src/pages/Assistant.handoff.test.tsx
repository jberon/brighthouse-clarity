/**
 * Regression test for the refusal → human handoff trust moment.
 *
 * When the assistant refuses to answer, the message bubble must show a
 * "Connect me to a person" button, and clicking it must create a handoff
 * carrying the conversation context (consent: true, kind: service_case).
 * Non-refused answers must NOT show the button. This guards that wiring.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import AssistantPage from './Assistant';

// Mimics react-query: on success, the mutate options' onSuccess fires,
// which the page uses to lock the button into its "Request sent" state.
let handoffOutcome: 'success' | 'error' = 'success';
const handoffMutate = vi.fn(
  (
    _payload: { customerId: string; data: Record<string, unknown> },
    opts?: { onSuccess?: () => void; onError?: (err: Error) => void },
  ) => {
    if (handoffOutcome === 'success') {
      opts?.onSuccess?.();
    } else {
      opts?.onError?.(new Error('network error'));
    }
  },
);

const toastSpy = vi.fn();

// Mutable conversation the mocked API hands to the page on each render.
const apiState = {
  messages: [] as Array<Record<string, unknown>>,
  // Persisted handoffs the server already knows about — this is what keeps
  // "Request sent" locked after a page refresh.
  handoffs: [] as Array<{ id: string; sourceMessageId?: string | null }>,
};

vi.mock('@workspace/api-client-react', () => ({
  useListConversations: () => ({
    data: [{ id: 'conv-1' }],
    isLoading: false,
  }),
  useCreateConversation: () => ({ mutate: vi.fn(), isPending: false }),
  useGetConversation: () => ({
    data: { id: 'conv-1', messages: apiState.messages },
    isLoading: false,
  }),
  getGetConversationQueryKey: (id: string) => ['getConversation', id],
  useSendMessage: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateHandoff: () => ({ mutate: handoffMutate, isPending: false }),
  useListHandoffs: () => ({ data: apiState.handoffs, isLoading: false }),
  getListHandoffsQueryKey: (id: string) => ['listHandoffs', id],
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: toastSpy }),
}));

vi.mock('@/lib/store', () => ({
  CUSTOMER_ID: 'linda-walker',
  useAppStore: () => ({
    activePersonaId: 'linda-walker',
    simplifyPage: false,
  }),
}));

function assistantMessage(overrides: Record<string, unknown> = {}) {
  return {
    id: 'msg-1',
    role: 'assistant',
    content: 'Here is an answer.',
    refused: false,
    citations: [],
    // Old timestamp so the progressive reveal animation is skipped.
    createdAt: new Date(Date.now() - 60_000).toISOString(),
    ...overrides,
  };
}

const buttonMatcher = /connect me to a person/i;

describe('Assistant refusal handoff', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    apiState.messages = [];
    apiState.handoffs = [];
    handoffOutcome = 'success';
  });

  it('shows the handoff button on refused assistant messages', () => {
    apiState.messages = [
      assistantMessage({
        refused: true,
        content: "I can't answer that from your documents.",
      }),
    ];
    render(<AssistantPage />);

    expect(
      screen.getByRole('button', { name: buttonMatcher }),
    ).toBeTruthy();
  });

  it('does not show the handoff button on normal assistant or user messages', () => {
    apiState.messages = [
      { id: 'msg-u', role: 'user', content: 'What about my rider?', refused: false, citations: [], createdAt: new Date(Date.now() - 60_000).toISOString() },
      assistantMessage(),
    ];
    render(<AssistantPage />);

    expect(screen.queryByRole('button', { name: buttonMatcher })).toBeNull();
  });

  it('clicking the button creates a handoff with consent: true and kind: service_case', () => {
    apiState.messages = [assistantMessage({ refused: true })];
    render(<AssistantPage />);

    fireEvent.click(screen.getByRole('button', { name: buttonMatcher }));

    expect(handoffMutate).toHaveBeenCalledTimes(1);
    const [payload] = handoffMutate.mock.calls[0];
    expect(payload.customerId).toBe('linda-walker');
    expect(payload.data).toMatchObject({
      kind: 'service_case',
      consent: true,
    });
    expect(typeof payload.data.question).toBe('string');
    expect((payload.data.question as string).length).toBeGreaterThan(0);
    // The handoff must be tied to the refused message so the server can
    // dedupe and the client can restore "Request sent" after a refresh.
    expect(payload.data.sourceMessageId).toBe('msg-1');
  });

  it("sends the customer's actual preceding question in the handoff, not generic text", () => {
    const realQuestion = 'Can I move my money out without losing my income rider?';
    apiState.messages = [
      { id: 'msg-u1', role: 'user', content: realQuestion, refused: false, citations: [], createdAt: new Date(Date.now() - 120_000).toISOString() },
      assistantMessage({ refused: true, content: "I can't answer that from your documents." }),
    ];
    render(<AssistantPage />);

    fireEvent.click(screen.getByRole('button', { name: buttonMatcher }));

    expect(handoffMutate).toHaveBeenCalledTimes(1);
    const [payload] = handoffMutate.mock.calls[0];
    // The brief must carry the customer's own words — verbatim.
    expect(payload.data.question).toBe(realQuestion);
    expect(payload.data.question).not.toBe(
      'I need human assistance following a bot conversation.',
    );
  });

  it('uses the NEAREST preceding user question when several exist', () => {
    apiState.messages = [
      { id: 'msg-u1', role: 'user', content: 'Old question about fees.', refused: false, citations: [], createdAt: new Date(Date.now() - 300_000).toISOString() },
      assistantMessage({ id: 'msg-a1', content: 'Answer about fees.' }),
      { id: 'msg-u2', role: 'user', content: 'What happens to my rider if I remarry?', refused: false, citations: [], createdAt: new Date(Date.now() - 120_000).toISOString() },
      assistantMessage({ id: 'msg-a2', refused: true }),
    ];
    render(<AssistantPage />);

    fireEvent.click(screen.getByRole('button', { name: buttonMatcher }));

    const [payload] = handoffMutate.mock.calls[0];
    expect(payload.data.question).toBe('What happens to my rider if I remarry?');
  });

  it('falls back to generic text only when NO user question precedes the refusal', () => {
    apiState.messages = [assistantMessage({ refused: true })];
    render(<AssistantPage />);

    fireEvent.click(screen.getByRole('button', { name: buttonMatcher }));

    const [payload] = handoffMutate.mock.calls[0];
    expect(payload.data.question).toBe(
      'I need human assistance following a bot conversation.',
    );
  });

  it("shows 'Request sent' after a refresh when the server already has a handoff for this message", () => {
    apiState.messages = [assistantMessage({ refused: true })];
    // Simulate a fresh page load where the persisted handoff already exists.
    apiState.handoffs = [{ id: 'hoff-1', sourceMessageId: 'msg-1' }];
    render(<AssistantPage />);

    const sentButton = screen.getByRole('button', { name: /request sent/i });
    expect((sentButton as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(sentButton);
    expect(handoffMutate).not.toHaveBeenCalled();
  });

  it('a persisted handoff for a DIFFERENT message leaves the button clickable', () => {
    apiState.messages = [assistantMessage({ refused: true })];
    apiState.handoffs = [{ id: 'hoff-2', sourceMessageId: 'msg-other' }];
    render(<AssistantPage />);

    expect(
      screen.getByRole('button', { name: buttonMatcher }),
    ).toBeTruthy();
  });

  it('a second click does not fire a second handoff mutation', () => {
    apiState.messages = [assistantMessage({ refused: true })];
    render(<AssistantPage />);

    const button = screen.getByRole('button', { name: buttonMatcher });
    fireEvent.click(button);
    // After a successful handoff the button is disabled and relabeled.
    const sentButton = screen.getByRole('button', { name: /request sent/i });
    expect((sentButton as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(sentButton);

    expect(handoffMutate).toHaveBeenCalledTimes(1);
  });

  it('shows a destructive error toast and keeps the button clickable when the handoff fails', () => {
    handoffOutcome = 'error';
    apiState.messages = [assistantMessage({ refused: true })];
    render(<AssistantPage />);

    fireEvent.click(screen.getByRole('button', { name: buttonMatcher }));

    expect(toastSpy).toHaveBeenCalledTimes(1);
    expect(toastSpy.mock.calls[0][0]).toMatchObject({
      variant: 'destructive',
    });

    // Button stays in its clickable "Connect me to a person" state for retry.
    const button = screen.getByRole('button', { name: buttonMatcher });
    expect((button as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(button);
    expect(handoffMutate).toHaveBeenCalledTimes(2);
  });
});
