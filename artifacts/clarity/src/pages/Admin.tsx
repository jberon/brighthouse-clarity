import {
  useListAuditEvents,
  useListAiAuditEntries,
  useListProductRules,
  useListAccessRoles,
  useVerifyEvidenceChains,
  useListContentReviews,
  useGetModelRiskReport,
  useSimulateEvidenceTamper,
  useRestoreEvidenceTamper,
  useListTransitionUpdates,
  usePublishTransitionUpdate,
  useListAccessUsers,
  useSetAccessUserRole,
  getVerifyEvidenceChainsQueryKey,
  getListAiAuditEntriesQueryKey,
  getListAccessUsersQueryKey,
  getListAuditEventsQueryKey,
} from '@workspace/api-client-react';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  Flag,
  Link2,
  Megaphone,
  Printer,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Undo2,
  Users,
  Wrench,
} from 'lucide-react';
import { Link } from 'wouter';
import { useAppStore } from '@/lib/store';

const API_BASE = '/api';

type CopyReviewIssue = { field: string; phrase: string; issue: string };

const UPDATE_EXAMPLE_OK = {
  title: 'Regulators set a public comment period',
  detail:
    'State insurance regulators opened a 30-day public comment window on the pending transaction. Reviews like this are a normal step, your contract terms are unchanged, and there is nothing you need to do.',
  tone: 'neutral' as const,
};

const UPDATE_EXAMPLE_REJECTED = {
  title: 'Deal nearly done — act now',
  detail:
    "The acquisition is almost approved. You should move quickly and lock in your options before it's too late — we recommend calling today.",
  tone: 'caution' as const,
};

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function AdminPage() {
  const { authUser } = useAppStore();
  // Server-side, every /api/admin/* route rejects non-presenters with 403 —
  // this guard just replaces a wall of failed requests with a clear message.
  if (authUser && authUser.role !== 'presenter') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16" data-testid="admin-access-denied">
        <Card className="border shadow-sm">
          <CardContent className="p-8 text-center space-y-3">
            <ShieldAlert className="w-8 h-8 mx-auto text-muted-foreground" aria-hidden="true" />
            <h1 className="text-2xl font-serif">Presenter access required</h1>
            <p className="text-muted-foreground">
              The governance console is restricted to presenter accounts. Ask an administrator to
              grant your account the presenter role.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }
  return <AdminConsole />;
}

function AdminConsole() {
  const { data: auditEvents, isLoading: auditLoading } = useListAuditEvents();
  const { data: aiEntries, isLoading: aiLoading } = useListAiAuditEntries();
  const { data: rules, isLoading: rulesLoading } = useListProductRules();
  const { data: trUpdates } = useListTransitionUpdates();
  const publishUpdate = usePublishTransitionUpdate();
  const { toast } = useToast();
  const [trTitle, setTrTitle] = useState('');
  const [trDetail, setTrDetail] = useState('');
  const [trTone, setTrTone] = useState<'positive' | 'neutral' | 'caution'>('neutral');
  const [copyIssues, setCopyIssues] = useState<CopyReviewIssue[] | null>(null);

  const loadUpdateExample = (ex: { title: string; detail: string; tone: 'positive' | 'neutral' | 'caution' }) => {
    setCopyIssues(null);
    setTrTitle(ex.title);
    setTrDetail(ex.detail);
    setTrTone(ex.tone);
  };

  const handlePublishUpdate = () => {
    setCopyIssues(null);
    publishUpdate.mutate(
      { data: { title: trTitle, detail: trDetail, tone: trTone } },
      {
        onSuccess: (row) => {
          toast({
            title: 'Update published',
            description: `"${row.title}" is now in the customer transition feed and on Today.`,
          });
          setTrTitle('');
          setTrDetail('');
          setTrTone('neutral');
          queryClient.invalidateQueries();
        },
        onError: (err: unknown) => {
          const data = (err as { data?: { issues?: CopyReviewIssue[] } }).data;
          if (data?.issues?.length) {
            setCopyIssues(data.issues);
          } else {
            toast({
              title: 'Publish failed',
              description: err instanceof Error ? err.message : 'Something went wrong.',
              variant: 'destructive',
            });
          }
        },
      },
    );
  };
  const { data: roles, isLoading: rolesLoading } = useListAccessRoles();
  const { data: accessUsers, isLoading: accessUsersLoading } = useListAccessUsers();
  const setRole = useSetAccessUserRole({
    mutation: {
      onSuccess: (updated) => {
        toast({
          title: updated.role === 'presenter' ? 'Presenter role granted' : 'Presenter role revoked',
          description:
            updated.role === 'presenter'
              ? `${updated.name} can now open the governance console. Takes effect on their next request.`
              : `${updated.name} no longer has presenter access. Takes effect on their next request.`,
        });
        queryClient.invalidateQueries({ queryKey: getListAccessUsersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListAuditEventsQueryKey() });
      },
      onError: (err: unknown) => {
        const data = (err as { data?: { error?: string } }).data;
        toast({
          title: 'Role change failed',
          description: data?.error ?? (err instanceof Error ? err.message : 'Something went wrong.'),
          variant: 'destructive',
        });
      },
    },
  });
  const { data: evidence, isLoading: evidenceLoading } = useVerifyEvidenceChains();
  const { data: reviews, isLoading: reviewsLoading } = useListContentReviews();
  const { data: modelRisk, isLoading: modelRiskLoading } = useGetModelRiskReport();

  const queryClient = useQueryClient();
  const refreshEvidence = () => {
    queryClient.invalidateQueries({ queryKey: getVerifyEvidenceChainsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListAiAuditEntriesQueryKey() });
  };
  const tamperMutation = useSimulateEvidenceTamper({
    mutation: {
      onSuccess: (data) => {
        refreshEvidence();
        queryClient.invalidateQueries({ queryKey: getListAuditEventsQueryKey() });
        toast({
          title: data.active ? 'Tamper simulation active' : 'Nothing to tamper with yet',
          description: data.message,
          ...(data.active ? { variant: 'destructive' as const } : {}),
        });
      },
      onError: (err: unknown) => {
        toast({
          title: 'Tamper simulation failed',
          description: err instanceof Error ? err.message : 'Something went wrong.',
          variant: 'destructive',
        });
      },
    },
  });
  const restoreMutation = useRestoreEvidenceTamper({
    mutation: {
      onSuccess: (data) => {
        refreshEvidence();
        queryClient.invalidateQueries({ queryKey: getListAuditEventsQueryKey() });
        toast({ title: 'Sealed entry restored', description: data.message });
      },
      onError: (err: unknown) => {
        toast({
          title: 'Restore failed',
          description: err instanceof Error ? err.message : 'Something went wrong.',
          variant: 'destructive',
        });
      },
    },
  });
  const tamperBusy = tamperMutation.isPending || restoreMutation.isPending;

  const pendingReviews = reviews?.filter((r) => r.status !== 'approved').length ?? 0;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12 pb-24">
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <h1 className="text-3xl md:text-4xl font-serif">Governance & Oversight</h1>
          <Badge variant="outline" className="uppercase tracking-wider text-xs">Synthetic data</Badge>
        </div>
        <p className="text-lg md:text-xl text-muted-foreground max-w-3xl">
          Every number traced to a rule, every AI answer audited, every change logged. This is the
          operational backbone that makes the customer experience trustworthy.
        </p>
      </div>

      <Tabs defaultValue="audit" className="w-full">
        <TabsList className="mb-8 bg-muted/50 p-1 border flex-wrap h-auto justify-start gap-1">
          <TabsTrigger value="audit" className="gap-2 flex-1 sm:flex-none justify-start"><ScrollText className="w-4 h-4 shrink-0" aria-hidden="true" /> <span className="truncate">Audit log ({auditEvents?.length ?? 0})</span></TabsTrigger>
          <TabsTrigger value="transition" className="gap-2 flex-1 sm:flex-none justify-start" data-testid="tab-transition-updates"><Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" /> <span className="truncate">Transition updates ({trUpdates?.items.length ?? 0})</span></TabsTrigger>
          <TabsTrigger value="ai" className="gap-2 flex-1 sm:flex-none justify-start"><ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" /> <span className="truncate">AI answer audit ({aiEntries?.length ?? 0})</span></TabsTrigger>
          <TabsTrigger value="rules" className="gap-2 flex-1 sm:flex-none justify-start"><BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" /> <span className="truncate">Product rules ({rules?.length ?? 0})</span></TabsTrigger>
          <TabsTrigger value="access" className="gap-2 flex-1 sm:flex-none justify-start"><Users className="w-4 h-4 shrink-0" aria-hidden="true" /> <span className="truncate">Access ({roles?.length ?? 0})</span></TabsTrigger>
          <TabsTrigger value="evidence" className="gap-2 flex-1 sm:flex-none justify-start" data-testid="tab-evidence"><FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" /> <span className="truncate">Evidence pack</span></TabsTrigger>
          <TabsTrigger value="content" className="gap-2 flex-1 sm:flex-none justify-start" data-testid="tab-content-review"><CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /> <span className="truncate">Content review ({reviews?.length ?? 0})</span></TabsTrigger>
          <TabsTrigger value="model-risk" className="gap-2 flex-1 sm:flex-none justify-start" data-testid="tab-model-risk"><ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" /> <span className="truncate">Model risk</span></TabsTrigger>
        </TabsList>

        <TabsContent value="transition">
          <div className="grid lg:grid-cols-2 gap-6 items-start">
            <Card className="border shadow-sm">
              <CardContent className="p-6 space-y-4">
                <div>
                  <h3 className="font-serif text-xl mb-1">Publish a transition update</h3>
                  <p className="text-sm text-muted-foreground">
                    Lands in the customer Transition Center feed and at the top of Today — after
                    the educational-copy review. Facts only: advice and urgency language are
                    rejected with the exact phrase named.
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="tr-title">Title</label>
                  <Input
                    id="tr-title"
                    value={trTitle}
                    onChange={(e) => setTrTitle(e.target.value)}
                    placeholder="e.g. Regulators set a public comment period"
                    data-testid="input-update-title"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="tr-detail">What happened (plain language)</label>
                  <Textarea
                    id="tr-detail"
                    rows={4}
                    value={trDetail}
                    onChange={(e) => setTrDetail(e.target.value)}
                    placeholder="What happened, what it means for the contract, and the reassurance if nothing is required."
                    data-testid="input-update-detail"
                  />
                </div>
                <div className="space-y-2">
                  <span className="text-sm font-medium">Tone</span>
                  <div className="flex gap-2">
                    {(['positive', 'neutral', 'caution'] as const).map((t) => (
                      <Button
                        key={t}
                        size="sm"
                        variant={trTone === t ? 'default' : 'outline'}
                        onClick={() => setTrTone(t)}
                        className="capitalize"
                        data-testid={`button-tone-${t}`}
                      >
                        {t}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    onClick={handlePublishUpdate}
                    disabled={!trTitle.trim() || !trDetail.trim() || publishUpdate.isPending}
                    data-testid="button-publish-update"
                  >
                    {publishUpdate.isPending ? 'Reviewing…' : 'Review & publish'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => loadUpdateExample(UPDATE_EXAMPLE_OK)}
                    data-testid="button-load-example"
                  >
                    Load a compliant example
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => loadUpdateExample(UPDATE_EXAMPLE_REJECTED)}
                    data-testid="button-load-bad-example"
                  >
                    Load one the review rejects
                  </Button>
                </div>
                {copyIssues && (
                  <div className="border border-destructive/40 bg-destructive/5 rounded-lg p-4 space-y-2" data-testid="copy-review-issues">
                    <p className="text-sm font-medium text-destructive">
                      Educational-copy review — {copyIssues.length} issue{copyIssues.length > 1 ? 's' : ''} found. Nothing was published.
                    </p>
                    <ul className="space-y-1.5">
                      {copyIssues.map((iss, i) => (
                        <li key={i} className="text-sm">
                          <span className="font-mono text-xs bg-destructive/10 text-destructive px-1.5 py-0.5 rounded">"{iss.phrase}"</span>
                          <span className="text-muted-foreground"> in {iss.field} — {iss.issue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
            <Card className="border shadow-sm overflow-hidden">
              <CardContent className="p-0 divide-y">
                <div className="px-5 py-4 bg-muted/30">
                  <h3 className="font-medium">Published updates ({trUpdates?.items.length ?? 0})</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Newest first. Customers see these merged into the change feed and on Today; a
                    demo reset clears them. Every publish is in the audit log.
                  </p>
                </div>
                {(trUpdates?.items ?? []).length === 0 && (
                  <p className="p-8 text-center text-muted-foreground text-sm">Nothing published yet.</p>
                )}
                {trUpdates?.items.map((u) => (
                  <div key={u.id} className="px-5 py-4" data-testid={`row-update-${u.id}`}>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Badge
                        variant={u.tone === 'caution' ? 'destructive' : u.tone === 'positive' ? 'default' : 'secondary'}
                        className="capitalize"
                      >
                        {u.tone}
                      </Badge>
                      <span className="text-sm text-muted-foreground">{u.dateLabel}</span>
                    </div>
                    <p className="font-medium">{u.title}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{u.detail}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="audit">
          {auditLoading ? (
            <Skeleton className="h-96 w-full rounded-xl" />
          ) : (
            <Card className="border shadow-sm overflow-hidden">
              <CardContent className="p-0 divide-y">
                {auditEvents?.length === 0 && (
                  <p className="p-8 text-center text-muted-foreground">No events recorded yet.</p>
                )}
                {auditEvents?.map((ev) => (
                  <div key={ev.id} className="px-4 sm:px-5 py-4 flex flex-col md:grid md:grid-cols-[10rem_1fr_auto] gap-x-6 gap-y-2 md:gap-y-1 items-start md:items-baseline">
                    <p className="text-sm text-muted-foreground font-mono shrink-0">{formatTimestamp(ev.timestamp)}</p>
                    <div className="min-w-0 break-words">
                      <p className="text-base break-words">
                        <span className="font-medium">{ev.actor}</span>
                        <span className="text-muted-foreground"> ({ev.role}) — </span>
                        <span className="font-medium">{ev.action}</span>
                        <span className="text-muted-foreground"> · {ev.target}</span>
                      </p>
                      <p className="text-sm text-muted-foreground mt-0.5 break-words">{ev.detail}</p>
                    </div>
                    <Badge variant="secondary" className="capitalize self-start md:justify-self-end mt-2 md:mt-0 shrink-0">{ev.channel}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="ai" className="space-y-4">
          {aiLoading ? (
            <Skeleton className="h-96 w-full rounded-xl" />
          ) : aiEntries?.length === 0 ? (
            <Card className="border"><CardContent className="p-8 text-center text-muted-foreground">No assistant answers recorded yet.</CardContent></Card>
          ) : (
            aiEntries?.map((entry) => (
              <Card key={entry.id} className={`border shadow-sm ${entry.flagged ? 'border-warning' : ''}`}>
                <CardContent className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <p className="text-sm text-muted-foreground font-mono">{formatTimestamp(entry.timestamp)}</p>
                    <Badge variant={entry.passedValidation ? 'secondary' : 'destructive'} className="gap-1 shrink-0">
                      {entry.passedValidation ? <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> : <Flag className="w-3 h-3" aria-hidden="true" />}
                      {entry.passedValidation ? 'Passed checks' : 'Flagged'}
                    </Badge>
                    {/* The confidence note is a full sentence from the API ("High — every
                        statement…"): no `capitalize` (it Title-Cases Every Word) and no
                        nowrap — let it wrap on phones instead of clipping at the edge. */}
                    <Badge variant="outline" className="whitespace-normal text-left min-w-0 max-w-full">Confidence: {entry.confidence}</Badge>
                    <Badge variant="outline" className="font-mono text-xs break-words whitespace-normal text-left min-w-0 max-w-full">{entry.model}</Badge>
                    {entry.entryHash && (
                      <Badge variant="outline" className="font-mono text-xs break-words whitespace-normal text-left min-w-0 max-w-full" title={entry.entryHash}>
                        seal {entry.entryHash.slice(0, 10)}…
                      </Badge>
                    )}
                  </div>
                  <p className="text-base font-medium mb-1">“{entry.question}”</p>
                  <p className="text-base text-muted-foreground mb-3">{entry.answerSummary}</p>
                  {entry.citations.length > 0 && (
                    <p className="text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">Citations:</span>{' '}
                      {entry.citations.map((c, i) => (
                        <span key={`${c.documentId}-${c.sectionId ?? i}`}>
                          {i > 0 && ' · '}
                          <Link href={`/documents?doc=${c.documentId}&sec=${c.sectionId ?? ''}`} className="text-secondary hover:underline" data-testid={`link-citation-${c.documentId}`}>
                            {c.documentTitle} — {c.sectionTitle}{c.page ? ` (${c.page})` : ''}
                          </Link>
                        </span>
                      ))}
                    </p>
                  )}
                  {entry.validationNotes.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {entry.validationNotes.map((note) => (
                        <li key={note} className="text-sm text-muted-foreground">• {note}</li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="rules" className="space-y-4">
          {rulesLoading ? (
            <Skeleton className="h-96 w-full rounded-xl" />
          ) : (
            rules?.map((rule) => (
              <Card key={rule.id} className="border shadow-sm">
                <CardContent className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h2 className="text-lg font-serif font-medium">{rule.name}</h2>
                    <Badge variant="secondary" className="capitalize">{rule.approvalStatus}</Badge>
                    <Badge variant="outline">v{rule.version}</Badge>
                  </div>
                  <p className="text-base mb-3">{rule.plainSummary}</p>
                  <p className="text-sm text-muted-foreground border-l-2 pl-4 mb-3">{rule.ruleText}</p>
                  <p className="text-sm text-muted-foreground">
                    {rule.productName} ({rule.productVersion}) · {rule.jurisdiction} · Effective {rule.effectiveDate}
                    {rule.expirationDate ? ` – ${rule.expirationDate}` : ''} · Source: {rule.source.documentTitle} — {rule.source.sectionTitle}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="evidence" className="space-y-4">
          {evidenceLoading ? (
            <Skeleton className="h-96 w-full rounded-xl" />
          ) : evidence ? (
            <>
              <Card className="border shadow-sm">
                <CardContent className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h2 className="text-lg font-serif font-medium">Downloadable audit evidence</h2>
                    <Badge variant="outline" className="uppercase tracking-wider text-xs">Synthetic data</Badge>
                  </div>
                  <p className="text-base text-muted-foreground mb-4">
                    Export the complete AI answer audit trail and governance audit log as CSV. Every row carries its
                    position in a tamper-evident hash chain, so a reviewer can independently re-verify that nothing
                    was edited or removed after the fact.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button asChild className="gap-2" data-testid="button-download-evidence-pack">
                      <a href={`${API_BASE}/admin/evidence/pack`} download>
                        <Download className="w-4 h-4" aria-hidden="true" /> Download evidence pack (ZIP)
                      </a>
                    </Button>
                    <Button asChild variant="outline" className="gap-2" data-testid="button-export-ai-audit">
                      <a href={`${API_BASE}/admin/ai-audit/export`} download>
                        <Download className="w-4 h-4" aria-hidden="true" /> AI audit trail (CSV)
                      </a>
                    </Button>
                    <Button asChild variant="outline" className="gap-2" data-testid="button-export-audit-log">
                      <a href={`${API_BASE}/admin/audit-log/export`} download>
                        <Download className="w-4 h-4" aria-hidden="true" /> Audit log (CSV)
                      </a>
                    </Button>
                    <Button variant="outline" className="gap-2" onClick={() => window.print()} data-testid="button-print-evidence">
                      <Printer className="w-4 h-4" aria-hidden="true" /> Print / save page as PDF
                    </Button>
                  </div>
                </CardContent>
              </Card>
              <div className="grid md:grid-cols-2 gap-4">
                {[evidence.aiAudit, evidence.auditLog].map((chain) => (
                  <Card key={chain.label} className={`border shadow-sm ${chain.chainIntact ? '' : 'border-destructive'}`}>
                    <CardContent className="p-5 md:p-6">
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <Link2 className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                        <h3 className="text-base font-medium">{chain.label}</h3>
                        <Badge variant={chain.chainIntact ? 'secondary' : 'destructive'} className="gap-1" data-testid={`badge-chain-${chain.chainIntact ? 'intact' : 'broken'}`}>
                          {chain.chainIntact ? <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> : <Flag className="w-3 h-3" aria-hidden="true" />}
                          {chain.chainIntact ? 'Chain verified' : 'Chain broken'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-1">{chain.entries} sealed entries · {chain.algorithm}</p>
                      {chain.headHash && (
                        <p className="text-sm text-muted-foreground">
                          <span className="font-medium text-foreground">Head hash:</span>{' '}
                          <span className="font-mono break-all">{chain.headHash}</span>
                        </p>
                      )}
                      {!chain.chainIntact && (
                        <p className="text-sm text-destructive mt-1">
                          {chain.issue ?? 'Chain verification failed.'}
                          {chain.firstBreakAt ? ` First break detected at ${formatTimestamp(chain.firstBreakAt)}.` : ''}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Card className={`border shadow-sm ${evidence.tamperDemoActive ? 'border-destructive' : 'border-dashed'}`}>
                <CardContent className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Wrench className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                    <h3 className="text-base font-medium">Live tamper demonstration</h3>
                    <Badge variant="outline" className="uppercase tracking-wider text-xs">Demo control</Badge>
                    {evidence.tamperDemoActive && (
                      <Badge variant="destructive" data-testid="badge-tamper-active">Tamper simulation active</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    {evidence.tamperDemoActive
                      ? 'One sealed AI-audit entry in your synthetic world was edited in place — the AI answer audit chain above now shows exactly where the break was detected. Restore the entry to watch the chain verify again.'
                      : 'Show an audience the control working: this edits one sealed AI-audit entry in your own synthetic world, in place. Verification will immediately flag the chain as broken and pinpoint the break. Fully reversible — only your demo copy is touched.'}
                  </p>
                  {evidence.tamperDemoActive ? (
                    <Button
                      variant="default"
                      className="gap-2"
                      disabled={tamperBusy}
                      onClick={() => restoreMutation.mutate()}
                      data-testid="button-restore-tamper"
                    >
                      <Undo2 className="w-4 h-4" aria-hidden="true" />
                      {restoreMutation.isPending ? 'Restoring…' : 'Restore sealed entry'}
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      className="gap-2 border-destructive/50 text-destructive hover:text-destructive"
                      disabled={tamperBusy}
                      onClick={() => tamperMutation.mutate()}
                      data-testid="button-simulate-tamper"
                    >
                      <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                      {tamperMutation.isPending ? 'Tampering…' : 'Simulate tampering'}
                    </Button>
                  )}
                </CardContent>
              </Card>
              <p className="text-sm text-muted-foreground">
                {evidence.method} Verified {formatTimestamp(evidence.verifiedAt)}. {evidence.disclaimer}
              </p>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="content" className="space-y-4">
          {reviewsLoading ? (
            <Skeleton className="h-96 w-full rounded-xl" />
          ) : (
            <>
              <p className="text-base text-muted-foreground max-w-3xl">
                Every customer-facing string — curated assistant answers and Today page cards — carries a
                review-and-approval record, in the spirit of a FINRA 2210 advertising review.{' '}
                {pendingReviews > 0
                  ? `${pendingReviews} item${pendingReviews === 1 ? '' : 's'} currently awaiting re-approval.`
                  : 'All items approved.'}
              </p>
              {reviews?.map((item) => (
                <Card key={item.id} className={`border shadow-sm ${item.status === 'approved' ? '' : 'border-warning'}`} data-testid={`card-review-${item.id}`}>
                  <CardContent className="p-5 md:p-6">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h2 className="text-base font-medium">{item.title}</h2>
                      <Badge variant="outline">{item.surface}</Badge>
                      <Badge variant={item.status === 'approved' ? 'secondary' : 'outline'} className="gap-1 capitalize">
                        {item.status === 'approved' ? <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> : <Clock className="w-3 h-3" aria-hidden="true" />}
                        {item.status === 'approved' ? 'Approved' : 'Pending review'}
                      </Badge>
                      {item.reviewRef && <Badge variant="outline" className="font-mono text-xs">{item.reviewRef}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground border-l-2 pl-4 mb-3 italic">“{item.excerpt}”</p>
                    <p className="text-sm text-muted-foreground">
                      {item.reviewer ? (
                        <>
                          <span className="font-medium text-foreground">{item.reviewer}</span>, {item.reviewerRole}
                          {item.reviewedAt ? ` · Approved ${item.reviewedAt}` : ' · Review in progress'}
                        </>
                      ) : (
                        'Not yet assigned to a reviewer'
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">{item.note}</p>
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </TabsContent>

        <TabsContent value="model-risk" className="space-y-4">
          {modelRiskLoading ? (
            <Skeleton className="h-96 w-full rounded-xl" />
          ) : modelRisk ? (
            <>
              <Card className="border shadow-sm">
                <CardContent className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h2 className="text-xl font-serif font-medium">{modelRisk.title}</h2>
                    <Badge variant="outline">As of {modelRisk.asOf}</Badge>
                  </div>
                  <p className="text-base text-muted-foreground mb-1">{modelRisk.subtitle}</p>
                  <p className="text-sm text-muted-foreground mb-4">{modelRisk.preparedFor}</p>
                  <Button variant="outline" className="gap-2" onClick={() => window.print()} data-testid="button-print-model-risk">
                    <Printer className="w-4 h-4" aria-hidden="true" /> Print / save as PDF
                  </Button>
                </CardContent>
              </Card>

              <Card className="border shadow-sm">
                <CardContent className="p-5 md:p-6">
                  <h3 className="text-lg font-serif font-medium mb-3">Model inventory</h3>
                  <div className="space-y-4">
                    {modelRisk.models.map((m) => (
                      <div key={m.id} className="border-l-2 pl-4">
                        <p className="text-base"><span className="font-medium font-mono">{m.name}</span> <span className="text-muted-foreground">— {m.kind}</span></p>
                        <p className="text-sm text-muted-foreground mt-0.5">{m.use}</p>
                        <p className="text-sm text-muted-foreground mt-0.5"><span className="font-medium text-foreground">Data access:</span> {m.dataAccess}</p>
                        <p className="text-sm text-muted-foreground mt-0.5"><span className="font-medium text-foreground">Status:</span> {m.status}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm">
                <CardContent className="p-5 md:p-6">
                  <h3 className="text-lg font-serif font-medium mb-3">Guardrail layers</h3>
                  <div className="space-y-4">
                    {modelRisk.guardrails.map((g) => (
                      <div key={g.id} className="flex gap-4">
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 font-mono text-sm">{g.layer}</div>
                        <div>
                          <p className="text-base font-medium">{g.name}</p>
                          <p className="text-sm text-muted-foreground">{g.description}</p>
                          <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">On failure:</span> {g.failureHandling}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm">
                <CardContent className="p-5 md:p-6">
                  <h3 className="text-lg font-serif font-medium mb-3">Failure modes & mitigations</h3>
                  <div className="space-y-3">
                    {modelRisk.failureModes.map((f) => (
                      <div key={f.id} className="border-l-2 pl-4">
                        <p className="text-base font-medium">{f.mode}</p>
                        <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Mitigation:</span> {f.mitigation}</p>
                        <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Residual risk:</span> {f.residualRisk}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm">
                <CardContent className="p-5 md:p-6">
                  <h3 className="text-lg font-serif font-medium mb-3">Monitoring</h3>
                  <div className="space-y-2">
                    {modelRisk.monitoring.map((m) => (
                      <p key={m.id} className="text-sm">
                        <span className="font-medium">{m.control}</span>
                        <span className="text-muted-foreground"> · {m.cadence} · Owner: {m.owner}</span>
                      </p>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border shadow-sm">
                <CardContent className="p-5 md:p-6">
                  <h3 className="text-lg font-serif font-medium mb-3">NAIC AI bulletin mapping</h3>
                  <div className="space-y-4">
                    {modelRisk.naicMapping.map((n) => (
                      <div key={n.id} className="border-l-2 pl-4">
                        <p className="text-base font-medium">{n.principle}</p>
                        <p className="text-sm text-muted-foreground">{n.howAddressed}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <p className="text-sm text-muted-foreground">{modelRisk.disclaimer}</p>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="access" className="space-y-4">
          <Card className="border shadow-sm overflow-hidden">
            <CardContent className="p-0 divide-y">
              <div className="px-5 py-4 bg-muted/30">
                <h2 className="text-lg font-serif font-medium">User accounts ({accessUsers?.items.length ?? 0})</h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Real accounts in this pilot and their governance role. Grants and revocations take
                  effect on the user's next request — roles are checked fresh on every call — and
                  every change lands in the audit log.
                </p>
              </div>
              {accessUsersLoading && <Skeleton className="h-32 w-full" />}
              {!accessUsersLoading && (accessUsers?.items ?? []).length === 0 && (
                <p className="p-8 text-center text-muted-foreground text-sm">No user accounts yet.</p>
              )}
              {accessUsers?.items.map((u) => (
                <div
                  key={u.id}
                  className="px-5 py-4 flex flex-wrap items-center gap-x-4 gap-y-2"
                  data-testid={`row-access-user-${u.id}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">
                      {u.name}
                      {u.isSelf && <span className="text-muted-foreground font-normal"> (you)</span>}
                    </p>
                    {u.email && <p className="text-sm text-muted-foreground truncate">{u.email}</p>}
                  </div>
                  <Badge
                    variant={u.role === 'presenter' ? 'default' : 'secondary'}
                    className="capitalize"
                    data-testid={`badge-role-${u.id}`}
                  >
                    {u.role}
                  </Badge>
                  {u.role === 'presenter' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={u.isSelf || setRole.isPending}
                      title={u.isSelf ? "You can't revoke your own presenter role." : undefined}
                      onClick={() => setRole.mutate({ userId: u.id, data: { role: 'viewer' } })}
                      data-testid={`button-revoke-${u.id}`}
                    >
                      Revoke presenter
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      disabled={setRole.isPending}
                      onClick={() => setRole.mutate({ userId: u.id, data: { role: 'presenter' } })}
                      data-testid={`button-grant-${u.id}`}
                    >
                      Grant presenter
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="pt-2">
            <h2 className="text-lg font-serif font-medium mb-1">Demo role matrix</h2>
            <p className="text-sm text-muted-foreground mb-4">
              The synthetic personas in the demo world and what each is allowed to see and do.
            </p>
          </div>
          {rolesLoading ? (
            <Skeleton className="h-96 w-full rounded-xl" />
          ) : (
            roles?.map((role) => (
              <Card key={role.id} className="border shadow-sm">
                <CardContent className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <h2 className="text-lg font-medium">{role.name}</h2>
                    <Badge variant="outline" className="capitalize">{role.role}</Badge>
                    <Badge variant={role.status === 'active' ? 'secondary' : 'destructive'} className="capitalize">{role.status}</Badge>
                    <span className="text-sm text-muted-foreground">Last active {role.lastActive}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {role.permissions.map((perm) => (
                      <Badge key={perm} variant="outline" className="font-normal">{perm}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
