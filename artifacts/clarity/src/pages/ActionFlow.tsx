import { useMemo, useState } from 'react';
import { useParams, useLocation, Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import {
  useListIntents,
  useCreateServiceRequest,
  useUpdateServiceRequest,
  Intent,
  ServiceRequest,
} from '@workspace/api-client-react';
import { CUSTOMER_ID } from '@/lib/store';
import { FLOW_CONFIGS, FlowField } from '@/lib/flows';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Phone,
  ShieldCheck,
} from 'lucide-react';

function errorMessage(err: unknown): string {
  const anyErr = err as { data?: { error?: string }; message?: string } | undefined;
  return anyErr?.data?.error ?? anyErr?.message ?? 'Something went wrong. Nothing was submitted.';
}

export default function ActionFlowPage() {
  const { intentId } = useParams<{ intentId: string }>();
  const { data: intents, isLoading } = useListIntents();

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <Skeleton className="h-10 w-2/3 mb-6" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  const intent = intents?.find((i) => i.id === intentId);
  if (!intent) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-serif mb-3">We couldn't find that request type</h1>
        <p className="text-muted-foreground mb-8">It may have been moved. All available actions are listed on the Action Concierge.</p>
        <Button asChild size="lg">
          <Link href="/actions">Back to actions</Link>
        </Button>
      </div>
    );
  }

  if (!intent.digitalEligible) {
    return <CallGuide intent={intent} />;
  }

  return <GuidedFlow intent={intent} />;
}

function CallGuide({ intent }: { intent: Intent }) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 md:py-12 pb-24">
      <BackLink />
      <div className="mb-8">
        <Badge variant="outline" className="mb-3 bg-muted font-normal capitalize">{intent.category.replace('_', ' ')}</Badge>
        <h1 className="text-3xl md:text-4xl font-serif mb-3 break-words">{intent.title}</h1>
        <p className="text-lg text-muted-foreground">{intent.description}</p>
      </div>

      <Card className="border shadow-sm">
        <CardContent className="p-6 md:p-8">
          <div className="flex items-center gap-3 text-secondary font-medium text-lg mb-4">
            <Phone className="w-5 h-5" aria-hidden="true" /> This change is completed by phone
          </div>
          <p className="text-muted-foreground mb-6">{intent.escalationPath}</p>

          <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-3">Have these ready before you call</h2>
          <ul className="space-y-2 mb-6">
            {intent.requiredInfo.map((info) => (
              <li key={info} className="flex gap-3 text-base">
                <CheckCircle2 className="w-5 h-5 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <span>{info}</span>
              </li>
            ))}
          </ul>

          {intent.callReady && (
            <a
              href={`tel:${intent.callReady.phone}`}
              className="font-medium text-xl flex items-center justify-center gap-2 bg-secondary/10 text-secondary py-4 rounded-lg"
            >
              <Phone className="w-5 h-5" aria-hidden="true" /> {intent.callReady.phone}
            </a>
          )}

          <p className="text-sm text-muted-foreground mt-6">{intent.estimatedTime}</p>
        </CardContent>
      </Card>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/actions" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 text-base">
      <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to actions
    </Link>
  );
}

function GuidedFlow({ intent }: { intent: Intent }) {
  const config = FLOW_CONFIGS[intent.id];
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createMutation = useCreateServiceRequest();
  const updateMutation = useUpdateServiceRequest();

  const [step, setStep] = useState(0);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [result, setResult] = useState<ServiceRequest | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const f of config?.fields ?? []) initial[f.name] = f.defaultValue ?? '';
    return initial;
  });

  const stageLabels = useMemo(() => {
    if (intent.stages.length === 4) return intent.stages;
    return ['Review', 'Provide details', 'Confirm', 'Recorded'];
  }, [intent.stages]);

  if (!config) {
    // Digital intent without a guided form definition — send people to the catalog.
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-serif mb-3">This request opens from the Action Concierge</h1>
        <Button asChild size="lg">
          <Link href="/actions">Back to actions</Link>
        </Button>
      </div>
    );
  }

  const setValue = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const validateDetails = (): boolean => {
    const errors: Record<string, string> = {};
    for (const f of config.fields) {
      const v = (values[f.name] ?? '').trim();
      if (!v) {
        errors[f.name] = `Please fill in “${f.label}.”`;
        continue;
      }
      if (f.type === 'percent') {
        const n = Number(v);
        if (!Number.isFinite(n) || n < 1 || n > 100) {
          errors[f.name] = 'Enter a share between 1 and 100.';
        }
      }
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast({
        title: 'A few details are still needed',
        description: 'Each field below has a short note about what to add.',
        variant: 'destructive',
      });
      return false;
    }
    return true;
  };

  const saveDetailsAndContinue = () => {
    if (!validateDetails()) return;
    if (draftId) {
      updateMutation.mutate(
        { requestId: draftId, data: { action: 'save', payload: values } },
        {
          onSuccess: () => setStep(2),
          onError: (err) => toast({ title: 'Could not save your answers', description: errorMessage(err), variant: 'destructive' }),
        },
      );
    } else {
      createMutation.mutate(
        { customerId: CUSTOMER_ID, data: { intentId: intent.id, draft: true, payload: values } },
        {
          onSuccess: (req) => {
            setDraftId(req.id);
            setStep(2);
          },
          onError: (err) => toast({ title: 'Could not save your answers', description: errorMessage(err), variant: 'destructive' }),
        },
      );
    }
  };

  const submit = () => {
    if (!draftId) return;
    updateMutation.mutate(
      { requestId: draftId, data: { action: 'submit' } },
      {
        onSuccess: (req) => {
          setResult(req);
          setStep(3);
          queryClient.invalidateQueries();
        },
        onError: (err) => toast({ title: 'Could not submit', description: errorMessage(err), variant: 'destructive' }),
      },
    );
  };

  const pending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 md:py-12 pb-24">
      {step < 3 && <BackLink />}

      <div className="mb-8">
        <Badge variant="outline" className="mb-3 bg-muted font-normal capitalize">{intent.category.replace('_', ' ')}</Badge>
        <h1 className="text-3xl md:text-4xl font-serif mb-2 break-words">{intent.title}</h1>
        <p className="text-lg text-muted-foreground">{intent.estimatedTime}</p>
      </div>

      {/* Stepper */}
      <ol className="flex flex-wrap gap-x-6 gap-y-2 mb-8" aria-label="Progress">
        {stageLabels.map((label, i) => {
          const state = i < step ? 'done' : i === step ? 'current' : 'upcoming';
          return (
            <li key={label} className="flex items-center gap-2" aria-current={state === 'current' ? 'step' : undefined}>
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium shrink-0 ${
                  state === 'done'
                    ? 'bg-secondary text-white'
                    : state === 'current'
                      ? 'border-2 border-secondary text-secondary'
                      : 'border-2 border-muted-foreground/40 text-muted-foreground'
                }`}
                aria-hidden="true"
              >
                {state === 'done' ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
              </span>
              <span className={`text-base ${state === 'current' ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>{label}</span>
            </li>
          );
        })}
      </ol>

      {step === 0 && (
        <Card className="border shadow-sm">
          <CardContent className="p-6 md:p-8">
            <h2 className="text-2xl font-serif mb-5">{config.reviewTitle}</h2>
            <div className="space-y-4 mb-6">
              {config.reviewBody.map((para) => (
                <p key={para} className="text-lg leading-relaxed">{para}</p>
              ))}
            </div>
            {config.citation && (
              <p className="inline-flex items-center gap-2 text-sm text-muted-foreground bg-muted/60 border rounded-full px-4 py-2 mb-6">
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" /> {config.citation}
              </p>
            )}
            <p className="text-sm text-muted-foreground mb-8">
              Educational information, not financial or legal advice. Nothing is sent until you review and submit.
            </p>
            <div className="flex flex-col sm:flex-row justify-end mt-8">
              <Button size="lg" onClick={() => setStep(1)} className="w-full sm:w-auto text-base h-12 px-8">
                Continue <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 1 && (
        <Card className="border shadow-sm">
          <CardContent className="p-6 md:p-8">
            <h2 className="text-2xl font-serif mb-2">{stageLabels[1]}</h2>
            <p className="text-muted-foreground mb-7">Your answers save with the request — you can come back any time before submitting.</p>
            <form
              className="space-y-7"
              onSubmit={(e) => {
                e.preventDefault();
                saveDetailsAndContinue();
              }}
            >
              {config.fields.map((field) => (
                <FlowFieldControl
                  key={field.name}
                  field={field}
                  value={values[field.name] ?? ''}
                  error={fieldErrors[field.name]}
                  onChange={(v) => setValue(field.name, v)}
                />
              ))}
              <div className="flex flex-col-reverse sm:flex-row justify-between pt-2 gap-4">
                <Button type="button" variant="outline" size="lg" className="w-full sm:w-auto text-base h-12" onClick={() => setStep(0)}>
                  <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" /> Back
                </Button>
                <Button type="submit" size="lg" className="w-full sm:w-auto text-base h-12 px-8" disabled={pending}>
                  {pending ? 'Saving…' : 'Continue'} <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card className="border shadow-sm">
          <CardContent className="p-6 md:p-8">
            <h2 className="text-2xl font-serif mb-2">Review before you submit</h2>
            <p className="text-muted-foreground mb-7">Check each answer. Nothing is sent until you press Submit.</p>
            <dl className="divide-y border rounded-lg mb-7">
              {config.fields.map((field) => (
                <div key={field.name} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-6 px-5 py-4 min-w-0">
                  <dt className="sm:w-56 shrink-0 text-sm uppercase tracking-wider text-muted-foreground">{field.label}</dt>
                  <dd className="text-lg font-medium break-words">{formatValue(field, values[field.name] ?? '')}</dd>
                </div>
              ))}
            </dl>
            <p className="text-base text-muted-foreground bg-muted/50 border rounded-lg p-4 mb-8">{config.confirmNote}</p>
            <div className="flex flex-col-reverse sm:flex-row justify-between gap-4">
              <Button type="button" variant="outline" size="lg" className="w-full sm:w-auto text-base h-12" onClick={() => setStep(1)}>
                <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" /> Edit answers
              </Button>
              <Button size="lg" className="w-full sm:w-auto text-base h-12 px-8" onClick={submit} disabled={pending}>
                {pending ? 'Submitting…' : 'Submit request'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && result && (
        <Card className="border-secondary/40 border shadow-md">
          <CardContent className="p-6 md:p-10 text-center">
            <ShieldCheck className="w-14 h-14 text-secondary mx-auto mb-5" aria-hidden="true" />
            <h2 className="text-3xl font-serif mb-3">Request submitted</h2>
            {result.confirmationNumber && (
              <p className="text-lg mb-1 break-words">
                Confirmation number{' '}
                <span className="font-mono font-medium text-xl inline-block">{result.confirmationNumber}</span>
              </p>
            )}
            <p className="text-muted-foreground text-lg max-w-xl mx-auto mb-8">{result.nextAction}</p>
            <div className="bg-muted/50 border rounded-lg p-5 max-w-xl mx-auto mb-9 text-left">
              <p className="text-base leading-relaxed">
                Everything connected to this update has already refreshed — your Today page, your request
                tracker, and, where you've given consent, what your advisor sees.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg" className="text-base h-12 px-7">
                <Link href="/today">See it on your Today page</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="text-base h-12 px-7">
                <Link href="/actions">Track this request</Link>
              </Button>
            </div>
            <button
              type="button"
              onClick={() => navigate('/assistant')}
              className="mt-6 text-base text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Have a question about what happens next? Ask the assistant.
            </button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function formatValue(field: FlowField, raw: string): string {
  if (!raw) return '—';
  if (field.type === 'percent') return `${raw}%`;
  if (field.type === 'date') {
    const d = new Date(`${raw}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    }
  }
  return raw;
}

function FlowFieldControl({
  field,
  value,
  error,
  onChange,
}: {
  field: FlowField;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const errorId = `${field.name}-error`;
  const helperId = `${field.name}-helper`;
  const describedBy = [error ? errorId : null, field.helper ? helperId : null].filter(Boolean).join(' ') || undefined;

  if (field.type === 'radio') {
    return (
      <fieldset>
        <legend className="text-base font-medium mb-3">{field.label}</legend>
        <RadioGroup value={value} onValueChange={onChange} className="space-y-3" aria-describedby={describedBy}>
          {field.options?.map((opt) => (
            <div
              key={opt.value}
              className={`flex items-start gap-3 border rounded-lg p-4 ${value === opt.value ? 'border-secondary bg-secondary/5' : ''}`}
            >
              <RadioGroupItem value={opt.value} id={`${field.name}-${opt.value}`} className="mt-1" />
              <Label htmlFor={`${field.name}-${opt.value}`} className="cursor-pointer">
                <span className="block text-base font-medium">{opt.label}</span>
                {opt.helper && <span className="block text-sm text-muted-foreground mt-1 font-normal">{opt.helper}</span>}
              </Label>
            </div>
          ))}
        </RadioGroup>
        {field.helper && <p id={helperId} className="text-sm text-muted-foreground mt-2">{field.helper}</p>}
        {error && <p id={errorId} role="alert" className="text-sm font-medium text-destructive mt-2">{error}</p>}
      </fieldset>
    );
  }

  if (field.type === 'select') {
    return (
      <div>
        <Label htmlFor={field.name} className="text-base font-medium mb-2 block">{field.label}</Label>
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id={field.name} className="h-12 text-base" aria-describedby={describedBy}>
            <SelectValue placeholder="Choose one…" />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="text-base">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {field.helper && <p id={helperId} className="text-sm text-muted-foreground mt-2">{field.helper}</p>}
        {error && <p id={errorId} role="alert" className="text-sm font-medium text-destructive mt-2">{error}</p>}
      </div>
    );
  }

  return (
    <div>
      <Label htmlFor={field.name} className="text-base font-medium mb-2 block">{field.label}</Label>
      <div className={field.type === 'percent' ? 'flex items-center gap-3 max-w-[12rem]' : undefined}>
        <Input
          id={field.name}
          type={field.type === 'date' ? 'date' : field.type === 'percent' ? 'number' : 'text'}
          inputMode={field.type === 'percent' ? 'numeric' : undefined}
          min={field.type === 'percent' ? 1 : undefined}
          max={field.type === 'percent' ? 100 : undefined}
          value={value}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 text-base"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        {field.type === 'percent' && <span className="text-lg text-muted-foreground" aria-hidden="true">%</span>}
      </div>
      {field.helper && <p id={helperId} className="text-sm text-muted-foreground mt-2">{field.helper}</p>}
      {error && <p id={errorId} role="alert" className="text-sm font-medium text-destructive mt-2">{error}</p>}
    </div>
  );
}
