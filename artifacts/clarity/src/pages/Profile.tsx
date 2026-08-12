import { Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetProfile,
  getGetProfileQueryKey,
  useUpdateConsent,
} from '@workspace/api-client-react';
import { useAppStore, CUSTOMER_ID } from '@/lib/store';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Check, ChevronRight, ShieldCheck, UsersRound } from 'lucide-react';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ProfilePage() {
  const { simplifyPage } = useAppStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: profile, isLoading, isError } = useGetProfile(CUSTOMER_ID);

  const updateConsent = useUpdateConsent({
    mutation: {
      onSuccess: (updated) => {
        queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey(CUSTOMER_ID) });
        toast({
          title: updated.granted ? 'Choice turned on' : 'Choice turned off',
          description: `"${updated.label}" was saved and recorded in your contract's activity record.`,
        });
      },
      onError: () => {
        toast({
          title: "That didn't save",
          description: 'Your choice was not changed. Please try again.',
          variant: 'destructive',
        });
      },
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 md:py-12 pb-24">
        <p className="text-muted-foreground" data-testid="text-profile-loading">
          Loading your profile…
        </p>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 md:py-12 pb-24">
        <p className="text-destructive" data-testid="text-profile-error">
          Your profile couldn't be loaded. Please refresh the page to try again.
        </p>
      </div>
    );
  }

  const { customer, authorizedParties, consents, security, sessionNote } = profile;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 md:py-12 pb-24" data-testid="page-profile">
      <h1 className="font-serif text-3xl md:text-5xl mb-3">Profile &amp; choices</h1>
      <p className="text-muted-foreground mb-10 max-w-2xl">
        Who we have on file, who can see your information, and the choices you control. Nothing
        here changes without you.
      </p>

      {/* Your information */}
      <div className="mb-12">
        <h2 className="text-xl font-serif mb-6 border-b pb-2">Your information</h2>
        <Card className="bg-card shadow-sm" data-testid="card-identity">
          <CardContent className="p-6">
            <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
              <div>
                <dt className="text-muted-foreground uppercase tracking-wider text-xs mb-1">Name</dt>
                <dd className="font-medium text-base">
                  {customer.name}
                  <span className="text-muted-foreground font-normal"> · age {customer.age}</span>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground uppercase tracking-wider text-xs mb-1">Email</dt>
                <dd className="font-medium break-words">{customer.email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground uppercase tracking-wider text-xs mb-1">Phone</dt>
                <dd className="font-medium">{customer.phone}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground uppercase tracking-wider text-xs mb-1">Tax ID on file</dt>
                <dd className="font-medium break-words">{customer.maskedTaxId}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground uppercase tracking-wider text-xs mb-1">Mailing address</dt>
                <dd className="font-medium">
                  {customer.addressLines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>

            {customer.pendingChangeNote && (
              <div
                className="mt-6 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm"
                data-testid="note-pending-change"
              >
                <p className="mb-2">{customer.pendingChangeNote}</p>
                <Link
                  href="/actions/flow/update-address"
                  className="inline-flex items-center gap-1 font-medium text-info hover:underline"
                  data-testid="link-finish-address-change"
                >
                  Finish identity verification
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Who can see your information */}
      <div className="mb-12">
        <h2 className="text-xl font-serif mb-6 border-b pb-2">Who can see your information</h2>
        <div className="space-y-4">
          {authorizedParties.map((party) => (
            <Card key={party.id} className="bg-card shadow-sm" data-testid={`card-party-${party.id}`}>
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-2 mb-1 min-w-0">
                  <h3 className="font-medium text-base break-words">{party.name}</h3>
                  <span className="text-xs text-muted-foreground w-fit">{party.status}</span>
                </div>
                <p className="text-sm text-muted-foreground mb-4 break-words">
                  {party.relationship} · {party.role}
                </p>
                <ul className="space-y-2">
                  {party.permissions.map((perm) => (
                    <li key={perm} className="flex items-start gap-2 text-sm min-w-0">
                      <Check className="w-4 h-4 text-secondary mt-0.5 shrink-0" />
                      <span className="break-words">{perm}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}

          <Card className="bg-muted/30 border-dashed shadow-none" data-testid="card-beneficiaries-link">
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 min-w-0">
              <div className="flex items-start gap-3 min-w-0">
                <UsersRound className="w-5 h-5 text-secondary mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-medium text-sm mb-1 break-words">Your beneficiaries</h3>
                  <p className="text-sm text-muted-foreground break-words">
                    Make sure the right people are named — adding a backup beneficiary takes about
                    five minutes.
                  </p>
                </div>
              </div>
              <Link
                href="/actions/flow/add-beneficiary"
                className="inline-flex items-center justify-start gap-1 text-sm font-medium text-info hover:underline shrink-0"
                data-testid="link-review-beneficiaries"
              >
                Review beneficiaries
                <ChevronRight className="w-4 h-4 shrink-0" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Your choices */}
      <div className="mb-12">
        <h2 className="text-xl font-serif mb-6 border-b pb-2">Your choices</h2>
        <Card className="bg-card shadow-sm" data-testid="section-consents">
          <CardContent className="p-6">
            <div className="divide-y">
              {consents.map((consent) => (
                <div
                  key={consent.id}
                  className="py-5 first:pt-0 last:pb-0 flex items-start justify-between gap-6"
                  data-testid={`row-consent-${consent.id}`}
                >
                  <div className="min-w-0">
                    <Label
                      htmlFor={`consent-switch-${consent.id}`}
                      className="text-base font-medium leading-normal mb-1 block cursor-pointer break-words"
                    >
                      {consent.label}
                    </Label>
                    <p id={`consent-desc-${consent.id}`} className="text-sm text-muted-foreground break-words">
                      {consent.description}
                    </p>
                    {!simplifyPage && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Updated {formatDate(consent.updatedAt)}
                      </p>
                    )}
                  </div>
                  <Switch
                    id={`consent-switch-${consent.id}`}
                    aria-describedby={`consent-desc-${consent.id}`}
                    checked={consent.granted}
                    disabled={updateConsent.isPending}
                    onCheckedChange={(granted) =>
                      updateConsent.mutate({
                        customerId: CUSTOMER_ID,
                        data: { consentId: consent.id, granted },
                      })
                    }
                    data-testid={`toggle-consent-${consent.id}`}
                  />
                </div>
              ))}
            </div>

            {!simplifyPage && (
              <div
                className="mt-6 pt-6 border-t flex items-start gap-2 text-sm text-muted-foreground"
                data-testid="note-consent-audit"
              >
                <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-secondary" />
                Every change you make here is recorded in your contract's activity record, and you
                can flip any choice back at any time.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Security & sign-in */}
      <div className="mb-12">
        <h2 className="text-xl font-serif mb-6 border-b pb-2">Security &amp; sign-in</h2>
        <Card className="bg-card shadow-sm" data-testid="section-security">
          <CardContent className="p-6">
            <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
              {security.map((fact) => (
                <div key={fact.label} className="min-w-0">
                  <dt className="text-muted-foreground uppercase tracking-wider text-xs mb-1 break-words">
                    {fact.label}
                  </dt>
                  <dd className="font-medium break-words">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground" data-testid="text-session-note">
        {sessionNote}
      </p>
    </div>
  );
}
