import { useState } from 'react';
import { useListIntents, useListServiceRequests, useCreateServiceRequest, ServiceRequest, Intent } from '@workspace/api-client-react';
import { useAppStore, CUSTOMER_ID } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Phone, Clock, FileText, CheckCircle2, ChevronRight, AlertCircle, FileEdit, HelpCircle, Minus } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'wouter';

export default function ActionsPage() {
  const { activePersonaId } = useAppStore();
  const { data: intents, isLoading: intentsLoading } = useListIntents();
  const { data: requests, isLoading: requestsLoading } = useListServiceRequests(CUSTOMER_ID);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 md:py-12 pb-24">
      <div className="mb-10">
        <h1 className="text-4xl font-serif mb-4">Action Concierge</h1>
        <p className="text-xl text-muted-foreground max-w-2xl">
          Track in-progress updates, or start a new request. We'll guide you through exactly what's needed.
        </p>
      </div>

      <Tabs defaultValue="tracking" className="w-full">
        <TabsList className="mb-8 bg-muted/50 w-full sm:w-auto p-1 border">
          <TabsTrigger value="tracking" className="flex-1 sm:flex-none">My Requests ({requests?.length || 0})</TabsTrigger>
          <TabsTrigger value="catalog" className="flex-1 sm:flex-none">Start New Action</TabsTrigger>
        </TabsList>

        <TabsContent value="tracking" className="space-y-6">
          {requestsLoading ? (
            <div className="space-y-4">{[1,2].map(i => <Skeleton key={i} className="h-64 w-full rounded-xl" />)}</div>
          ) : requests?.length === 0 ? (
            <div className="text-center py-20 border rounded-xl bg-white">
              <CheckCircle2 className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-30" />
              <h3 className="text-lg font-medium mb-2">All caught up</h3>
              <p className="text-muted-foreground">You don't have any open requests right now.</p>
            </div>
          ) : (
            requests?.map(req => <RequestTrackerCard key={req.id} request={req} />)
          )}
        </TabsContent>

        <TabsContent value="catalog">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {intentsLoading ? (
              [1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-48 rounded-xl" />)
            ) : (
              intents?.map(intent => <IntentCard key={intent.id} intent={intent} />)
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RequestTrackerCard({ request }: { request: ServiceRequest }) {
  const isUrgent = request.status === 'action_needed';
  const isDone = request.status === 'completed';

  return (
    <Card className={`overflow-hidden border ${isUrgent ? 'border-warning shadow-md' : 'shadow-sm'}`}>
      <div className={`px-6 py-4 flex justify-between items-center border-b ${isUrgent ? 'bg-warning/10' : 'bg-muted/30'}`}>
        <div>
          <h3 className="font-serif text-xl font-medium">{request.intentTitle}</h3>
          {request.confirmationNumber && <p className="text-xs font-mono text-muted-foreground mt-1">Ref: {request.confirmationNumber}</p>}
        </div>
        <Badge variant={isUrgent ? 'destructive' : isDone ? 'default' : 'secondary'} className="uppercase tracking-wider text-[10px]">
          {request.statusLabel}
        </Badge>
      </div>
      
      <CardContent className="p-0">
        <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x">
          
          {/* Timeline / Stages */}
          <div className="p-6 md:col-span-2">
            <h4 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-6">Progress</h4>
            <div className="relative">
              <div className="absolute top-0 bottom-0 left-[11px] w-0.5 bg-border z-0"></div>
              <div className="space-y-6">
                {request.stages.map((stage, i) => {
                  const isActive = stage.state === 'current';
                  const isDone = stage.state === 'complete';
                  return (
                    <div key={i} className="relative z-10 flex gap-4">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        isDone ? 'bg-secondary text-white' : 
                        isActive ? 'bg-background border-2 border-secondary text-secondary ring-4 ring-secondary/20' : 
                        'bg-background border-2 border-muted-foreground text-muted-foreground'
                      }`}>
                        {isDone ? <CheckCircle2 className="w-4 h-4" /> : <span className="w-2 h-2 rounded-full bg-current"></span>}
                      </div>
                      <div>
                        <p className={`font-medium ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>{stage.stage}</p>
                        {stage.date && <p className="text-xs text-muted-foreground mt-0.5">{stage.date}</p>}
                        {stage.detail && isActive && <p className="text-sm mt-2 text-foreground bg-muted/50 p-3 rounded-md border">{stage.detail}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action / Requirements */}
          <div className="p-6 bg-muted/5 flex flex-col justify-between">
            <div>
              <h4 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-4">Requirements</h4>
              <ul className="space-y-3 mb-6">
                {request.requirements.map(req => (
                  <li key={req.id} className="flex gap-2 text-sm">
                    {req.state === 'met' ? <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" /> : 
                     req.state === 'missing' ? <AlertCircle className="w-4 h-4 text-warning shrink-0" /> : 
                     <Minus className="w-4 h-4 text-muted-foreground shrink-0" />}
                    <span className={req.state === 'missing' ? 'font-medium text-foreground' : 'text-muted-foreground line-through'}>
                      {req.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            
            {isUrgent && (
              <Button className="w-full text-wrap h-auto py-3">
                {request.nextAction}
              </Button>
            )}
            
            {request.callReady && (
              <div className="mt-4 p-4 border rounded-lg bg-white shadow-sm">
                <div className="flex gap-2 items-center text-secondary font-medium mb-2">
                  <Phone className="w-4 h-4" /> Call Ready
                </div>
                <p className="text-xs text-muted-foreground mb-3">Have these ready before you call:</p>
                <ul className="text-xs font-mono bg-muted p-2 rounded mb-3 space-y-1">
                  {request.callReady.verificationItems.map((item, i) => <li key={i}>• {item}</li>)}
                </ul>
                <a href={`tel:${request.callReady.phone}`} className="font-medium text-lg flex items-center justify-center bg-secondary/10 text-secondary py-2 rounded">
                  {request.callReady.phone}
                </a>
              </div>
            )}
          </div>

        </div>
      </CardContent>
    </Card>
  );
}

function IntentCard({ intent }: { intent: Intent }) {
  const { activePersonaId } = useAppStore();
  const createMutation = useCreateServiceRequest();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleStart = () => {
    // In a real app this would route to a specific flow form
    // For demo, we just create a draft request
    createMutation.mutate({
      customerId: CUSTOMER_ID,
      data: {
        intentId: intent.id,
        draft: true,
        payload: {}
      }
    }, {
      onSuccess: () => {
        toast({ title: "Flow started", description: "Navigating to guided form..." });
        queryClient.invalidateQueries({ queryKey: ['listServiceRequests'] });
        // Simulating routing by switching tabs via reload is clunky, just toast for demo
      }
    });
  };

  return (
    <Card className="flex flex-col hover:border-secondary/50 transition-colors h-full">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start mb-2">
          <Badge variant="outline" className="bg-muted font-normal text-xs capitalize">{intent.category.replace('_', ' ')}</Badge>
          {intent.digitalEligible ? <FileEdit className="w-4 h-4 text-muted-foreground" /> : <Phone className="w-4 h-4 text-muted-foreground" />}
        </div>
        <CardTitle className="font-serif text-lg leading-tight">{intent.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 pb-4">
        <p className="text-sm text-muted-foreground mb-4">{intent.description}</p>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1"><Clock className="w-3 h-3"/> {intent.estimatedTime}</div>
          <div className="flex items-center gap-1"><FileText className="w-3 h-3"/> {intent.requiredDocuments.length} docs needed</div>
        </div>
      </CardContent>
      <CardFooter>
        <Button 
          variant={intent.digitalEligible ? "default" : "secondary"} 
          className="w-full justify-between"
          onClick={handleStart}
          disabled={createMutation.isPending}
        >
          {intent.digitalEligible ? "Start Online" : "View Call Guide"}
          <ChevronRight className="w-4 h-4 opacity-50" />
        </Button>
      </CardFooter>
    </Card>
  );
}
