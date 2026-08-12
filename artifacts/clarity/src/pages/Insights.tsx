import {
  useGetInsightsOverview,
  getGetInsightsOverviewQueryKey,
  useGetInsightsVoice,
  useListOpportunities,
  useGetInsightsFunnel,
  useGetAdvisorChannel,
  useGetLivePilot,
} from '@workspace/api-client-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, TrendingUp, TrendingDown, Users, Zap, MessageSquare, ArrowRight } from 'lucide-react';

export default function InsightsPage() {
  // Poll so the live-activity strip actually behaves like a live feed —
  // new signals appear (and relative times refresh) without a reload.
  const { data: overview, isLoading } = useGetInsightsOverview({
    query: { queryKey: getGetInsightsOverviewQueryKey(), refetchInterval: 10000 },
  });
  const { data: voice } = useGetInsightsVoice();
  const { data: opportunities } = useListOpportunities();
  const { data: funnel } = useGetInsightsFunnel();
  const { data: advisorChannel } = useGetAdvisorChannel();
  const { data: livePilot } = useGetLivePilot();

  if (isLoading || !overview) return <div className="p-8">Loading insights...</div>;

  const rankedOpportunities = [...(opportunities ?? [])].sort((a, b) => b.score - a.score);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 bg-slate-50 min-h-screen pb-24">
      {/* Live Signals Strip — a read-only feed, deliberately styled as a
          readout (flat chips, tone dots, relative times) rather than buttons.
          The label is pinned outside the scroll area so context never scrolls
          away with the chips. */}
      <section className="mb-8" aria-label="Live activity feed">
        <div className="flex items-center gap-3">
          <div className="shrink-0 flex items-center bg-foreground text-background px-4 py-2 rounded-full text-sm font-medium">
            <Activity className="w-4 h-4 mr-2 animate-pulse text-secondary" aria-hidden="true" />
            Live activity
          </div>
          <div className="flex-1 min-w-0 flex gap-3 overflow-x-auto pb-1 no-scrollbar">
            {overview.liveSignals.map(sig => (
              <div key={sig.id} className="shrink-0 flex items-center bg-muted/50 border border-border/60 px-4 py-2 rounded-full text-sm select-none">
                <span
                  className={`w-2 h-2 rounded-full mr-2 shrink-0 ${sig.tone === 'positive' ? 'bg-secondary' : sig.tone === 'negative' ? 'bg-warning' : 'bg-muted-foreground/40'}`}
                  aria-hidden="true"
                />
                <span className="font-medium mr-2">{sig.event}:</span>
                <span className="text-muted-foreground">{sig.detail}</span>
                <span className="text-xs ml-3 text-muted-foreground/70 whitespace-nowrap">{sig.time}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          A live, read-only feed of what's happening in your synthetic world — it updates as you explore.
        </p>
      </section>

      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-serif mb-3 break-words">{overview.headline.title}</h1>
        <p className="text-lg md:text-xl text-muted-foreground break-words">{overview.headline.detail}</p>
      </div>

      {/* Live pilot telemetry — the one band measured from real usage, not simulation */}
      {livePilot && (
        <Card className="mb-12 bg-white shadow-sm border-2 border-secondary/40" data-testid="card-live-pilot">
          <CardHeader className="pb-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-serif text-xl sm:text-2xl flex items-center gap-3 break-words">
                <span className="relative flex h-3 w-3 shrink-0" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-60"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary"></span>
                </span>
                {livePilot.label}
              </h2>
              <Badge variant="outline" className="border-secondary text-secondary self-start sm:self-auto shrink-0">Measured, not modeled</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1 break-words">{livePilot.caveat}</p>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {livePilot.stats.map(s => (
                <div key={s.id} className="rounded-lg border bg-muted/20 p-4" data-testid={`stat-live-${s.id}`}>
                  <div className="text-3xl font-serif text-foreground mb-1">{s.value}</div>
                  <div className="text-sm font-medium mb-1">{s.label}</div>
                  <div className="text-xs text-muted-foreground leading-relaxed">{s.detail}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid md:grid-cols-4 gap-6 mb-12">
        {overview.metrics.map(metric => (
          <Card key={metric.id} className="bg-white shadow-sm border-border/60">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{metric.label}</span>
                {metric.trend === 'up' ? <TrendingUp className="w-4 h-4 text-secondary" aria-hidden="true" /> : <TrendingDown className="w-4 h-4 text-warning" aria-hidden="true" />}
              </div>
              <div className="text-3xl font-serif mb-1">{metric.value}</div>
              {/* Delta on its own line, caption below — same stat-card anatomy as
                  the advisor channel cards. Sharing one justify-between row made
                  long pairs collide and short deltas wrap vertically on phones. */}
              <div className={`text-sm font-medium mb-2 ${metric.tone === 'positive' ? 'text-secondary' : metric.tone === 'negative' ? 'text-warning' : 'text-muted-foreground'}`}>
                {metric.change}
              </div>
              <p className="text-sm text-muted-foreground">{metric.detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* The Action Queue — every signal ends in an assignment */}
      <Card className="mb-12 shadow-sm border-t-4 border-t-secondary" data-testid="card-action-queue">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-serif text-xl sm:text-2xl flex items-center gap-2">
              <Zap className="w-5 h-5 text-secondary shrink-0" aria-hidden="true" />
              The Action Queue
            </h2>
            <span className="text-sm text-muted-foreground break-words">
              Ranked by expected experience return · {rankedOpportunities[0]?.simulatedLabel ?? 'Simulated data'}
            </span>
          </div>
          <p className="text-muted-foreground mt-1">
            No metric ships without an owner and a next step. This queue is reviewed monthly with Service, Distribution, and Compliance.
          </p>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {rankedOpportunities.map((opp) => (
              <div key={opp.id} className="py-5 flex flex-col md:grid md:grid-cols-[72px_1fr_300px] gap-4 md:items-start" data-testid={`row-opportunity-${opp.id}`}>
                <div className="flex md:flex-col items-center md:items-start gap-2">
                  <div className="text-2xl md:text-3xl font-serif text-secondary" aria-label={`Priority score ${opp.score} of 100`}>{opp.score}</div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">Score</div>
                </div>
                <div className="min-w-0">
                  <h3 className="font-medium text-lg mb-1 break-words">{opp.title}</h3>
                  <p className="text-sm text-muted-foreground mb-2 break-words">{opp.description}</p>
                  <p className="text-sm flex items-start gap-2">
                    <ArrowRight className="w-4 h-4 mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
                    <span className="break-words"><span className="font-semibold">Do next:</span> {opp.recommendedAction}</span>
                  </p>
                </div>
                <div className="space-y-2 md:text-right">
                  <div className="text-sm font-medium text-secondary break-words">{opp.estimatedImpact}</div>
                  <div className="text-xs text-muted-foreground break-words">Cost of inaction: {opp.operationalCost}</div>
                  <Badge variant="outline" className="text-xs shrink-0">{opp.owner}</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Advisor channel — the distribution customer */}
      {advisorChannel && (
        <div className="mb-12" data-testid="section-advisor-channel">
          <div className="mb-5">
            <h2 className="text-2xl md:text-3xl font-serif mb-2 flex items-center gap-3 break-words">
              <Users className="w-5 h-5 md:w-6 md:h-6 text-secondary shrink-0" aria-hidden="true" />
              {advisorChannel.headline.title}
            </h2>
            <p className="text-base md:text-lg text-muted-foreground max-w-4xl break-words">{advisorChannel.headline.detail}</p>
            <p className="text-sm text-muted-foreground mt-1 break-words">{advisorChannel.simulatedLabel}</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {advisorChannel.stats.map(stat => (
              <Card key={stat.id} className="bg-white shadow-sm border-border/60" data-testid={`card-advisor-${stat.id}`}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{stat.label}</span>
                    {stat.trend === 'up'
                      ? <TrendingUp className={`w-4 h-4 ${stat.tone === 'positive' ? 'text-secondary' : 'text-warning'}`} aria-hidden="true" />
                      : <TrendingDown className={`w-4 h-4 ${stat.tone === 'positive' ? 'text-secondary' : 'text-warning'}`} aria-hidden="true" />}
                  </div>
                  <div className="text-3xl font-serif mb-1">{stat.value}</div>
                  <div className="text-sm text-secondary font-medium mb-2">{stat.change}</div>
                  <p className="text-sm text-muted-foreground">{stat.detail}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{advisorChannel.note}</p>
        </div>
      )}

      {/* Journey funnel */}
      {funnel && (
        <Card className="mb-12 shadow-sm" data-testid="card-funnel">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-serif text-xl sm:text-2xl break-words">Where journeys thin out</h2>
              <span className="text-sm text-muted-foreground break-words">{funnel.simulatedLabel}</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-6 gap-4 mb-8">
              {funnel.stages.map((stage, i) => (
                <div key={stage.stage} className="relative">
                  <div className="text-2xl font-serif mb-1">{stage.count.toLocaleString()}</div>
                  <div className="text-sm font-medium mb-1">{stage.label}</div>
                  {i > 0 && (
                    <Badge variant="secondary" className="mb-2 text-xs">{stage.conversionFromPrevious} from previous</Badge>
                  )}
                  <p className="text-xs text-muted-foreground">{stage.dropoffNote}</p>
                </div>
              ))}
            </div>
            <div className="border-t pt-5 grid md:grid-cols-4 gap-4">
              {funnel.segments.map(seg => (
                <div key={seg.segment} className="bg-muted/30 rounded-lg p-4">
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="font-medium text-sm">{seg.segment}</span>
                    <span className="text-lg font-serif text-secondary">{seg.completionRate}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{seg.note}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-8 mb-12">
        <Card className="shadow-sm">
          <CardHeader>
            <h2 className="font-serif text-xl">Top Clarification Needs</h2>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {overview.misunderstoodTerms.map((term, i) => (
                <div key={i} className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                  <div className="min-w-0">
                    <h3 className="font-medium truncate">{term.term}</h3>
                    <p className="text-xs text-muted-foreground">{term.lookups} inquiries</p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-sm font-medium text-secondary">{term.clarityGain}</div>
                    <div className="text-xs uppercase text-muted-foreground">Post-explanation clarity</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-l-4 border-l-secondary">
          <CardHeader>
            <h2 className="font-serif text-xl flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-secondary" aria-hidden="true" />
              Voice of Customer Themes
            </h2>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {voice?.themes.slice(0,3).map(theme => (
                <div key={theme.id}>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-1 mb-3 border-b pb-2">
                    <h3 className="font-medium text-lg break-words">{theme.theme}</h3>
                    <span className="text-sm text-muted-foreground shrink-0">{theme.sentiment} sentiment</span>
                  </div>
                  <div className="bg-muted/20 p-4 rounded-lg border border-border/50 text-sm font-serif italic text-foreground leading-relaxed break-words">
                    "{theme.quotes[0]?.quote}"
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
