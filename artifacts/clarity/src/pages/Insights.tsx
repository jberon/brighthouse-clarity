import { useGetInsightsOverview, useGetInsightsVoice } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, TrendingUp, TrendingDown, Users, Zap, MessageSquare } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, Tooltip } from 'recharts'; // generic usage

export default function InsightsPage() {
  const { data: overview, isLoading } = useGetInsightsOverview();
  const { data: voice } = useGetInsightsVoice();

  if (isLoading || !overview) return <div className="p-8">Loading insights...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 bg-slate-50 min-h-screen pb-24">
      {/* Live Signals Strip */}
      <div className="mb-8 flex gap-4 overflow-x-auto pb-2 no-scrollbar">
        <div className="shrink-0 flex items-center bg-foreground text-background px-4 py-2 rounded-full text-sm font-medium">
          <Activity className="w-4 h-4 mr-2 animate-pulse text-secondary" />
          Live Platform Signals
        </div>
        {overview.liveSignals.map(sig => (
          <div key={sig.id} className="shrink-0 flex items-center bg-white border shadow-sm px-4 py-2 rounded-full text-sm">
            <span className="font-medium mr-2">{sig.event}:</span>
            <span className="text-muted-foreground">{sig.detail}</span>
            <span className="text-[10px] ml-3 text-muted-foreground opacity-60">{sig.time}</span>
          </div>
        ))}
      </div>

      <div className="mb-8">
        <h1 className="text-4xl font-serif mb-3">{overview.headline.title}</h1>
        <p className="text-xl text-muted-foreground">{overview.headline.detail}</p>
      </div>

      <div className="grid md:grid-cols-4 gap-6 mb-12">
        {overview.metrics.map(metric => (
          <Card key={metric.id} className="bg-white shadow-sm border-border/60">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{metric.label}</span>
                {metric.trend === 'up' ? <TrendingUp className="w-4 h-4 text-secondary" /> : <TrendingDown className="w-4 h-4 text-warning" />}
              </div>
              <div className="text-3xl font-serif mb-1">{metric.value}</div>
              <div className="text-sm flex justify-between items-center">
                <span className={metric.tone === 'positive' ? 'text-secondary font-medium' : metric.tone === 'negative' ? 'text-warning font-medium' : 'text-muted-foreground'}>
                  {metric.change}
                </span>
                <span className="text-xs text-muted-foreground">{metric.detail}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-8 mb-12">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Top Clarification Needs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {overview.misunderstoodTerms.map((term, i) => (
                <div key={i} className="flex justify-between items-center">
                  <div>
                    <h4 className="font-medium">{term.term}</h4>
                    <p className="text-xs text-muted-foreground">{term.lookups} inquiries</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-secondary">{term.clarityGain}</div>
                    <div className="text-[10px] uppercase text-muted-foreground">Post-explanation clarity</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-l-4 border-l-secondary">
          <CardHeader>
            <CardTitle className="font-serif text-xl flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-secondary" />
              Voice of Customer Themes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {voice?.themes.slice(0,3).map(theme => (
                <div key={theme.id}>
                  <div className="flex justify-between items-end mb-3 border-b pb-2">
                    <h4 className="font-medium text-lg">{theme.theme}</h4>
                    <span className="text-sm text-muted-foreground">{theme.sentiment} sentiment</span>
                  </div>
                  <div className="bg-muted/20 p-4 rounded-lg border border-border/50 text-sm font-serif italic text-foreground leading-relaxed">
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
