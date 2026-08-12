import { useState } from 'react';
import { useListStatements, useGetStatementExplanation, StatementSummary } from '@workspace/api-client-react';
import { useAppStore, CUSTOMER_ID } from '@/lib/store';
import { ComprehensionWidget } from '@/components/shared/ComprehensionWidget';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Download, TrendingUp, TrendingDown, Minus, Info, Calculator, ChevronDown, ChevronUp } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

export default function StatementsPage() {
  const { activePersonaId } = useAppStore();
  const { data: statements, isLoading } = useListStatements(CUSTOMER_ID);
  const [selectedStatementId, setSelectedStatementId] = useState<string | null>(null);

  // Auto-select most recent statement when loaded
  if (!isLoading && statements && statements.length > 0 && !selectedStatementId) {
    setSelectedStatementId(statements[0].id);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12 pb-36 sm:pb-24 flex flex-col md:flex-row gap-8">
      {/* Sidebar List */}
      <div className="w-full md:w-80 shrink-0">
        <h1 className="text-2xl md:text-3xl font-serif mb-6">Statements</h1>
        
        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <Skeleton key={i} className="h-24 w-full rounded-lg" />)}
          </div>
        ) : (
          <div className="space-y-3">
            {statements?.map(stmt => (
              <button
                key={stmt.id}
                onClick={() => setSelectedStatementId(stmt.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all ${
                  selectedStatementId === stmt.id 
                    ? 'bg-secondary/5 border-secondary shadow-sm' 
                    : 'bg-white hover:bg-muted border-transparent'
                }`}
              >
                <div className="font-medium text-foreground mb-1">{stmt.periodLabel}</div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Issued {stmt.issuedDate}</div>
                <div className="text-sm text-secondary truncate">{stmt.highlight}</div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Detail View */}
      <div className="flex-1 bg-white border rounded-xl shadow-sm min-h-[600px]">
        {selectedStatementId ? (
          <StatementDetail statementId={selectedStatementId} />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground p-8 text-center">
            Select a statement to view its explanation
          </div>
        )}
      </div>
    </div>
  );
}

function StatementDetail({ statementId }: { statementId: string }) {
  const { activePersonaId, simplifyPage, setSimplifyPage } = useAppStore();
  const { data: detail, isLoading, error } = useGetStatementExplanation(CUSTOMER_ID, statementId);

  if (isLoading) return <div className="p-8"><Skeleton className="h-8 w-2/3 mb-6" /><Skeleton className="h-40 w-full mb-6" /></div>;
  if (error || !detail) return <div className="p-8 text-destructive">Failed to load statement explanation.</div>;

  return (
    <div className="p-6 md:p-10 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:justify-between items-start mb-8 gap-4">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-secondary uppercase tracking-wider mb-2">{detail.periodLabel}</h2>
          <h3 className="text-2xl md:text-3xl font-serif text-foreground leading-tight break-words">{detail.headline}</h3>
        </div>
        <Button variant="outline" size="sm" className="shrink-0 hidden sm:flex">
          <Download className="w-4 h-4 mr-2" />
          PDF
        </Button>
      </div>

      {/* What Changed */}
      <div className="mb-12">
        <h4 className="text-lg font-serif mb-6 border-b pb-2">What changed in this period</h4>
        <div className="space-y-6">
          {detail.whatChanged.map((change, idx) => {
            const Icon = change.direction === 'up' ? TrendingUp : change.direction === 'down' ? TrendingDown : Minus;
            const iconColor = change.direction === 'up' ? 'text-secondary' : change.direction === 'down' ? 'text-warning' : 'text-muted-foreground';
            
            return (
              <div key={idx} className="bg-muted/30 rounded-lg p-5 border border-border/50">
                <div className="flex items-start gap-4 mb-4">
                  <div className={`p-2 rounded-full bg-white shadow-sm mt-1 shrink-0 ${iconColor}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h5 className="font-medium text-lg mb-1">{change.label}</h5>
                    <p className="text-muted-foreground mb-4">{change.explanation}</p>
                    
                    {simplifyPage ? (
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="text-2xl font-serif break-words">{change.after}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${change.direction === 'up' ? 'bg-secondary/10 text-secondary' : change.direction === 'down' ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground'}`}>
                          {change.delta}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm font-mono bg-white p-3 rounded-md border shadow-sm inline-flex max-w-full">
                        <div className="text-muted-foreground line-through opacity-70 break-words">{change.before}</div>
                        <div className="text-border shrink-0">→</div>
                        <div className="font-bold text-foreground break-words">{change.after}</div>
                        <div className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-sans ${change.direction === 'up' ? 'bg-secondary/10 text-secondary' : change.direction === 'down' ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground'}`}>
                          {change.delta}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Why it changed */}
      {!simplifyPage && (
      <div className="mb-12">
        <h4 className="text-lg font-serif mb-6 border-b pb-2">Why it happened</h4>
        <div className="grid sm:grid-cols-2 gap-6">
          {detail.whyItChanged.map((reason, idx) => (
            <Card key={idx} className="bg-card shadow-none">
              <CardContent className="p-5">
                <h5 className="font-medium mb-2">{reason.title}</h5>
                <p className="text-sm text-muted-foreground">{reason.detail}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      )}

      {/* Show me the math */}
      {!simplifyPage && detail.math && detail.math.length > 0 && (
        <div className="mb-12">
          <h4 className="text-lg font-serif mb-6 border-b pb-2">Show me the math</h4>
          {detail.math.map((calc, idx) => (
            <Collapsible key={idx} className="border rounded-lg mb-4 bg-white overflow-hidden">
              <CollapsibleTrigger className="flex items-center justify-between w-full p-4 hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3">
                  <Calculator className="w-5 h-5 text-secondary" />
                  <span className="font-medium text-left">{calc.label}</span>
                </div>
                <ChevronDown className="w-5 h-5 text-muted-foreground" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="p-4 pt-0 border-t bg-muted/10">
                  <div className="text-sm font-mono text-center p-4 bg-white border rounded mb-4 overflow-x-auto">
                    {calc.formula} = <strong className="text-secondary">{calc.result}</strong>
                  </div>
                  <div className="text-sm text-muted-foreground grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {calc.inputs.map((input, i) => (
                      <div key={i} className="flex flex-col sm:flex-row sm:justify-between border-b pb-1 gap-1 sm:gap-4 min-w-0">
                        <span className="truncate">{input.label}:</span>
                        <span className="font-medium text-foreground break-words">{input.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      )}

      {/* Action Needed */}
      {detail.actionNeeded.required && (
        <div className="bg-warning/10 border-l-4 border-warning p-5 rounded-r-lg mb-8">
          <h4 className="font-medium text-foreground flex items-center gap-2 mb-2">
            <Info className="w-5 h-5" />
            Action Requested
          </h4>
          <p className="text-sm text-muted-foreground">{detail.actionNeeded.detail}</p>
          <Button variant="outline" className="mt-4 bg-white">Go to Actions</Button>
        </div>
      )}

      {simplifyPage && (
        <div className="text-center mb-8">
          <button
            className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
            onClick={() => setSimplifyPage(false)}
            data-testid="button-see-every-detail"
          >
            See every detail
          </button>
        </div>
      )}

      <ComprehensionWidget context={`statement_${statementId}`} />
    </div>
  );
}
