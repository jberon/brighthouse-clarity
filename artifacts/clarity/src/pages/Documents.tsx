import { useEffect, useRef } from 'react';
import { useSearch, useLocation } from 'wouter';
import {
  useListDocuments,
  useGetDocument,
  getGetDocumentQueryKey,
} from '@workspace/api-client-react';
import { CUSTOMER_ID } from '@/lib/store';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { BookOpen, FileText, Quote } from 'lucide-react';

export default function DocumentsPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const docParam = params.get('doc');
  const secParam = params.get('sec');
  const [, setLocation] = useLocation();

  const { data: documents, isLoading: listLoading } = useListDocuments(CUSTOMER_ID);
  const activeDocId = docParam ?? documents?.[0]?.id ?? '';
  const { data: doc, isLoading: docLoading } = useGetDocument(activeDocId, {
    query: { queryKey: getGetDocumentQueryKey(activeDocId), enabled: !!activeDocId },
  });

  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // When a citation deep-links to a section, scroll it into view once the
  // document has rendered.
  useEffect(() => {
    if (!secParam || !doc) return;
    const el = sectionRefs.current[secParam];
    if (!el) return;
    const t = window.setTimeout(
      () => el.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      100,
    );
    return () => window.clearTimeout(t);
  }, [secParam, doc]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12 pb-24">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-serif mb-2">Document Library</h1>
        <p className="text-muted-foreground max-w-2xl">
          Every answer the assistant gives cites one of these documents. Click a
          citation anywhere in Clarity and you land on the exact section it came
          from.
        </p>
      </div>

      <div className="grid md:grid-cols-[320px_1fr] gap-6 items-start">
        {/* Library list */}
        <div className="space-y-3" data-testid="list-documents">
          {listLoading && (
            <>
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </>
          )}
          {documents?.map((d) => {
            const active = d.id === activeDocId;
            return (
              <button
                key={d.id}
                type="button"
                data-testid={`card-doc-${d.id}`}
                onClick={() => setLocation(`/documents?doc=${d.id}`)}
                className={`w-full text-left rounded-lg border p-4 transition-colors ${
                  active
                    ? 'bg-secondary/5 border-secondary/40 ring-1 ring-secondary/20'
                    : 'bg-white border-border/60 hover:border-secondary/30'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                      active ? 'bg-secondary/10 text-secondary' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm leading-snug">{d.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {d.category} · {d.dateLabel}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Reader */}
        <Card className="bg-white shadow-sm border-border/60 p-6 sm:p-8" data-testid="reader-document">
          {(docLoading || !doc) && (
            <div className="space-y-4">
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          )}
          {doc && (
            <>
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground mb-3">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{doc.docType}</span>
                <span aria-hidden>·</span>
                <span>{doc.dateLabel}</span>
              </div>
              <h2 className="text-2xl font-serif mb-3">{doc.title}</h2>
              <p className="text-muted-foreground mb-2">{doc.description}</p>
              <p className="text-xs text-muted-foreground/80 italic border-b border-border/60 pb-5 mb-6">
                {doc.syntheticLabel}
              </p>

              <div className="space-y-5">
                {doc.sections.map((s) => {
                  const cited = secParam === s.id && doc.id === docParam;
                  return (
                    <div
                      key={s.id}
                      ref={(el) => {
                        sectionRefs.current[s.id] = el;
                      }}
                      data-testid={`section-${s.id}`}
                      className={`rounded-lg border p-5 transition-colors ${
                        cited
                          ? 'border-secondary/50 bg-secondary/5 ring-1 ring-secondary/30'
                          : 'border-border/50 bg-white'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                        <h3 className="font-medium break-words">{s.heading}</h3>
                        <div className="flex items-center gap-2 shrink-0 w-fit">
                          {cited && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-secondary bg-secondary/10 border border-secondary/20 rounded-full px-2.5 py-0.5">
                              <Quote className="w-3 h-3" /> Cited section
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground bg-muted rounded px-2 py-0.5">
                            {s.page}
                          </span>
                        </div>
                      </div>
                      <p className="text-[15px] leading-relaxed text-foreground/90">{s.content}</p>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
