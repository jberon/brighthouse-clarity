import { useGetTransitionCenter } from '@workspace/api-client-react';
import { CUSTOMER_ID } from '@/lib/store';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ComprehensionWidget } from '@/components/shared/ComprehensionWidget';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  CheckCircle2,
  CircleDot,
  Circle,
  Landmark,
  Minus,
  Phone,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'wouter';

export default function TransitionPage() {
  const { data, isLoading, error } = useGetTransitionCenter(CUSTOMER_ID);

  if (isLoading) return <TransitionSkeleton />;
  if (error || !data)
    return <div className="p-8 text-destructive">Failed to load the transition center.</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 md:py-12 pb-24" data-testid="page-transition">
      {/* Hero */}
      <div className="mb-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Badge variant="outline" className="text-info border-info/40 bg-info/5">
            <Landmark className="w-3.5 h-3.5 mr-1.5" />
            {data.statusBadge}
          </Badge>
        </div>
        <h1 className="text-4xl md:text-5xl font-serif leading-tight mb-4">{data.headline}</h1>
        <p className="text-xl text-muted-foreground leading-relaxed max-w-3xl">{data.subheadline}</p>
        <p className="text-xs text-muted-foreground mt-3">{data.asOfLabel}</p>
      </div>

      {/* What stays the same */}
      <Card className="mb-12 border-l-4 border-l-secondary shadow-sm bg-white" data-testid="card-stays-same">
        <CardHeader className="pb-2">
          <CardTitle className="font-serif text-xl flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-secondary" />
            What stays exactly the same
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
            {data.whatStaysTheSame.map((item, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Timeline */}
      <div className="mb-12" data-testid="section-timeline">
        <h2 className="text-xl font-serif mb-6 border-b pb-2">Where the transaction stands</h2>
        <ol className="relative border-l border-border ml-3 space-y-8">
          {data.timeline.map((m) => (
            <li key={m.id} className="ml-6">
              <span
                className={`absolute -left-[11px] bg-background rounded-full ${
                  m.status === 'current' ? 'text-info' : m.status === 'done' ? 'text-secondary' : 'text-muted-foreground'
                }`}
              >
                {m.status === 'done' && <CheckCircle2 className="w-[22px] h-[22px]" />}
                {m.status === 'current' && <CircleDot className="w-[22px] h-[22px]" />}
                {m.status === 'upcoming' && <Circle className="w-[22px] h-[22px]" />}
              </span>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                {m.dateLabel}
                {m.status === 'current' && (
                  <Badge variant="outline" className="ml-2 text-info border-info/40">In progress</Badge>
                )}
              </div>
              <h3 className="font-medium text-foreground">{m.title}</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{m.detail}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* Plain-English explainers */}
      <div className="mb-12" data-testid="section-explainers">
        <h2 className="text-xl font-serif mb-2 border-b pb-2">Your questions, in plain English</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Educational answers grounded in your documents — never advice about what you should do.
        </p>
        <Accordion type="single" collapsible className="bg-white rounded-xl border shadow-sm px-4">
          {data.explainers.map((ex) => (
            <AccordionItem key={ex.id} value={ex.id}>
              <AccordionTrigger className="text-left font-medium">{ex.question}</AccordionTrigger>
              <AccordionContent>
                <p className="text-muted-foreground leading-relaxed mb-3">{ex.answer}</p>
                <p className="text-xs text-muted-foreground">
                  Source:{' '}
                  <span className="font-medium text-foreground">
                    {ex.source.documentTitle} — {ex.source.sectionTitle}
                    {ex.source.page ? `, ${ex.source.page}` : ''}
                  </span>
                </p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      {/* What changed feed */}
      <div className="mb-12" data-testid="section-change-feed">
        <h2 className="text-xl font-serif mb-6 border-b pb-2">What has actually changed</h2>
        <div className="grid gap-4">
          {data.changeFeed.map((change) => (
            <div key={change.id} className="flex gap-4 p-4 rounded-lg bg-muted/30 border border-border/50">
              <div className="mt-1">
                {change.tone === 'positive' && <TrendingUp className="w-5 h-5 text-secondary" />}
                {change.tone === 'caution' && <TrendingDown className="w-5 h-5 text-warning" />}
                {change.tone === 'neutral' && <Minus className="w-5 h-5 text-muted-foreground" />}
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-0.5">
                  {change.dateLabel}
                </div>
                <h4 className="font-medium">{change.title}</h4>
                <p className="text-sm text-muted-foreground">{change.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Human handoff */}
      <Card className="border-l-4 border-l-info shadow-sm bg-white" data-testid="card-handoff">
        <CardContent className="p-6 md:p-8">
          <h3 className="font-serif text-xl mb-2">{data.handoff.title}</h3>
          <p className="text-muted-foreground mb-6 max-w-2xl">{data.handoff.detail}</p>
          <div className="flex flex-wrap gap-4 items-center">
            <Button asChild data-testid="button-schedule-advisor">
              <Link href={data.handoff.scheduleTarget}>{data.handoff.scheduleLabel}</Link>
            </Button>
            <Button asChild variant="outline" className="bg-white">
              <Link href={data.handoff.assistantTarget}>{data.handoff.assistantLabel}</Link>
            </Button>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="w-4 h-4" />
              <span>
                Contract Services: <span className="font-medium text-foreground">{data.handoff.servicePhone}</span>{' '}
                ({data.handoff.serviceHours})
              </span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-6">
            {data.handoff.advisorName}, {data.handoff.advisorFirm} — {data.handoff.advisorPhone}
          </p>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground mt-8 text-center">{data.prototypeLabel}</p>

      <ComprehensionWidget context={data.comprehensionContext} />
    </div>
  );
}

function TransitionSkeleton() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Skeleton className="h-6 w-64 mb-4" />
      <Skeleton className="h-16 w-3/4 mb-4" />
      <Skeleton className="h-6 w-1/2 mb-12" />
      <Skeleton className="h-40 w-full mb-12 rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}
