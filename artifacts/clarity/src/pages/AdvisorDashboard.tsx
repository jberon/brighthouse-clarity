import { useGetAdvisorDashboard, useListAdvisorClients } from '@workspace/api-client-react';
import { useAppStore, ADVISOR_ID } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Link } from 'wouter';
import { Users, AlertTriangle, ArrowRight, Activity, MessageSquare, Clock } from 'lucide-react';

export default function AdvisorDashboardPage() {
  const { activePersonaId } = useAppStore();
  const { data: dashboard, isLoading } = useGetAdvisorDashboard(ADVISOR_ID);
  const { data: clients } = useListAdvisorClients(ADVISOR_ID);

  if (isLoading) return <div className="p-8">Loading dashboard...</div>;
  if (!dashboard) return <div className="p-8">Error loading dashboard</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 bg-slate-50 min-h-screen">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-serif mb-2">Good morning, {dashboard.advisor.name.split(' ')[0]}</h1>
          <p className="text-muted-foreground">{dashboard.advisor.firm} • {dashboard.advisor.roleLabel}</p>
        </div>
        <div className="text-xs bg-white px-3 py-1.5 rounded-full border shadow-sm font-medium text-muted-foreground">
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
                    <CardContent className="p-4 flex justify-between items-center">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-foreground">{item.clientName}</span>
                          <Badge variant="outline" className="text-[10px] py-0">{item.category}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{item.reason}</p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-muted-foreground opacity-50" />
                    </CardContent>
                  </Card>
                </Link>
              ))}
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
                  <div key={i} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded bg-secondary/10 flex items-center justify-center shrink-0 text-secondary">
                        <Activity className="w-5 h-5" />
                      </div>
                      <div>
                        <Link href={`/advisor/client/${activity.clientId}`} className="font-medium hover:underline text-foreground block">
                          {activity.clientName}
                        </Link>
                        <p className="text-sm text-muted-foreground">Explored: {activity.scenarioTitle}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      {activity.shared && <Badge variant="secondary" className="mb-1 text-[10px]">Shared with you</Badge>}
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
              <MessageSquare className="w-5 h-5 text-muted-foreground" />
              Handoffs & Questions
            </h2>
            <Card className="shadow-sm">
              <div className="divide-y">
                {dashboard.recentQuestions.map((q, i) => (
                  <div key={i} className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <Link href={`/advisor/client/${q.clientId}`} className="font-medium text-sm hover:underline">{q.clientName}</Link>
                      <span className="text-[10px] text-muted-foreground">{q.date}</span>
                    </div>
                    <p className="text-sm text-muted-foreground italic">"{q.question}"</p>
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
                    <div className="font-medium text-sm mb-1">{c.name}</div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{c.product}</span>
                      <span className="font-mono text-foreground">{c.contractValue}</span>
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
