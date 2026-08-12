import { useGetAdvisorClient, useCreateClientExplanation, useShareClientExplanation } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useParams, Link } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ArrowLeft, BrainCircuit, FileText, CheckCircle2, ChevronRight, Copy, ShieldCheck, BookOpen, Send, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAppStore, ADVISOR_ID, CUSTOMER_ID } from '@/lib/store';
import { useState } from 'react';
import type { ClientExplanation } from '@workspace/api-client-react';

export default function AdvisorClientPage() {
  const { id } = useParams<{ id: string }>();
  const { activePersonaId } = useAppStore();
  const { data: detail, isLoading } = useGetAdvisorClient(ADVISOR_ID, id || '');
  const generateExplanation = useCreateClientExplanation();
  const shareExplanation = useShareClientExplanation();
  const queryClient = useQueryClient();
  const [explanation, setExplanation] = useState<ClientExplanation | null>(null);
  const [view, setView] = useState<'explainer' | 'email' | 'agenda'>('explainer');
  const [shareOpen, setShareOpen] = useState(false);
  const { toast } = useToast();

  if (isLoading) return <div className="p-8">Loading client...</div>;
  if (!detail) return <div className="p-8">Client not found</div>;

  const firstName = detail.client.name.split(' ')[0];
  const audienceNote = `Client age ${detail.client.age}, product ${detail.client.product}`;
  // Only Linda has a digital Clarity experience in this demo — in-app share
  // is hidden for book-only clients (copy-to-clipboard still works).
  const canShare = id === CUSTOMER_ID;

  const handleGenerate = (topic: string) => {
    generateExplanation.mutate({
      advisorId: ADVISOR_ID,
      customerId: id || '',
      data: { topic, audienceNote }
    }, {
      onSuccess: (res) => {
        setExplanation(res);
        setView('explainer');
        toast({ title: "Explanation generated", description: "Ready for your review." });
      }
    });
  };

  const handleShare = () => {
    if (!explanation) return;
    shareExplanation.mutate({
      advisorId: ADVISOR_ID,
      customerId: id || '',
      data: { topic: explanation.topic, audienceNote }
    }, {
      onSuccess: () => {
        setShareOpen(false);
        toast({
          title: `Shared with ${firstName}`,
          description: "It's the top item on the client's Today page — you'll see a read receipt here after the first open.",
        });
        queryClient.invalidateQueries();
      }
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 bg-slate-50 min-h-screen">
      <div className="mb-6">
        <Button variant="ghost" asChild className="-ml-4 text-muted-foreground mb-2">
          <Link href="/advisor"><ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard</Link>
        </Button>
        <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-serif mb-1">{detail.client.name}</h1>
            <p className="text-muted-foreground flex flex-wrap items-center gap-2 md:gap-3 text-sm md:text-base">
              <span className="break-words min-w-0">{detail.client.product}</span>
              <span className="w-1 h-1 rounded-full bg-border shrink-0"></span>
              <span className="whitespace-nowrap">Age {detail.client.age}</span>
            </p>
          </div>
          <div className="text-left md:text-right">
            <div className="text-2xl md:text-3xl font-serif">{detail.client.contractValue}</div>
            <div className="text-xs md:text-sm text-secondary font-medium uppercase tracking-wider">{detail.client.status}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Col */}
        {/* min-w-0 stops intrinsic content width from widening the column past the viewport (Shell clips the overflow, which cut off the narrative text on phones) */}
        <div className="lg:col-span-2 space-y-8 min-w-0">
          
          <Card className="border-secondary/20 shadow-sm overflow-hidden bg-white">
            <CardHeader className="bg-secondary/5 border-b pb-4">
              <CardTitle className="text-lg font-serif">Strategy & Narrative</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <p className="text-foreground leading-relaxed mb-6">{detail.strategyNarrative}</p>
              <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
                {detail.contractFacts.map((fact, i) => (
                  <div key={i} className="bg-muted/30 p-3 rounded border">
                    <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{fact.label}</div>
                    <div className="font-medium font-mono text-sm break-words">{fact.value}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-serif flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-secondary" />
                Explanation Generator
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">Generate plain-language, compliant explanations based on the client's actual contract rules.</p>
              <div className="flex flex-wrap gap-2">
                {detail.suggestedTopics.map(topic => (
                  <Button 
                    key={topic} 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleGenerate(topic)}
                    disabled={generateExplanation.isPending}
                    className="max-w-full h-auto min-h-8 whitespace-normal break-words text-left justify-start"
                  >
                    Explain: {topic}
                  </Button>
                ))}
              </div>

              {generateExplanation.isPending && (
                <div className="mt-4 p-4 border rounded-lg bg-muted/20 animate-pulse space-y-3">
                  <div className="h-4 bg-muted w-1/3 rounded"></div>
                  <div className="h-4 bg-muted w-full rounded"></div>
                  <div className="h-4 bg-muted w-5/6 rounded"></div>
                </div>
              )}

              {explanation && !generateExplanation.isPending && (
                <div className="mt-6 border rounded-lg bg-white overflow-hidden shadow-sm animate-in fade-in">
                  <div className="bg-muted px-4 py-2 border-b flex flex-col sm:flex-row sm:justify-between items-start sm:items-center gap-3">
                    <div className="flex flex-wrap gap-1">
                      {([
                        ['explainer', 'Shareable Explainer'],
                        ['email', 'Email Draft'],
                        ['agenda', 'Meeting Agenda'],
                      ] as const).map(([key, label]) => (
                        <Button
                          key={key}
                          variant={view === key ? 'secondary' : 'ghost'}
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => setView(key)}
                        >
                          {label}
                        </Button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                      <Button variant="ghost" size="sm" className="h-8" onClick={() => {
                      const text = view === 'email'
                        ? explanation.emailDraft
                        : view === 'agenda'
                          ? explanation.meetingAgenda.map((a, i) => `${i + 1}. ${a}`).join('\n')
                          : [
                              explanation.shareableTitle,
                              '',
                              explanation.onePageSummary,
                              '',
                              `Prepared for you by ${explanation.preparedBy.name}, ${explanation.preparedBy.roleLabel} — ${explanation.preparedBy.firm} — ${explanation.preparedBy.phone}`,
                              '',
                              'Important information:',
                              ...explanation.disclosures.map(d => `• ${d}`),
                              '',
                              'Sources: ' + explanation.sources.map(s => `${s.documentTitle} — ${s.sectionTitle}`).filter(Boolean).join('; '),
                            ].join('\n');
                      navigator.clipboard.writeText(text);
                      toast({ title: "Copied to clipboard" });
                    }}>
                      <Copy className="w-3 h-3 mr-1" /> Copy
                    </Button>
                    {canShare && (
                      <Button
                        size="sm"
                        className="h-8"
                        onClick={() => setShareOpen(true)}
                        disabled={shareExplanation.isPending}
                        data-testid="button-share-explainer"
                      >
                        <Send className="w-3 h-3 mr-1" /> Share with {firstName}
                      </Button>
                    )}
                    </div>
                  </div>

                  {view === 'explainer' && (
                    <div className="p-5">
                      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">One-page client explainer</div>
                      <h3 className="font-serif text-lg mb-3">{explanation.shareableTitle}</h3>
                      <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap mb-4">{explanation.onePageSummary}</p>
                      <div className="border rounded p-3 bg-muted/20 text-sm mb-4">
                        <div className="font-medium">{explanation.preparedBy.name}</div>
                        <div className="text-muted-foreground text-xs break-words">{explanation.preparedBy.roleLabel} • {explanation.preparedBy.firm} • {explanation.preparedBy.phone}</div>
                      </div>
                      <div className="mb-4">
                      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 flex flex-wrap items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> Important information (attached to every share)
                      </div>
                        <ul className="text-xs text-muted-foreground space-y-2 sm:space-y-1">
                          {explanation.disclosures.map((d, i) => (
                            <li key={i} className="flex gap-1.5"><span className="shrink-0">•</span><span>{d}</span></li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 shrink-0" /> Grounded in
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {explanation.sources.map((s, i) => (
                            <Badge key={i} variant="outline" className="text-xs font-normal break-words h-auto text-left whitespace-normal py-1">{s.documentTitle} — {s.sectionTitle}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {view === 'email' && (
                    <div className="p-4 text-sm whitespace-pre-wrap font-sans text-foreground">
                      {explanation.emailDraft}
                    </div>
                  )}

                  {view === 'agenda' && (
                    <div className="p-5">
                      <ol className="text-sm space-y-2 list-decimal list-inside text-foreground">
                        {explanation.meetingAgenda.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ol>
                    </div>
                  )}

                  <div className="px-4 py-3 border-t bg-amber-50/60 text-xs text-amber-900 flex gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    {explanation.approvalNote}
                  </div>
                </div>
              )}

              <AlertDialog open={shareOpen} onOpenChange={setShareOpen}>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Share this explainer with {detail.client.name}?</AlertDialogTitle>
                    <AlertDialogDescription asChild>
                      <div className="space-y-2 text-sm">
                        <p>
                          Exactly what you previewed — content, your byline, sources, and all
                          required disclosures — appears as the top item on {firstName}'s Today page.
                        </p>
                        <p>
                          The first time {firstName} opens it, a read receipt shows up on your
                          dashboard and in Live Client Activity.
                        </p>
                        <p className="text-muted-foreground">
                          Nothing is emailed or texted — this is the in-app share only, and it is
                          recorded in the governance audit log.
                        </p>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Not yet</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={(e) => { e.preventDefault(); handleShare(); }}
                      disabled={shareExplanation.isPending}
                      data-testid="button-confirm-share"
                    >
                      {shareExplanation.isPending ? 'Sharing...' : 'Share now'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>

        </div>

        {/* Right Col */}
        <div className="space-y-8 min-w-0">

          {detail.sharedExplainers.length > 0 && (
            <Card className="shadow-sm border-l-4 border-l-secondary">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-serif">Sent to Client</CardTitle>
              </CardHeader>
              <div className="divide-y border-t">
                {detail.sharedExplainers.map((sx) => (
                  <div key={sx.id} className="p-4" data-testid={`status-explainer-${sx.id}`}>
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 sm:gap-2 mb-1">
                      <span className="font-medium text-sm break-words">{sx.title}</span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap sm:shrink-0">{sx.sharedAtLabel}</span>
                    </div>
                    {sx.read ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium">
                        <Eye className="w-3 h-3" /> Read {sx.firstReadLabel}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground italic">Not opened yet</span>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-serif">Shared Scenarios</CardTitle>
            </CardHeader>
            <div className="divide-y border-t">
              {detail.scenarioHistory.filter(s => s.shared).map((s, i) => (
                <div key={i} className="p-4 hover:bg-muted/20 break-inside-avoid">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 sm:gap-2 mb-1">
                    <span className="font-medium text-sm break-words">{s.title}</span>
                    <span className="text-xs text-muted-foreground sm:shrink-0">{s.date}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{s.headline}</p>
                </div>
              ))}
              {detail.scenarioHistory.filter(s => s.shared).length === 0 && (
                <div className="p-4 text-sm text-muted-foreground italic">No shared scenarios.</div>
              )}
            </div>
          </Card>

          <Card className="shadow-sm border-l-4 border-l-warning">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-serif">Meeting Prep Brief</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Talking Points</h4>
                  <ul className="text-sm space-y-2">
                    {detail.meetingBrief.talkingPoints.map((tp, i) => (
                      <li key={i} className="flex gap-2">
                        <ChevronRight className="w-4 h-4 text-secondary shrink-0" />
                        <span className="text-foreground">{tp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
