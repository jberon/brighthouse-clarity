import { useGetAdvisorDashboard, useListAdvisorClients, getGetAdvisorDashboardQueryKey } from '@workspace/api-client-react';
import { useAppStore, ADVISOR_ID } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Link } from 'wouter';
import { Users, AlertTriangle, ArrowRight, Activity, MessageSquare, Radio, Gauge, Phone } from 'lucide-react';

const TONE_DOT: Record<string, string> = {
  positive: 'bg-emerald-500',
  neutral: 'bg-slate-400',
  attention: 'bg-amber-500',
};

const STANDING_STYLES: Record<string, { badge: string; label: string }> = {
  confused: { badge: 'bg-red-50 text-red-700 border-red-200', label: 'Confused now' },
  watch: { badge: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Watch' },
  clear: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Clear' },
};

export default function AdvisorDashboardPage() {
  const { activePersonaId } = useAppStore();
  // Poll so live signals (e.g. "Read your explainer") appear the moment the
  // client acts, without the advisor navigating anywhere.
  const { data: dashboard, isLoading } = useGetAdvisorDashboard(ADVISOR_ID, { query: { queryKey: getGetAdvisorDashboardQueryKey(ADVISOR_ID), refetchInterval: 5000 } });
  const { data: clients } = useListAdvisorClients(ADVISOR_ID);

  if (isLoading) return <div className="p-8">Loading dashboard...</div>;
  if (!dashboard) return <div className="p-8">Error loading dashboard</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 bg-slate-50 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif mb-2 break-words">Good morning, {dashboard.advisor.name.split(' ')[0]}</h1>
          <p className="text-muted-foreground text-sm sm:text-base break-words">{dashboard.advisor.firm} • {dashboard.advisor.roleLabel}</p>
        </div>
        <div className="text-xs bg-white px-3 py-1.5 rounded-full border shadow-sm font-medium text-muted-foreground self-start sm:self-auto">
          {dashboard.simulatedLabel}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid md:grid-cols-4 gap-4 mb-8">
        {dashboard.summary.map(stat => (
          <Card key={stat.label} className="bg-white shadow-sm border-border/60">
            <CardContent className="p-5">
              <p className="text-sm font-medium text-muted-foreground mb-1 uppercase tracking-wider">{stat.label}</p>
              <p className="text-3xl font-serif text-foreground">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left Column - Priority */}
        <div className="lg:col-span-2 space-y-8">
          
          <section>
            <h2 className="text-lg font-serif mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-warning" />
              Attention Queue
            </h2>
            <div className="space-y-3">
              {dashboard.attentionQueue.map((item, i) => (
                <Link key={i} href={`/advisor/client/${item.clientId}`}>
                  <Card className="hover:border-secondary/40 transition-colors cursor-pointer border-l-4 border-l-warning">
                    <CardContent className="p-4 flex gap-3 justify-between items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-medium text-foreground truncate">{item.clientName}</span>
                          <Badge variant="outline" className="text-xs py-0 shrink-0">{item.category}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground break-words">{item.reason}</p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-muted-foreground opacity-50 shrink-0" />
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-serif mb-4 flex items-center gap-2">
              <Gauge className="w-5 h-5 text-secondary" />
              Who Is Confused Right Now
            </h2>
            <p className="text-sm text-muted-foreground -mt-2 mb-4">Comprehension and friction signals across your book, ranked — so you call before they call the 800 line.</p>
            <div className="space-y-3">
              {dashboard.bookSignals.map((s) => {
                const style = STANDING_STYLES[s.standing] ?? STANDING_STYLES.watch;
                return (
                  <Card key={s.clientId} className="shadow-sm">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start gap-3 mb-2">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <Link href={`/advisor/client/${s.clientId}`} className="font-medium hover:underline truncate">{s.clientName}</Link>
                          <Badge variant="outline" className={`text-xs py-0 shrink-0 ${style.badge}`}>{style.label}</Badge>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-lg font-serif leading-none">{s.clarityScore}</div>
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">clarity</div>
                        </div>
                      </div>
                      <p className="text-sm text-foreground mb-2">{s.headline}</p>
                      <ul className="text-xs text-muted-foreground space-y-1 mb-3">
                        {s.signals.map((sig, i) => (
                          <li key={i} className="flex gap-1.5"><span className="text-muted-foreground/60">•</span>{sig}</li>
                        ))}
                      </ul>
                      <div className="flex items-start gap-2 text-xs bg-muted/40 border rounded p-2">
                        <Phone className="w-3.5 h-3.5 mt-0.5 text-secondary shrink-0" />
                        <span className="text-foreground">{s.suggestedAction}</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-serif mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5 text-secondary" />
              Recent Client Scenario Activity
            </h2>
            <Card className="shadow-sm">
              <div className="divide-y">
                {dashboard.scenarioActivity.map((activity, i) => (
                  <div key={i} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                    <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                      <div className="w-10 h-10 rounded bg-secondary/10 flex items-center justify-center shrink-0 text-secondary">
                        <Activity className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <Link href={`/advisor/client/${activity.clientId}`} className="font-medium hover:underline text-foreground block truncate">
                          {activity.clientName}
                        </Link>
                        <p className="text-sm text-muted-foreground break-words">Explored: {activity.scenarioTitle}</p>
                      </div>
                    </div>
                    <div className="text-left sm:text-right shrink-0 ml-13 sm:ml-0">
                      {activity.shared && <Badge variant="secondary" className="mb-1 text-xs">Shared with you</Badge>}
                      <p className="text-xs text-muted-foreground">{activity.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </section>

        </div>

        {/* Right Column - Secondary */}
        <div className="space-y-8">

          <section>
            <h2 className="text-lg font-serif mb-4 flex items-center gap-2">
              <Radio className="w-5 h-5 text-secondary" />
              Live Client Activity
            </h2>
            <Card className="shadow-sm">
              <div className="divide-y">
                {dashboard.clientActivity.map((a, i) => (
                  <Link key={i} href={`/advisor/client/${a.clientId}`} className="block p-3.5 hover:bg-muted/30">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${TONE_DOT[a.tone] ?? TONE_DOT.neutral}`} />
                      <span className="font-medium text-sm truncate max-w-[150px] sm:max-w-none">{a.clientName}</span>
                      <span className="text-xs text-muted-foreground ml-auto shrink-0">{a.date}</span>
                    </div>
                    <p className="text-sm text-foreground break-words">{a.event}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 break-words">{a.detail}</p>
                  </Link>
                ))}
                {dashboard.clientActivity.length === 0 && (
                  <div className="p-4 text-sm text-muted-foreground italic">No client activity yet today.</div>
                )}
              </div>
            </Card>
          </section>

          <section>
            <h2 className="text-lg font-serif mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-muted-foreground" />
              Handoffs & Questions
            </h2>
            <Card className="shadow-sm">
              <div className="divide-y">
                {dashboard.recentQuestions.map((q, i) => (
                  <div key={i} className="p-4">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 mb-2">
                      <Link href={`/advisor/client/${q.clientId}`} className="font-medium text-sm hover:underline break-words">{q.clientName}</Link>
                      <span className="text-xs text-muted-foreground shrink-0">{q.date}</span>
                    </div>
                    <p className="text-sm text-muted-foreground italic break-words">"{q.question}"</p>
                    {q.extraNote && (
                      <p className="text-xs text-muted-foreground mt-1 break-words" data-testid={`text-question-note-${i}`}>
                        Note from client: “{q.extraNote}”
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </section>

          <section>
            <h2 className="text-lg font-serif mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-muted-foreground" />
              Client Book
            </h2>
            <Card className="shadow-sm max-h-[400px] overflow-y-auto">
              <div className="divide-y">
                {clients?.map((c) => (
                  <Link key={c.clientId} href={`/advisor/client/${c.clientId}`} className="block p-4 hover:bg-muted/30">
                    <div className="font-medium text-sm mb-1 truncate">{c.name}</div>
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-1 text-xs text-muted-foreground">
                      <span className="truncate">{c.product}</span>
                      <span className="font-mono text-foreground shrink-0">{c.contractValue}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          </section>

        </div>
      </div>
    </div>
  );
}
