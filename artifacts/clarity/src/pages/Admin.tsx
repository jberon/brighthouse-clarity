import {
  useListAuditEvents,
  useListAiAuditEntries,
  useListProductRules,
  useListAccessRoles,
} from '@workspace/api-client-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { BookOpen, CheckCircle2, Flag, ScrollText, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'wouter';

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
  const { data: auditEvents, isLoading: auditLoading } = useListAuditEvents();
  const { data: aiEntries, isLoading: aiLoading } = useListAiAuditEntries();
  const { data: rules, isLoading: rulesLoading } = useListProductRules();
  const { data: roles, isLoading: rolesLoading } = useListAccessRoles();

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12 pb-24">
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <h1 className="text-4xl font-serif">Governance & Oversight</h1>
          <Badge variant="outline" className="uppercase tracking-wider text-xs">Synthetic data</Badge>
        </div>
        <p className="text-xl text-muted-foreground max-w-3xl">
          Every number traced to a rule, every AI answer audited, every change logged. This is the
          operational backbone that makes the customer experience trustworthy.
        </p>
      </div>

      <Tabs defaultValue="audit" className="w-full">
        <TabsList className="mb-8 bg-muted/50 p-1 border flex-wrap h-auto">
          <TabsTrigger value="audit" className="gap-2"><ScrollText className="w-4 h-4" aria-hidden="true" /> Audit log ({auditEvents?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="ai" className="gap-2"><ShieldCheck className="w-4 h-4" aria-hidden="true" /> AI answer audit ({aiEntries?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="rules" className="gap-2"><BookOpen className="w-4 h-4" aria-hidden="true" /> Product rules ({rules?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="access" className="gap-2"><Users className="w-4 h-4" aria-hidden="true" /> Access ({roles?.length ?? 0})</TabsTrigger>
        </TabsList>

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
                  <div key={ev.id} className="px-5 py-4 grid md:grid-cols-[10rem_1fr_auto] gap-x-6 gap-y-1 items-baseline">
                    <p className="text-sm text-muted-foreground font-mono whitespace-nowrap">{formatTimestamp(ev.timestamp)}</p>
                    <div>
                      <p className="text-base">
                        <span className="font-medium">{ev.actor}</span>
                        <span className="text-muted-foreground"> ({ev.role}) — </span>
                        <span className="font-medium">{ev.action}</span>
                        <span className="text-muted-foreground"> · {ev.target}</span>
                      </p>
                      <p className="text-sm text-muted-foreground mt-0.5">{ev.detail}</p>
                    </div>
                    <Badge variant="secondary" className="capitalize justify-self-start md:justify-self-end">{ev.channel}</Badge>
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
                    <Badge variant={entry.passedValidation ? 'secondary' : 'destructive'} className="gap-1">
                      {entry.passedValidation ? <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> : <Flag className="w-3 h-3" aria-hidden="true" />}
                      {entry.passedValidation ? 'Passed checks' : 'Flagged'}
                    </Badge>
                    <Badge variant="outline" className="capitalize">Confidence: {entry.confidence}</Badge>
                    <Badge variant="outline" className="font-mono text-xs">{entry.model}</Badge>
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

        <TabsContent value="access" className="space-y-4">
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
