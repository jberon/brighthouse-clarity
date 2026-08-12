import { useState, useRef, useEffect } from 'react';
import { useListConversations, useCreateConversation, useGetConversation, getGetConversationQueryKey, useSendMessage, useCreateHandoff, useListHandoffs, getListHandoffsQueryKey, ChatMessage, SourceRef } from '@workspace/api-client-react';
import { useAppStore, CUSTOMER_ID } from '@/lib/store';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Bot, User, Send, FileText, Phone, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'wouter';
import { useToast } from '@/hooks/use-toast';

export default function AssistantPage() {
  const { activePersonaId } = useAppStore();
  const { data: conversations, isLoading: listLoading } = useListConversations(CUSTOMER_ID);
  const createConv = useCreateConversation();
  const [activeConvId, setActiveConvId] = useState<string | null>(null);

  // Auto-load or create conversation
  useEffect(() => {
    if (!listLoading && conversations) {
      if (conversations.length > 0 && !activeConvId) {
        setActiveConvId(conversations[0].id);
      } else if (conversations.length === 0 && !createConv.isPending && !activeConvId) {
        createConv.mutate({ customerId: CUSTOMER_ID, data: {} }, {
          onSuccess: (data) => setActiveConvId(data.id)
        });
      }
    }
  }, [listLoading, conversations, activeConvId, activePersonaId, createConv]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 md:py-12 pb-24 h-[calc(100vh-80px)] supports-[height:100dvh]:h-[calc(100dvh-80px)] flex flex-col">
      <div className="mb-6 shrink-0">
        <h1 className="text-2xl md:text-3xl font-serif mb-2">Document Assistant</h1>
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-info/10 text-info border border-info/20 px-3 py-2 rounded-md inline-flex">
          <ShieldCheck className="w-4 h-4" />
          <span>Answers come <strong>only</strong> from your verified contract documents, with exact citations.</span>
        </div>
      </div>

      <Card className="flex-1 overflow-hidden flex flex-col bg-white shadow-md border-border/60">
        {activeConvId ? (
          <ChatInterface convId={activeConvId} />
        ) : (
          <div className="flex-1 flex items-center justify-center p-8">
            <Skeleton className="w-12 h-12 rounded-full mb-4" />
            <Skeleton className="h-6 w-48" />
          </div>
        )}
      </Card>
    </div>
  );
}

function ChatInterface({ convId }: { convId: string }) {
  const { activePersonaId, simplifyPage } = useAppStore();
  const { data: conv, isLoading } = useGetConversation(convId, { query: { queryKey: getGetConversationQueryKey(convId), refetchInterval: 5000 }}); // simple polling for demo
  const sendMsg = useSendMessage();
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conv?.messages]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || sendMsg.isPending) return;
    
    const userText = input;
    setInput('');
    
    sendMsg.mutate({
      conversationId: convId,
      data: { content: userText, simplify: simplifyPage }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['getConversation'] });
      }
    });
  };

  if (isLoading || !conv) {
    return <div className="p-8 space-y-8"><Skeleton className="h-24 w-3/4" /><Skeleton className="h-24 w-3/4 ml-auto" /></div>;
  }

  return (
    <>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-8 bg-slate-50/50">
        {conv.messages.map((msg, i) => {
          // The user question that led to this assistant reply: the nearest
          // preceding user message. Used so a refusal handoff carries the
          // customer's actual question, not generic text.
          const precedingUser = conv.messages
            .slice(0, i)
            .reverse()
            .find((m) => m.role === 'user');
          return (
            <MessageBubble
              key={msg.id}
              message={msg}
              precedingQuestion={precedingUser?.content ?? null}
              onReveal={scrollToBottom}
            />
          );
        })}
        {sendMsg.isPending && (
          <div className="flex gap-4 animate-pulse">
            <div className="w-8 h-8 rounded-full bg-secondary/20 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-secondary" />
            </div>
            <div className="bg-white border rounded-2xl rounded-tl-none p-4 shadow-sm inline-block min-w-[100px]">
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-muted-foreground/30 animate-bounce"></div>
                <div className="w-2 h-2 rounded-full bg-muted-foreground/30 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-muted-foreground/30 animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <div className="p-4 bg-white border-t">
        <form onSubmit={handleSend} className="relative flex items-center">
          <Input 
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask a question about your contract..."
            className="pr-12 py-6 text-base rounded-full bg-muted/30 border-muted-foreground/20 focus-visible:ring-secondary/30"
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={!input.trim() || sendMsg.isPending}
            className="absolute right-1.5 rounded-full w-9 h-9 bg-secondary hover:bg-secondary/90 text-white transition-all"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </>
  );
}

function MessageBubble({ message, precedingQuestion, onReveal }: { message: ChatMessage; precedingQuestion?: string | null; onReveal?: () => void }) {
  const isUser = message.role === 'user';
  const { activePersonaId } = useAppStore();
  const createHandoff = useCreateHandoff();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  // Persisted "Request sent" state: a handoff created from this exact message
  // survives page refreshes because the server records its sourceMessageId.
  const { data: handoffs } = useListHandoffs(CUSTOMER_ID, {
    query: { queryKey: getListHandoffsQueryKey(CUSTOMER_ID), enabled: !isUser && message.refused === true },
  });
  // Local state locks the button instantly on success; the server-derived
  // check keeps it locked after a refresh (and across the refetch gap).
  const [justSent, setJustSent] = useState(false);
  // Optional personal note sent along with the handoff (quoted in the brief).
  const [handoffNote, setHandoffNote] = useState('');
  const handoffSent = justSent || !!handoffs?.some((h) => h.sourceMessageId === message.id);
  // Echo the customer's note back in the confirmation. Server data covers
  // page refreshes; the local field covers the instant after sending.
  const sentNote =
    (handoffs?.find((h) => h.sourceMessageId === message.id)?.extraNote ??
      (justSent ? handoffNote.trim() : '')) || '';

  // Reveal brand-new assistant answers progressively. The answer is fully
  // validated, cited, and audited server-side before it ever reaches the
  // client — this is purely presentation. Refusals stay instant, and
  // history renders complete.
  const [animate] = useState(() => {
    if (message.role !== 'assistant' || message.refused) return false;
    const age = Date.now() - Date.parse(message.createdAt);
    // Invalid timestamps (NaN) and clock skew (negative age) render instantly.
    return age >= 0 && age < 10_000;
  });
  const [visibleChars, setVisibleChars] = useState(
    animate ? 0 : message.content.length,
  );
  const revealDone = visibleChars >= message.content.length;

  useEffect(() => {
    if (!animate || revealDone) return;
    const step = Math.max(2, Math.ceil(message.content.length / 90));
    const timer = window.setInterval(() => {
      setVisibleChars((n) => Math.min(message.content.length, n + step));
      onReveal?.();
    }, 24);
    return () => window.clearInterval(timer);
  }, [animate, revealDone, message.content.length, onReveal]);

  const handleHandoff = () => {
    if (createHandoff.isPending || handoffSent) return;
    createHandoff.mutate({
      customerId: CUSTOMER_ID,
      data: {
        question: precedingQuestion?.trim() || "I need human assistance following a bot conversation.",
        kind: "service_case",
        consent: true,
        extraNote: handoffNote.trim() || undefined,
        sourceMessageId: message.id
      }
    }, {
      onSuccess: () => {
        setJustSent(true);
        queryClient.invalidateQueries({ queryKey: getListHandoffsQueryKey(CUSTOMER_ID) });
        toast({
          title: "Handoff complete",
          description: "Your conversation context has been sent to our team. A representative will review it before calling."
        });
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Couldn't reach our team",
          description: "Something went wrong sending your request. Please try again."
        });
      }
    });
  };

  return (
    <div className={`flex gap-3 sm:gap-4 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isUser ? 'bg-primary text-primary-foreground' : 'bg-secondary/10 text-secondary border border-secondary/20'}`}>
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>
      
      <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[85%] min-w-0`}>
        <div className={`p-4 sm:p-5 text-[15px] leading-relaxed shadow-sm break-words min-w-0 ${
          isUser 
            ? 'bg-primary text-primary-foreground rounded-2xl rounded-tr-none' 
            : message.refused 
              ? 'bg-white border-2 border-warning/50 rounded-2xl rounded-tl-none' 
              : 'bg-white border border-border/60 rounded-2xl rounded-tl-none'
        }`}>
          {animate && !revealDone ? (
            <>
              {message.content.slice(0, visibleChars)}
              <span className="inline-block w-[2px] h-[1em] align-middle bg-secondary/70 animate-pulse ml-0.5" />
            </>
          ) : (
            message.content
          )}
          
          {!isUser && message.refused && (
            <div className="mt-4 pt-4 border-t border-warning/20">
              {!handoffSent && (
                <Input
                  value={handoffNote}
                  onChange={(e) => setHandoffNote(e.target.value)}
                  maxLength={280}
                  placeholder="Optional: add a note in your own words…"
                  className="mb-2 text-sm bg-white border-warning/30 focus-visible:ring-warning/30"
                  disabled={createHandoff.isPending}
                />
              )}
              <Button
                variant="outline"
                className="w-full bg-white border-warning/30 hover:bg-warning/5"
                onClick={handleHandoff}
                disabled={createHandoff.isPending || handoffSent}
              >
                <Phone className="w-4 h-4 mr-2" />
                {handoffSent ? 'Request sent' : createHandoff.isPending ? 'Connecting…' : 'Connect me to a person'}
              </Button>
              {handoffSent ? (
                <p className="text-xs text-muted-foreground text-center mt-2" data-testid="text-handoff-confirmation">
                  Our team received your question{sentNote ? <> and your note “<span className="italic">{sentNote}</span>”</> : null}. A representative will review everything before calling you.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground text-center mt-2">You won't have to explain your situation again.</p>
              )}
            </div>
          )}

          {!isUser && revealDone && message.citations.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {message.citations.map((cite, i) => (
                <Link 
                  key={i} 
                  href={`/documents?doc=${cite.documentId}&sec=${cite.sectionId}`}
                  className="inline-flex items-center gap-1.5 max-w-full break-words bg-muted hover:bg-muted/80 text-foreground px-2.5 py-1 rounded text-xs font-medium border transition-colors"
                >
                  <FileText className="w-3 h-3 shrink-0 text-secondary" />
                  {cite.documentTitle} {cite.sectionTitle ? `- ${cite.sectionTitle}` : ''}
                </Link>
              ))}
            </div>
          )}

          {!isUser && revealDone && message.nextAction && (
             <div className="mt-4 pt-4 border-t border-border/50">
               <Link href={message.nextAction.target} className="inline-flex items-center text-sm font-medium text-secondary hover:underline">
                 {message.nextAction.label} <ArrowRight className="w-3 h-3 ml-1" />
               </Link>
             </div>
          )}
        </div>
        
        {/* Only the "Grounded" label is uppercase — the confidence note is a
            full sentence and must keep its natural casing. */}
        {!isUser && revealDone && message.confidence && !message.refused && (
          <span className="text-xs text-muted-foreground mt-2 ml-2 font-medium flex items-center">
            <ShieldCheck className="w-3 h-3 mr-1 opacity-70 shrink-0" />
            <span><span className="uppercase tracking-wider">Grounded</span> • Confidence: {message.confidence}</span>
          </span>
        )}
      </div>
    </div>
  );
}
