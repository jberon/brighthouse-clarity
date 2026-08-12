import { useGetTodaySummary, useTrackEvent } from '@workspace/api-client-react';
import { useAppStore, CUSTOMER_ID } from '@/lib/store';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, ArrowRight, ChevronRight, Info, TrendingUp, TrendingDown, Minus, Calendar, CheckCircle2 } from 'lucide-react';
import { Link } from 'wouter';

export default function TodayPage() {
  const { activePersonaId, simplifyPage, setSimplifyPage } = useAppStore();
  const { data: summary, isLoading, error } = useGetTodaySummary(CUSTOMER_ID);

  if (isLoading) return <TodaySkeleton />;
  if (error || !summary) return <div className="p-8 text-destructive">Failed to load today's summary.</div>;

  const statusColor = summary.statusLevel === 'action_required' ? 'text-destructive' 
    : summary.statusLevel === 'attention' ? 'text-warning' 
    : 'text-secondary';

  // Easy-reading view: the whole page in one breath — the answer, the one
  // number that matters, the one thing to do. Every detail is one flip away.
  if (simplifyPage) {
    const heroValue = summary.keyValues.find(v => v.id === 'kv-value') ?? summary.keyValues[0];
    const topAttention =
      summary.attentionItems.find(i => i.severity === 'urgent') ??
      summary.attentionItems.find(i => i.severity === 'warning') ??
      summary.attentionItems[0];
    const latestChange = summary.whatChanged[0];

    return (
      <div className="max-w-3xl mx-auto px-4 py-10 md:py-16 pb-24 animate-in fade-in duration-500">
        <div className="mb-12">
          <p className="text-muted-foreground font-medium mb-3">{summary.greeting}</p>
          <h1 className={`text-4xl md:text-5xl font-serif leading-tight mb-4 ${statusColor}`}>
            {summary.headline}
          </h1>
          <p className="text-xl text-muted-foreground leading-relaxed">{summary.subheadline}</p>
        </div>

        {heroValue && (
          <div className="mb-12 border rounded-xl bg-white shadow-sm p-8 md:p-10 text-center" data-testid="card-simplified-value">
            <div className="text-sm uppercase tracking-wider text-muted-foreground mb-3">{heroValue.label}</div>
            <div className="text-5xl md:text-6xl font-serif mb-4 break-words">{heroValue.value}</div>
            <p className="text-muted-foreground text-lg leading-relaxed">{heroValue.simpleTerms}</p>
          </div>
        )}

        <div className="mb-12" data-testid="section-simplified-action">
          {topAttention ? (
            <Card className="border-l-4 border-l-warning bg-warning/5">
              <CardContent className="p-6 md:p-8 flex flex-col sm:flex-row justify-between gap-4 sm:items-center min-w-0">
                <div className="min-w-0">
                  <div className="text-sm uppercase tracking-wider text-muted-foreground mb-1">The one thing that needs you</div>
                  <h2 className="font-serif text-xl md:text-2xl break-words">{topAttention.title}</h2>
                </div>
                <Button asChild size="lg" className="shrink-0 w-full sm:w-auto whitespace-normal break-words h-auto py-3">
                  <Link href={topAttention.actionTarget}>{topAttention.actionLabel}</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <p className="text-lg text-muted-foreground flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-secondary shrink-0" />
              Nothing needs your attention today.
            </p>
          )}
          <p className="text-muted-foreground mt-5 text-lg">
            {summary.nextMilestone.title} — {summary.nextMilestone.daysAway} days away ({summary.nextMilestone.date}).
          </p>
        </div>

        {latestChange && (
          <p className="mb-12 text-lg text-muted-foreground">
            <span className="font-medium text-foreground">Since your last visit:</span> {latestChange.title}.
            {latestChange.linkTarget && latestChange.linkLabel && (
              <>
                {' '}
                <Link href={latestChange.linkTarget} className="text-info font-medium hover:underline" data-testid={`link-${latestChange.id}`}>
                  {latestChange.linkLabel}
                </Link>
              </>
            )}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between border-t pt-8">
          <Button asChild variant="outline" className="bg-white w-full sm:w-auto">
            <Link href="/assistant">Ask a question in your own words</Link>
          </Button>
          <button
            className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
            onClick={() => setSimplifyPage(false)}
            data-testid="button-see-every-detail"
          >
            See every detail
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 md:py-12 pb-24">
      {/* Reassurance Headline */}
      <div className="mb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <p className="text-muted-foreground font-medium mb-3">{summary.greeting}</p>
        <h1 className={`text-3xl sm:text-4xl md:text-5xl font-serif leading-tight mb-4 ${statusColor}`}>
          {summary.headline}
        </h1>
        <p className="text-xl text-muted-foreground leading-relaxed max-w-3xl">
          {summary.subheadline}
        </p>
      </div>

      {/* Next Milestone */}
      <Card className="mb-12 border-l-4 border-l-secondary shadow-sm overflow-hidden bg-white">
        <CardContent className="p-6 md:p-8 flex flex-col md:flex-row gap-6 md:items-center justify-between">
          <div className="flex gap-4 items-start min-w-0">
            <div className="bg-secondary/10 p-3 rounded-full shrink-0">
              <Calendar className="w-6 h-6 text-secondary" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg md:text-xl font-medium mb-1 break-words">{summary.nextMilestone.title}</h3>
              <p className="text-muted-foreground">{summary.nextMilestone.description}</p>
            </div>
          </div>
          <div className="shrink-0 text-left md:text-right border-t md:border-t-0 md:border-l pt-4 md:pt-0 md:pl-6">
            <div className="text-3xl font-serif text-foreground break-words">{summary.nextMilestone.daysAway} days</div>
            <div className="text-sm text-muted-foreground uppercase tracking-wider break-words">{summary.nextMilestone.date}</div>
          </div>
        </CardContent>
      </Card>

      {/* Attention Items (if any) */}
      {summary.attentionItems.length > 0 && (
        <div className="mb-12 space-y-4">
          <h2 className="text-xl font-serif mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-warning" />
            Needs your attention
          </h2>
          {summary.attentionItems.map(item => (
            <Card key={item.id} className={`border-l-4 ${
              item.severity === 'urgent' ? 'border-l-destructive bg-destructive/5' : 
              item.severity === 'warning' ? 'border-l-warning bg-warning/5' : 
              'border-l-info bg-info/5'
            }`}>
              <CardContent className="p-6 flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center min-w-0">
                <div className="min-w-0">
                  <h4 className="font-medium text-foreground mb-1 break-words">{item.title}</h4>
                  <p className="text-sm text-muted-foreground">{item.detail}</p>
                </div>
                <Button asChild variant={item.severity === 'urgent' ? 'destructive' : 'default'} className="shrink-0 w-full sm:w-auto">
                  <Link href={item.actionTarget}>
                    {item.actionLabel}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* What Changed */}
      <div className="mb-12">
        <h2 className="text-xl font-serif mb-6 border-b pb-2">Since your last visit</h2>
        {summary.whatChanged.length === 0 ? (
          <p className="text-muted-foreground italic flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> No changes to your contract.
          </p>
        ) : (
          <div className="grid gap-4">
            {summary.whatChanged.map(change => (
              <div key={change.id} className="flex gap-4 p-4 rounded-lg bg-muted/30 border border-border/50">
                <div className="mt-1 shrink-0">
                  {change.tone === 'positive' && <TrendingUp className="w-5 h-5 text-secondary" />}
                  {change.tone === 'caution' && <TrendingDown className="w-5 h-5 text-warning" />}
                  {change.tone === 'neutral' && <Minus className="w-5 h-5 text-muted-foreground" />}
                </div>
                <div className="min-w-0">
                  <h4 className="font-medium break-words">{change.title}</h4>
                  <p className="text-sm text-muted-foreground">{change.detail}</p>
                  {change.linkTarget && change.linkLabel && (
                    <Link
                      href={change.linkTarget}
                      className="inline-flex items-center gap-1 text-sm font-medium text-info hover:underline mt-2"
                      data-testid={`link-${change.id}`}
                    >
                      {change.linkLabel}
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Key Values Grid */}
      <div className="mb-12">
        <h2 className="text-xl font-serif mb-6 border-b pb-2">Your current position</h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
          {summary.keyValues.map(val => (
            <Card key={val.id} className="bg-card shadow-sm hover:shadow-md transition-shadow min-w-0">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground font-normal uppercase tracking-wider break-words">{val.label}</CardTitle>
              </CardHeader>
              <CardContent className="min-w-0">
                <div className="text-3xl font-serif mb-2 break-words">{val.value}</div>
                <p className="text-sm text-muted-foreground">{val.simpleTerms}</p>
                
                {!simplifyPage && val.preciseRule && (
                  <div className="mt-4 pt-4 border-t text-xs text-muted-foreground">
                    <span className="font-medium text-foreground block mb-1">How it works:</span>
                    {val.preciseRule}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-16 bg-muted/30 p-8 rounded-xl border border-border/50">
        <h3 className="font-serif text-xl mb-6">Quick actions</h3>
        <div className="flex flex-wrap gap-4">
          <Button asChild variant="outline" className="bg-white">
            <Link href={summary.primaryAction.target}>
              {summary.primaryAction.label}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="bg-white">
            <Link href="/explore">
              Explore "What if" scenarios
            </Link>
          </Button>
          <Button asChild variant="outline" className="bg-white">
            <Link href="/assistant">
              Ask a question about your contract
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function TodaySkeleton() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Skeleton className="h-6 w-32 mb-4" />
      <Skeleton className="h-16 w-3/4 mb-4" />
      <Skeleton className="h-6 w-1/2 mb-12" />
      <Skeleton className="h-32 w-full mb-12 rounded-xl" />
      <div className="grid md:grid-cols-3 gap-6 mb-12">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    </div>
  );
}
