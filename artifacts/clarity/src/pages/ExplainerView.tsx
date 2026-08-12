import { useGetSharedExplainer, getGetSharedExplainerQueryKey } from '@workspace/api-client-react';
import { useParams, Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, ShieldCheck, BookOpen, MessageCircle } from 'lucide-react';
import { CUSTOMER_ID } from '@/lib/store';

/**
 * The customer-side view of an explainer the advisor shared. Fetching it is
 * what records the read receipt — the advisor sees "Read your explainer" on
 * their live activity feed after Linda opens this page.
 */
export default function ExplainerViewPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = useGetSharedExplainer(CUSTOMER_ID, id || '', {
    query: {
      queryKey: getGetSharedExplainerQueryKey(CUSTOMER_ID, id || ''),
      refetchOnWindowFocus: false,
      staleTime: Infinity,
    },
  });

  if (isLoading) return <div className="p-8 text-muted-foreground">Loading your explainer...</div>;
  if (error || !data) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground mb-4">This explainer isn't available.</p>
        <Button variant="outline" asChild>
          <Link href="/today"><ArrowLeft className="w-4 h-4 mr-2" /> Back to Today</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Button variant="ghost" asChild className="-ml-4 text-muted-foreground mb-4" data-testid="link-back-today">
        <Link href="/today"><ArrowLeft className="w-4 h-4 mr-2" /> Back to Today</Link>
      </Button>

      <div className="text-xs uppercase tracking-wider text-secondary font-medium mb-2">
        From your advisor
      </div>
      <h1 className="text-2xl md:text-3xl font-serif mb-2 break-words" data-testid="text-explainer-title">{data.title}</h1>
      <p className="text-sm text-muted-foreground mb-6">Sent {data.sharedAtLabel}</p>

      <div className="bg-white border rounded-lg p-6 shadow-sm mb-6">
        <p className="leading-relaxed text-foreground whitespace-pre-wrap" data-testid="text-explainer-body">
          {data.body}
        </p>
      </div>

      <div className="border rounded-lg p-4 bg-muted/20 text-sm mb-6" data-testid="card-explainer-byline">
        <div className="font-medium">{data.preparedBy.name}</div>
        <div className="text-muted-foreground text-xs">
          {data.preparedBy.roleLabel} • {data.preparedBy.firm} • {data.preparedBy.phone}
        </div>
      </div>

      <div className="mb-6">
        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" /> Important information
        </div>
        <ul className="text-xs text-muted-foreground space-y-1">
          {data.disclosures.map((d, i) => (
            <li key={i} className="flex gap-1.5"><span>•</span>{d}</li>
          ))}
        </ul>
      </div>

      <div className="mb-8">
        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5" /> Grounded in your contract documents
        </div>
        <div className="flex flex-wrap gap-1.5">
          {data.sources.map((s, i) => (
            <Badge key={i} variant="outline" className="text-xs font-normal break-words h-auto text-left whitespace-normal py-1">
              {s.documentTitle} — {s.sectionTitle}
            </Badge>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-8">
        <Button asChild data-testid="button-ask-question">
          <Link href="/assistant"><MessageCircle className="w-4 h-4 mr-2" /> Question about this? Ask it in your words</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/today">Back to Today</Link>
        </Button>
      </div>

      <p className="text-xs text-muted-foreground italic border-t pt-4">{data.syntheticLabel}</p>
    </div>
  );
}
