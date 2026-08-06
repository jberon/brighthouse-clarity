import { useGetAdvisorClient, useCreateClientExplanation } from '@workspace/api-client-react';
import { useParams, Link } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, BrainCircuit, FileText, CheckCircle2, ChevronRight, Share, Copy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAppStore, ADVISOR_ID } from '@/lib/store';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdvisorClientPage() {
  const { id } = useParams<{ id: string }>();
  const { activePersonaId } = useAppStore();
  const { data: detail, isLoading } = useGetAdvisorClient(ADVISOR_ID, id || '');
  const generateExplanation = useCreateClientExplanation();
  const [explanationDraft, setExplanationDraft] = useState<string | null>(null);
  const { toast } = useToast();

  if (isLoading) return <div className="p-8">Loading client...</div>;
  if (!detail) return <div className="p-8">Client not found</div>;

  const handleGenerate = (topic: string) => {
    generateExplanation.mutate({
      advisorId: ADVISOR_ID,
      customerId: id || '',
      data: { topic, audienceNote: `Client age ${detail?.client.age}, product ${detail?.client.product}` }
    }, {
      onSuccess: (res) => {
        setExplanationDraft(res.emailDraft);
        toast({ title: "Explanation generated", description: "Ready for your review." });
      }
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 bg-slate-50 min-h-screen">
      <div className="mb-6">
        <Button variant="ghost" asChild className="-ml-4 text-muted-foreground mb-2">
          <Link href="/advisor"><ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard</Link>
        </Button>
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-serif mb-1">{detail.client.name}</h1>
            <p className="text-muted-foreground flex items-center gap-3">
              <span>{detail.client.product}</span>
              <span className="w-1 h-1 rounded-full bg-border"></span>
              <span>Age {detail.client.age}</span>
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-serif">{detail.client.contractValue}</div>
            <div className="text-sm text-secondary font-medium uppercase tracking-wider">{detail.client.status}</div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left Col */}
        <div className="lg:col-span-2 space-y-8">
          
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
                    <div className="font-medium font-mono text-sm">{fact.value}</div>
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

              {explanationDraft && !generateExplanation.isPending && (
                <div className="mt-6 border rounded-lg bg-white overflow-hidden shadow-sm animate-in fade-in">
                  <div className="bg-muted px-4 py-2 border-b flex justify-between items-center">
                    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Draft Email</span>
                    <Button variant="ghost" size="sm" className="h-8" onClick={() => {
                      navigator.clipboard.writeText(explanationDraft);
                      toast({ title: "Copied to clipboard" });
                    }}>
                      <Copy className="w-3 h-3 mr-1" /> Copy
                    </Button>
                  </div>
                  <div className="p-4 text-sm whitespace-pre-wrap font-sans text-foreground">
                    {explanationDraft}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

        </div>

        {/* Right Col */}
        <div className="space-y-8">
          
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-serif">Shared Scenarios</CardTitle>
            </CardHeader>
            <div className="divide-y border-t">
              {detail.scenarioHistory.filter(s => s.shared).map((s, i) => (
                <div key={i} className="p-4 hover:bg-muted/20">
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-medium text-sm">{s.title}</span>
                    <span className="text-[10px] text-muted-foreground">{s.date}</span>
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
