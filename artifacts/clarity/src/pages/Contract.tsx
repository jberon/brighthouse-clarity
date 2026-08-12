import { useGetContractStory, ExplainedValue, SourceRef } from '@workspace/api-client-react';
import { useAppStore, CUSTOMER_ID } from '@/lib/store';
import { ComprehensionWidget } from '@/components/shared/ComprehensionWidget';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ExternalLink, ShieldCheck, CheckCircle2, ChevronRight, FileText } from 'lucide-react';
import { Link } from 'wouter';

export default function ContractPage() {
  const { activePersonaId, simplifyPage, setSimplifyPage } = useAppStore();
  const { data: contract, isLoading, error } = useGetContractStory(CUSTOMER_ID);

  if (isLoading) return <ContractSkeleton />;
  if (error || !contract) return <div className="p-8 text-destructive">Failed to load contract.</div>;

  const renderSourceRef = (source: SourceRef | null) => {
    if (!source) return null;
    return (
      <Link href={`/documents?doc=${source.documentId}&sec=${source.sectionId}`} className="inline-flex items-center text-xs text-secondary hover:underline mt-2">
        <FileText className="w-3 h-3 mr-1" />
        Source: {source.documentTitle} {source.page ? `(Pg ${source.page})` : ''}
      </Link>
    );
  };

  const renderExplainedValue = (val: ExplainedValue) => (
    <div key={val.id} className="bg-white p-6 rounded-xl border border-border/50 shadow-sm flex flex-col h-full min-w-0">
      <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2 break-words">{val.label}</h3>
      <div className="text-3xl font-serif mb-3 break-words">
        {val.value}
        {val.isEstimate && <span className="ml-2 inline-block align-middle px-2 py-0.5 bg-muted text-xs font-sans rounded-full text-muted-foreground break-normal">Estimate</span>}
      </div>
      <p className="text-sm text-foreground leading-relaxed flex-1">{val.simpleTerms}</p>
      
      {!simplifyPage && val.preciseRule && (
        <div className="mt-4 pt-4 border-t text-xs text-muted-foreground leading-relaxed">
          <span className="font-semibold text-foreground block mb-1">The Rule:</span>
          {val.preciseRule}
        </div>
      )}
      {!simplifyPage && renderSourceRef(val.source)}
    </div>
  );

  // Easy-reading view: what you own, what it's worth, what it guarantees —
  // as a calm single column of plain sentences. No timeline, no rules, no fees
  // tables. Every detail is one flip away.
  if (simplifyPage) {
    const essentials = [...contract.values, ...contract.protections];
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 md:py-16 pb-36 sm:pb-24 animate-in fade-in duration-500">
        <div className="mb-10">
          <h1 className="text-3xl md:text-4xl font-serif mb-4">My Contract in Plain English</h1>
          <p className="text-xl text-muted-foreground leading-relaxed">
            You own a {contract.product.name} ({contract.product.productType}). Here is what it
            does for you, in plain words.
          </p>
        </div>

        <div className="mb-12 divide-y border rounded-xl bg-white shadow-sm" data-testid="list-simplified-essentials">
          {essentials.map((val) => (
            <div key={val.id} className="p-6 md:p-8 min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-2">
                <h3 className="font-medium text-lg break-words">{val.label}</h3>
                {val.value && (
                  <div className="text-2xl md:text-3xl font-serif break-words">
                    {val.value}
                    {val.isEstimate && <span className="ml-2 inline-block align-middle px-2 py-0.5 bg-muted text-xs font-sans rounded-full text-muted-foreground break-normal">Estimate</span>}
                  </div>
                )}
              </div>
              <p className="text-muted-foreground text-lg leading-relaxed">{val.simpleTerms}</p>
            </div>
          ))}
        </div>

        {contract.beneficiaryGapMessage && (
          <div className="mb-12 bg-warning/10 border border-warning/20 p-6 rounded-xl flex flex-col sm:flex-row gap-6 justify-between items-start sm:items-center">
            <div>
              <h3 className="text-lg font-medium text-foreground mb-1">Beneficiary Review</h3>
              <p className="text-muted-foreground">{contract.beneficiaryGapMessage}</p>
            </div>
            <Link href="/actions" className="shrink-0 bg-white text-foreground hover:bg-muted font-medium px-4 py-2 rounded-md border shadow-sm transition-colors">
              Update Beneficiaries
            </Link>
          </div>
        )}

        <div className="text-center border-t pt-8">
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
    <div className="max-w-5xl mx-auto px-4 py-8 md:py-12 pb-36 sm:pb-24">
      <div className="mb-12">
        <h1 className="text-3xl md:text-4xl font-serif mb-4">My Contract in Plain English</h1>
        <p className="text-xl text-muted-foreground max-w-2xl">
          You own a {contract.product.name} ({contract.product.productType}). 
          Here's a breakdown of how it's designed to work for you.
        </p>
      </div>

      {/* Timeline Visual */}
      <section className="mb-16">
        <h2 className="text-2xl font-serif mb-8">Your Journey</h2>
        <div className="relative">
          {/* Connecting line */}
          <div className="absolute top-[28px] left-8 right-8 h-1 bg-border rounded-full z-0 hidden md:block"></div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {contract.timeline.map((item, idx) => {
              const isToday = item.id === 'today';
              const isPast = item.order < 2; // Rough approximation for demo
              return (
                <div key={item.id} className="relative z-10">
                  <div className="flex flex-col md:items-center">
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center border-4 border-background mb-4 shadow-sm ${
                      isToday ? 'bg-secondary text-white ring-4 ring-secondary/20' : 
                      isPast ? 'bg-muted text-foreground' : 'bg-background border-2 border-dashed border-border'
                    }`}>
                      {isToday ? <CheckCircle2 className="w-6 h-6" /> : <span className="font-serif text-lg">{idx + 1}</span>}
                    </div>
                    <div className="md:text-center">
                      <h4 className="font-medium text-lg mb-1">{item.title}</h4>
                      <p className="text-sm font-medium text-secondary mb-2 uppercase tracking-wider">{item.date}</p>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.simpleTerms}</p>
                      {!simplifyPage && renderSourceRef(item.source)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Values Grid */}
      <section className="mb-16 bg-muted/20 -mx-4 px-4 py-12 md:-mx-8 md:px-8 border-y">
        <h2 className="text-2xl font-serif mb-8">Current Values</h2>
        <div className="grid md:grid-cols-2 gap-6">
          {contract.values.map(renderExplainedValue)}
        </div>
      </section>

      {/* How Protections Work */}
      <section className="mb-16">
        <div className="flex items-center gap-3 mb-8">
          <ShieldCheck className="w-8 h-8 text-secondary" />
          <h2 className="text-2xl font-serif">How your protection works</h2>
        </div>
        
        <div className="grid md:grid-cols-2 gap-8 mb-8">
          {contract.protections.map(renderExplainedValue)}
        </div>
        
        {contract.guaranteeImpacts.length > 0 && (
          <Card className="bg-secondary/5 border-secondary/20">
            <CardContent className="p-6">
              <h3 className="font-medium text-lg mb-4 text-secondary">Important things to know about your guarantees</h3>
              <ul className="space-y-4">
                {contract.guaranteeImpacts.map((impact, i) => (
                  <li key={i} className="flex gap-3">
                    <ChevronRight className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                    <div>
                      <span className="font-medium">{impact.action}</span>
                      <p className="text-muted-foreground text-sm mt-1">{impact.effect}</p>
                      {!simplifyPage && renderSourceRef(impact.source)}
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Beneficiaries Gap Callout */}
      {contract.beneficiaryGapMessage && (
        <div className="mb-16 bg-warning/10 border border-warning/20 p-6 rounded-xl flex flex-col sm:flex-row gap-6 justify-between items-start sm:items-center">
          <div>
            <h3 className="text-lg font-medium text-foreground mb-1">Beneficiary Review</h3>
            <p className="text-muted-foreground">{contract.beneficiaryGapMessage}</p>
          </div>
          <Link href="/actions" className="shrink-0 bg-white text-foreground hover:bg-muted font-medium px-4 py-2 rounded-md border shadow-sm transition-colors">
            Update Beneficiaries
          </Link>
        </div>
      )}

      {/* Glossary (Fees & Terms) */}
      <section>
        <h2 className="text-2xl font-serif mb-6">Details & Fees</h2>
        <Accordion type="single" collapsible className="w-full bg-white border rounded-xl px-4 shadow-sm">
          {contract.fees.map((fee) => (
            <AccordionItem key={fee.id} value={fee.id} className="last:border-0">
              <AccordionTrigger className="hover:no-underline font-medium text-lg">
                <div className="flex flex-col sm:flex-row sm:justify-between w-full pr-4 text-left gap-1 sm:gap-4">
                  <span className="break-words">{fee.label}</span>
                  <span className="font-serif shrink-0">{fee.value}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground leading-relaxed pt-2 pb-6">
                <p className="mb-3">{fee.simpleTerms}</p>
                {!simplifyPage && fee.preciseRule && (
                  <div className="pl-4 border-l-2 border-border mt-4 mb-2 text-sm">
                    {fee.preciseRule}
                  </div>
                )}
                {!simplifyPage && renderSourceRef(fee.source)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <ComprehensionWidget context="contract_overview" />
    </div>
  );
}

function ContractSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <Skeleton className="h-12 w-3/4 mb-4" />
      <Skeleton className="h-6 w-1/2 mb-16" />
      
      <Skeleton className="h-8 w-48 mb-8" />
      <div className="grid md:grid-cols-3 gap-8 mb-16">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-16">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}
