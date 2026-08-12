import { useState, type Dispatch, type SetStateAction } from 'react';
import { useListScenarioTypes, useRunScenario, useListScenarios, useSaveScenario, useShareScenario, getListScenariosQueryKey, ScenarioType, ScenarioInput, ScenarioResult } from '@workspace/api-client-react';
import { useAppStore, CUSTOMER_ID } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Sparkles, ArrowRight, Save, Share, AlertTriangle, TrendingUp, TrendingDown, BookOpen, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

export default function ExplorePage() {
  const { activePersonaId } = useAppStore();
  const { data: types, isLoading: typesLoading } = useListScenarioTypes();
  const { data: savedScenarios, isLoading: savedLoading } = useListScenarios(CUSTOMER_ID);
  
  const [activeTypeId, setActiveTypeId] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<ScenarioResult | null>(null);

  if (typesLoading) return <ExploreSkeleton />;
  if (!types) return <div className="p-8">Failed to load scenarios.</div>;

  const activeType = types.find(t => t.id === activeTypeId);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12 pb-24">
      <div className="mb-10 text-center max-w-3xl mx-auto">
        <Sparkles className="w-10 h-10 text-secondary mx-auto mb-4" />
        <h1 className="text-3xl md:text-4xl font-serif mb-4">What happens if?</h1>
        <p className="text-lg text-muted-foreground">
          Explore educational estimates of how market changes and life events might affect your contract. 
          <span className="block mt-2 font-medium text-foreground">These are estimates for educational purposes only, not financial advice.</span>
        </p>
      </div>

      <Tabs defaultValue="explore" className="w-full">
        <div className="flex justify-center mb-8">
          <TabsList>
            <TabsTrigger value="explore">Explore Scenarios</TabsTrigger>
            <TabsTrigger value="saved">Saved & Shared ({savedScenarios?.length || 0})</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="explore" className="mt-0">
          {!activeTypeId ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {types.map(type => (
                <Card 
                  key={type.id} 
                  className="hover:shadow-md transition-all cursor-pointer group border-border/50 hover:border-secondary/30"
                  onClick={() => {
                    setActiveTypeId(type.id);
                    setActiveResult(null);
                  }}
                >
                  <CardHeader>
                    <CardTitle className="font-serif text-xl group-hover:text-secondary transition-colors">
                      {type.question}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground text-sm">{type.description}</p>
                  </CardContent>
                  <CardFooter className="pt-0">
                    <span className="text-sm font-medium text-secondary flex items-center group-hover:underline">
                      Simulate <ArrowRight className="w-4 h-4 ml-1" />
                    </span>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="animate-in fade-in zoom-in-95 duration-300">
              <Button variant="ghost" onClick={() => {setActiveTypeId(null); setActiveResult(null)}} className="mb-6 -ml-4">
                &larr; Back to all scenarios
              </Button>
              
              <div className="grid lg:grid-cols-12 gap-8">
                <div className="lg:col-span-4">
                  {activeType && (
                    <ScenarioForm 
                      type={activeType} 
                      onResult={(res) => setActiveResult(res)} 
                    />
                  )}
                </div>
                <div className="lg:col-span-8">
                  {activeResult ? (
                    <ScenarioOutput result={activeResult} onResultUpdate={setActiveResult} />
                  ) : (
                    <div className="h-full min-h-[400px] border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center text-muted-foreground p-8 text-center bg-muted/10">
                      <Sparkles className="w-12 h-12 mb-4 opacity-20" />
                      <p className="text-lg font-medium mb-2">Configure parameters and run the simulation</p>
                      <p className="max-w-md">The educational estimate will appear here based on your contract's specific rules and current values.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="saved">
          {savedLoading ? <Skeleton className="h-64 w-full" /> : 
           savedScenarios?.length === 0 ? (
            <div className="text-center py-20 border rounded-xl bg-muted/10">
              <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No saved scenarios yet</h3>
              <p className="text-muted-foreground">Run a scenario and save it to view it here later.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {savedScenarios?.map(scenario => (
                <Card key={scenario.id}>
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                      <span className="text-xs font-medium bg-muted px-2 py-1 rounded-sm uppercase tracking-wider w-fit">{scenario.calculationTimestamp}</span>
                      {scenario.sharedWithAdvisor && (
                        <span className="text-xs font-medium bg-secondary/10 text-secondary px-2 py-1 rounded-sm flex items-center w-fit">
                          <Share className="w-3 h-3 mr-1" /> Shared
                        </span>
                      )}
                    </div>
                    <CardTitle className="font-serif text-lg">{scenario.question}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm mb-4 line-clamp-2">{scenario.narrative}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                      {scenario.assumptions.slice(0,2).map((a, i) => (
                        <div key={i} className="bg-muted/30 p-2 rounded border min-w-0">
                          <span className="text-muted-foreground block text-xs truncate">{a.label}</span>
                          <span className="font-medium break-words">{a.value}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button variant="outline" className="w-full" onClick={() => setActiveResult(scenario)}>
                      View Full Result
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ScenarioForm({ type, onResult }: { type: ScenarioType, onResult: (res: ScenarioResult) => void }) {
  const { activePersonaId } = useAppStore();
  const runMutation = useRunScenario();
  
  // Initialize state with default values
  const [params, setParams] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    type.parameters.forEach(p => initial[p.name] = p.defaultValue);
    return initial;
  });

  const handleRun = () => {
    runMutation.mutate({
      customerId: CUSTOMER_ID,
      data: {
        scenarioTypeId: type.id,
        parameters: params
      }
    }, {
      onSuccess: (data) => onResult(data)
    });
  };

  return (
    <Card className="border-secondary/20 shadow-md bg-white">
      <CardHeader className="bg-muted/20 border-b">
        <CardTitle className="font-serif text-xl">{type.title}</CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        {type.parameters.map(param => (
          <div key={param.name} className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
              <Label htmlFor={param.name} className="text-base font-medium">{param.label}</Label>
              <span className="font-mono bg-muted px-2 py-1 rounded text-sm w-fit break-words">
                {params[param.name]} {param.unit}
              </span>
            </div>
            
            {param.kind === 'percent' || param.kind === 'amount' || param.kind === 'age' ? (
              <div className="pt-2">
                <Slider 
                  min={param.min || 0} 
                  max={param.max || 100} 
                  step={param.step || 1}
                  value={[parseFloat(params[param.name])]}
                  onValueChange={(vals) => setParams(prev => ({...prev, [param.name]: vals[0].toString()}))}
                  className="py-4"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>{param.min}{param.unit}</span>
                  <span>{param.max}{param.unit}</span>
                </div>
              </div>
            ) : (
              <Input 
                id={param.name}
                value={params[param.name]}
                onChange={(e) => setParams(prev => ({...prev, [param.name]: e.target.value}))}
              />
            )}
          </div>
        ))}
      </CardContent>
      <CardFooter className="p-6 pt-0">
        <Button 
          className="w-full text-lg h-12" 
          onClick={handleRun}
          disabled={runMutation.isPending}
        >
          {runMutation.isPending ? 'Calculating...' : 'Run Simulation'}
        </Button>
      </CardFooter>
    </Card>
  );
}

function ScenarioOutput({ result, onResultUpdate }: { result: ScenarioResult, onResultUpdate?: Dispatch<SetStateAction<ScenarioResult | null>> }) {
  const { activePersonaId } = useAppStore();
  const shareMutation = useShareScenario();
  const saveMutation = useSaveScenario();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleSave = () => {
    saveMutation.mutate({
      customerId: CUSTOMER_ID,
      scenarioId: result.id,
    }, {
      onSuccess: (data) => {
        toast({ title: "Scenario saved", description: "Find it anytime under Saved & Shared." });
        queryClient.invalidateQueries({ queryKey: getListScenariosQueryKey(CUSTOMER_ID) });
        // Monotonic merge: only flip this flag — never clobber a concurrent share.
        onResultUpdate?.(prev => prev && prev.id === data.id ? { ...prev, saved: true } : prev);
      }
    });
  };

  const handleShare = () => {
    shareMutation.mutate({
      customerId: CUSTOMER_ID,
      scenarioId: result.id,
      data: { consent: true, note: "I'd like to discuss these scenario results in our next meeting." }
    }, {
      onSuccess: () => {
        toast({ title: "Shared with Advisor", description: "Robert has been notified and can see this scenario." });
        queryClient.invalidateQueries({ queryKey: getListScenariosQueryKey(CUSTOMER_ID) });
        // Monotonic merge: only flip this flag — never clobber a concurrent save.
        onResultUpdate?.(prev => prev && prev.id === result.id ? { ...prev, sharedWithAdvisor: true } : prev);
      }
    });
  };

  return (
    <div className="bg-white border rounded-xl shadow-lg overflow-hidden animate-in fade-in slide-in-from-bottom-4">
      {/* Education Banner */}
      <div className="bg-warning/10 border-b border-warning/20 px-6 py-3 flex gap-3 items-start sm:items-center text-sm text-foreground">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 sm:mt-0" />
        <p className="min-w-0 break-words"><strong>Estimate only.</strong> These figures are simulated for educational purposes and do not guarantee future performance.</p>
      </div>

      <div className="p-6 md:p-8">
        <h2 className="text-2xl md:text-3xl font-serif mb-6 leading-tight break-words">{result.narrative}</h2>
        
        {/* Outcomes Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-10">
          {result.outcomes.map((outcome, i) => (
            <div key={i} className="border p-5 rounded-lg bg-muted/10 relative overflow-hidden">
              {outcome.isEstimate && (
                <div className="absolute top-0 right-0 bg-muted px-2 py-1 text-xs uppercase tracking-wider font-medium text-muted-foreground rounded-bl">
                  Estimate
                </div>
              )}
              <h4 className="text-sm font-medium text-muted-foreground mb-2 break-words">{outcome.label}</h4>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-3">
                <div className="text-3xl font-serif break-words">{outcome.after}</div>
                {outcome.before && outcome.before !== outcome.after && (
                  <div className="text-sm text-muted-foreground line-through pb-1 opacity-60 break-words">was {outcome.before}</div>
                )}
              </div>
              <p className="text-sm text-foreground leading-relaxed">{outcome.explanation}</p>
            </div>
          ))}
        </div>

        {/* Considerations */}
        <div className="mb-10">
          <h3 className="font-medium text-lg mb-4">Things to keep in mind</h3>
          <ul className="space-y-3">
            {result.considerations.map((c, i) => (
              <li key={i} className="flex gap-3 text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0 mt-2"></div>
                <div className="min-w-0 break-words">{c}</div>
              </li>
            ))}
          </ul>
        </div>

        {/* Actions */}
        <div className="border-t pt-6 flex flex-col sm:flex-row gap-4 justify-between items-center bg-muted/5 -mx-8 -mb-8 p-8">
          <div className="text-sm text-muted-foreground">
            {result.confidence.level === 'low' && (
              <span className="flex items-center text-warning"><AlertTriangle className="w-4 h-4 mr-1"/> Low confidence estimate due to extreme inputs.</span>
            )}
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <Button
              variant="outline"
              className="flex-1 sm:flex-none"
              onClick={handleSave}
              disabled={saveMutation.isPending || shareMutation.isPending || result.saved}
              data-testid="button-save-scenario"
            >
              {result.saved ? <Check className="w-4 h-4 mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              {result.saved ? 'Saved' : saveMutation.isPending ? 'Saving…' : 'Save'}
            </Button>
            <Button 
              className="flex-1 sm:flex-none bg-secondary hover:bg-secondary/90 text-white"
              onClick={handleShare}
              disabled={shareMutation.isPending || saveMutation.isPending || result.sharedWithAdvisor}
            >
              <Share className="w-4 h-4 mr-2" /> 
              {result.sharedWithAdvisor ? 'Shared' : 'Share with Advisor'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExploreSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <Skeleton className="h-12 w-64 mx-auto mb-12" />
      <div className="grid md:grid-cols-3 gap-6">
        {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-48 rounded-xl" />)}
      </div>
    </div>
  );
}
