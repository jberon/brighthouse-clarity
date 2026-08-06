import { useGetDemoScript, useResetDemo } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ChevronRight, ChevronLeft, PlayCircle, RefreshCw, Eye } from 'lucide-react';
import { Link } from 'wouter';
import { useAppStore } from '@/lib/store';

export default function DemoPage() {
  const { data: script, isLoading } = useGetDemoScript();
  const resetMutation = useResetDemo();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const { setActivePersonaId } = useAppStore();

  if (isLoading || !script) return <div className="p-8">Loading script...</div>;

  const steps = script.steps;
  const currentStep = steps[currentStepIdx];
  const isLast = currentStepIdx === steps.length - 1;

  const handleReset = () => {
    resetMutation.mutate(undefined, {
      onSuccess: () => {
        // Drop every cached server response so no pre-reset data (drafts, attention items,
        // audit entries) survives the reset anywhere in the app.
        queryClient.invalidateQueries();
        toast({ title: "Your world has been reset", description: "Your private copy of the synthetic world is back to baseline — other accounts are untouched." });
        setCurrentStepIdx(0);
        setActivePersonaId(null);
      }
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 h-[calc(100vh-80px)] flex flex-col">
      <div className="flex justify-between items-center mb-6 shrink-0">
        <div>
          <h1 className="text-3xl font-serif mb-1">{script.title}</h1>
          <p className="text-muted-foreground">{script.subtitle}</p>
        </div>
        <Button variant="outline" onClick={handleReset} disabled={resetMutation.isPending} className="bg-white">
          <RefreshCw className="w-4 h-4 mr-2" /> Reset my world
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 flex-1 min-h-0">
        {/* Main Presentation Area */}
        <Card className="lg:col-span-2 shadow-md flex flex-col bg-white overflow-hidden">
          <div className="bg-primary text-primary-foreground p-6 shrink-0 flex justify-between items-center">
            <h2 className="text-2xl font-serif">Step {currentStep.order}: {currentStep.title}</h2>
          </div>
          
          <div className="p-8 flex-1 overflow-y-auto text-lg leading-relaxed">
            <p className="mb-8">{currentStep.narration}</p>
            
            <div className="bg-muted/20 p-6 rounded-xl border border-border/50">
              <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-4">Key Highlight to Point Out</h3>
              <p>{currentStep.highlight}</p>
            </div>
          </div>

          <div className="p-6 border-t bg-muted/10 shrink-0 flex justify-between items-center">
            <Button 
              variant="ghost" 
              onClick={() => setCurrentStepIdx(prev => Math.max(0, prev - 1))}
              disabled={currentStepIdx === 0}
            >
              <ChevronLeft className="w-4 h-4 mr-2" /> Previous
            </Button>
            
            {currentStep.route && (
              <Button asChild className="bg-secondary hover:bg-secondary/90 text-white" onClick={() => setActivePersonaId('linda-walker')}>
                <Link href={currentStep.route} target="_blank">
                  <Eye className="w-4 h-4 mr-2" /> Open {currentStep.route}
                </Link>
              </Button>
            )}

            {!isLast ? (
              <Button onClick={() => setCurrentStepIdx(prev => prev + 1)}>
                Next Step <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <div className="font-medium text-secondary flex items-center">End of Demo</div>
            )}
          </div>
        </Card>

        {/* Presenter Notes */}
        <Card className="shadow-sm flex flex-col bg-slate-50 border-l-4 border-l-accent hidden lg:flex">
          <div className="p-6 border-b shrink-0">
            <h3 className="font-serif text-xl flex items-center gap-2">
              <PlayCircle className="w-5 h-5 text-accent" />
              Presenter Notes
            </h3>
          </div>
          <div className="p-6 flex-1 overflow-y-auto space-y-4">
            <div><strong className="text-sm uppercase tracking-wider text-muted-foreground block mb-1">Customer Pain</strong><p className="text-sm">{currentStep.presenterNotes.customerPain}</p></div>
            <div><strong className="text-sm uppercase tracking-wider text-muted-foreground block mb-1">Product Decision</strong><p className="text-sm">{currentStep.presenterNotes.productDecision}</p></div>
            <div><strong className="text-sm uppercase tracking-wider text-muted-foreground block mb-1">Organizational Value</strong><p className="text-sm">{currentStep.presenterNotes.organizationalValue}</p></div>
            <div><strong className="text-sm uppercase tracking-wider text-muted-foreground block mb-1">Measurable Outcome</strong><p className="text-sm">{currentStep.presenterNotes.measurableOutcome}</p></div>
            <div><strong className="text-sm uppercase tracking-wider text-muted-foreground block mb-1">Anticipated Question</strong><p className="text-sm">{currentStep.presenterNotes.executiveQuestion}</p></div>
          </div>
        </Card>
      </div>
    </div>
  );
}
