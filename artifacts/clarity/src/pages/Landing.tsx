import { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import {
  PiggyBank, ArrowRight, ShieldCheck, HeartHandshake, Eye, Bot, LineChart,
  Users, Lock, RefreshCw, FileCheck2, LogIn, Landmark, TrendingUp, Handshake,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';

export default function LandingPage() {
  const { authUser } = useAppStore();
  return authUser ? <SignedInHome /> : <PublicFrontDoor />;
}

/* ------------------------------------------------------------------ */
/* Signed out: the product front door                                  */
/* ------------------------------------------------------------------ */

function PublicFrontDoor() {
  const { login, loginAsGuest } = useAppStore();
  const { toast } = useToast();
  const [starting, setStarting] = useState(false);

  // Guest path: one click, no OIDC. On success the store's authUser flips
  // and LandingPage swaps to the signed-in home; on failure re-enable the
  // CTA and say so out loud (most likely cause: guest rate limit).
  const startExploring = async () => {
    setStarting(true);
    try {
      await loginAsGuest();
    } catch {
      setStarting(false);
      toast({
        title: "Couldn't start a demo world",
        description:
          'Too many new demo worlds at once — wait a minute and try again, or sign in instead.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary text-primary-foreground text-[10px] sm:text-xs py-1 sm:py-1.5 px-2 sm:px-4 text-center font-medium leading-tight">
        Independent concept demonstration — synthetic data only
      </div>

      {/* Hero */}
      <section className="bg-primary text-primary-foreground py-20 lg:py-28 overflow-hidden relative">
        <div className="container mx-auto px-4 md:px-8 relative z-10">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-8">
              <PiggyBank className="w-10 h-10 text-accent" />
              <h1 className="font-serif text-3xl font-medium tracking-tight">Brighthouse Clarity</h1>
            </div>
            <h2 className="text-4xl sm:text-5xl md:text-7xl font-serif leading-tight mb-6 text-white">
              Know what you have.<br />
              <span className="text-primary-foreground/60">Know what changed.</span><br />
              Know what to do next.
            </h2>
            <p className="text-lg sm:text-xl text-primary-foreground/80 font-light leading-relaxed max-w-2xl mb-10">
              A working prototype of the understanding-and-action layer for annuity
              customers — plain answers grounded in their own contract documents,
              digital actions they can finish, and an advisor who sees what they see.
            </p>
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <Button size="lg" onClick={startExploring} disabled={starting} className="bg-accent text-accent-foreground hover:bg-accent/90 text-base px-8" data-testid="button-explore-demo">
                <Eye className="w-4 h-4 mr-2" /> {starting ? 'Setting up your demo world…' : 'Explore the demo — no sign-in'}
              </Button>
              <Button size="lg" variant="outline" onClick={login} className="text-base px-6 bg-transparent border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-white" data-testid="button-sign-in-hero">
                <LogIn className="w-4 h-4 mr-2" /> Sign in
              </Button>
              <a href="#whats-inside" className="text-primary-foreground/80 hover:text-white text-sm font-medium underline underline-offset-4">
                See what's inside
              </a>
            </div>
            <p className="text-sm text-primary-foreground/60">
              This is a live product, not a video: real AI under governance, your own
              private copy of the demo world, and analytics that measure actual usage.
            </p>
          </div>
        </div>
        <div className="absolute right-0 top-0 w-1/2 h-full opacity-10 pointer-events-none mix-blend-overlay"
             style={{ background: 'radial-gradient(circle at center, #ffffff 0%, transparent 70%)' }}>
        </div>
      </section>

      {/* Why now */}
      <section className="py-16 bg-white border-b">
        <div className="container mx-auto px-4 md:px-8">
          <p className="text-sm uppercase tracking-widest text-muted-foreground mb-8 font-medium">Why this, why now</p>
          <div className="grid md:grid-cols-3 gap-10">
            <div>
              <TrendingUp className="w-8 h-8 text-secondary mb-4" />
              <h3 className="font-serif text-xl mb-2">A record year to service</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Brighthouse wrote roughly $10.3&nbsp;billion in annuity sales in 2025 —
                Shield alone is a franchise. Every contract sold is a decade-long
                servicing promise, and understanding is the part of that promise
                customers feel most.
              </p>
            </div>
            <div>
              <Landmark className="w-8 h-8 text-secondary mb-4" />
              <h3 className="font-serif text-xl mb-2">An ownership transition</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                With the Aquarian acquisition pending before regulators, hundreds of
                thousands of households are asking one question: "Is my money still
                safe?" The company that answers plainly — in writing, with sources —
                turns an anxious moment into a trust asset.
              </p>
            </div>
            <div>
              <Handshake className="w-8 h-8 text-secondary mb-4" />
              <h3 className="font-serif text-xl mb-2">Advisors carry the load</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Brighthouse products are sold through independent advisors, not a
                captive sales force. Clarity is built as an advisor co-pilot: the
                customer and advisor read from the same page, literally — nothing
                here replaces the human relationship.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Four surfaces */}
      <section id="whats-inside" className="py-20">
        <div className="container mx-auto px-4 md:px-8">
          <div className="max-w-3xl mb-12">
            <h2 className="text-3xl font-serif mb-4">One layer, four surfaces</h2>
            <p className="text-lg text-muted-foreground">
              Sign in and you can walk the whole loop — customer to advisor to
              executive to governance — inside your own sandbox.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <SurfaceCard
              icon={<ShieldCheck className="w-6 h-6" />}
              title="For the customer"
              who="Linda Walker, 58 — Shield Level annuity owner"
              text='Opens to one sentence: "You are okay, and here is why." Statement moments explained before the mail arrives, a shield meter instead of a footnote, scenarios she can try safely, and actions she can actually finish online.'
            />
            <SurfaceCard
              icon={<Users className="w-6 h-6" />}
              title="For the advisor"
              who="Robert Chen — independent financial professional"
              text="A book-of-business dashboard that ranks who needs a call and why, shows exactly what each client saw, and drafts the outreach. Handoffs arrive with full context — the customer never repeats themselves."
            />
            <SurfaceCard
              icon={<LineChart className="w-6 h-6" />}
              title="For the executive"
              who="Maya Torres — head of customer experience"
              text="Comprehension, digital completion, and call deflection as first-class metrics, each with an owner and a next step. Modeled projections are labeled as modeled; live pilot telemetry is measured from real usage of this very demo."
            />
            <SurfaceCard
              icon={<Lock className="w-6 h-6" />}
              title="For governance"
              who="Compliance, legal, and model risk"
              text="The control room: the AI's grounding corpus, the refusal boundary between education and advice, a reviewable audit trail of every answer the assistant gives — including the ones it declined."
            />
          </div>
        </div>
      </section>

      {/* Live, not a video */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 md:px-8">
          <div className="max-w-3xl mb-10">
            <h2 className="text-3xl font-serif mb-3 text-white">This demo is live, not staged</h2>
            <p className="text-primary-foreground/70">
              Three claims most concept decks can't make — verifiable the moment you sign in.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-10">
            <div>
              <RefreshCw className="w-7 h-7 text-accent mb-4" />
              <h3 className="font-medium text-lg mb-2 text-white">Your own world</h3>
              <p className="text-sm text-primary-foreground/70 leading-relaxed">
                Every account gets an isolated copy of the synthetic world. Submit
                requests, run scenarios, interrogate the assistant — then reset it to
                baseline whenever you like. Nobody else's clicks touch your data.
              </p>
            </div>
            <div>
              <Bot className="w-7 h-7 text-accent mb-4" />
              <h3 className="font-medium text-lg mb-2 text-white">Real AI, governed</h3>
              <p className="text-sm text-primary-foreground/70 leading-relaxed">
                Answers are generated live by a language model constrained to the
                document corpus, with verified citations, a hard refusal boundary on
                advice, a curated fallback if the model misbehaves, and an audit entry
                for every response.
              </p>
            </div>
            <div>
              <FileCheck2 className="w-7 h-7 text-accent mb-4" />
              <h3 className="font-medium text-lg mb-2 text-white">Honest analytics</h3>
              <p className="text-sm text-primary-foreground/70 leading-relaxed">
                The executive view separates modeled projections (labeled on every
                card) from live pilot telemetry counted off real accounts and real
                interactions in this deployment. Small numbers, honestly measured.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Design pillars */}
      <section className="py-16 bg-white border-b">
        <div className="container mx-auto px-4 md:px-8">
          <div className="grid md:grid-cols-3 gap-12">
            <div>
              <ShieldCheck className="w-8 h-8 text-secondary mb-4" />
              <h3 className="font-serif text-xl mb-3">Reassurance first</h3>
              <p className="text-muted-foreground text-sm">Plain language over jargon. "Am I okay?" answered in one sentence before any math or charts.</p>
            </div>
            <div>
              <Eye className="w-8 h-8 text-secondary mb-4" />
              <h3 className="font-serif text-xl mb-3">Progressive disclosure</h3>
              <p className="text-muted-foreground text-sm">Simple terms first, precise rules second, source documents third. The reader controls the depth.</p>
            </div>
            <div>
              <HeartHandshake className="w-8 h-8 text-secondary mb-4" />
              <h3 className="font-serif text-xl mb-3">Humane tone</h3>
              <p className="text-muted-foreground text-sm">No alarmist colors, no gamification. A calm, editorial layout that respects the gravity of life savings.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA + honesty block */}
      <section className="py-20">
        <div className="container mx-auto px-4 md:px-8 max-w-3xl text-center">
          <h2 className="text-3xl font-serif mb-4">Walk it yourself</h2>
          <p className="text-muted-foreground mb-8">
            Pick a lens — customer, advisor, executive, or governance — and follow
            the guided demo, or just wander. No account needed.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Button size="lg" onClick={startExploring} disabled={starting} className="text-base px-10" data-testid="button-explore-demo-footer">
              <Eye className="w-4 h-4 mr-2" /> {starting ? 'Setting up…' : 'Explore the demo'}
            </Button>
            <Button size="lg" variant="outline" onClick={login} className="text-base px-8" data-testid="button-sign-in-footer">
              <LogIn className="w-4 h-4 mr-2" /> Sign in and try it
            </Button>
          </div>
          <div className="mt-14 text-left bg-muted/40 border rounded-xl p-6 text-sm text-muted-foreground leading-relaxed">
            <p className="font-medium text-foreground mb-2">What this is — and isn't</p>
            <p>
              An independent concept prototype exploring what a modern understanding-and-action
              layer could feel like for Brighthouse Financial customers. It is not affiliated
              with, endorsed by, or built from any system of Brighthouse Financial. Every
              person, contract, balance, and document is synthetic. Everything the assistant
              says is educational explanation of the synthetic documents — never financial,
              tax, or legal advice.
            </p>
          </div>
        </div>
      </section>

      <footer className="py-6 border-t">
        <div className="container px-4 text-center text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} Brighthouse Financial Concept. Synthetic data only. Not for production use.
        </div>
      </footer>
    </div>
  );
}

function SurfaceCard({ icon, title, who, text }: { icon: React.ReactNode; title: string; who: string; text: string }) {
  return (
    <div className="bg-card border rounded-xl p-6 hover:shadow-md transition-shadow">
      <div className="w-11 h-11 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-serif text-xl mb-1">{title}</h3>
      <p className="text-xs uppercase tracking-wider text-secondary font-medium mb-3">{who}</p>
      <p className="text-sm text-muted-foreground leading-relaxed">{text}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Signed in: choose a lens                                            */
/* ------------------------------------------------------------------ */

function SignedInHome() {
  const { personas, setActivePersonaId, authUser, logout } = useAppStore();
  const [, setLocation] = useLocation();
  const isLoading = personas.length === 0;

  const handleStartDemo = (personaId: string, route: string) => {
    setActivePersonaId(personaId);
    setLocation(route);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary text-primary-foreground text-[10px] sm:text-xs py-1 sm:py-1.5 px-2 sm:px-4 text-center font-medium leading-tight">
        Independent concept demonstration — synthetic data only
      </div>
      <header className="border-b bg-card px-3 sm:px-4 md:px-8 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <PiggyBank className="w-5 h-5 sm:w-6 sm:h-6 text-secondary shrink-0" />
          <span className="font-serif text-lg sm:text-xl font-medium truncate">Brighthouse Clarity</span>
        </div>
        <div className="flex items-center gap-3 text-sm shrink-0">
          <span className="text-muted-foreground hidden sm:inline truncate max-w-[120px] md:max-w-[200px]" data-testid="text-account-name">
            {authUser?.firstName || authUser?.email || 'Signed in'}
          </span>
          <Button variant="outline" size="sm" onClick={logout} data-testid="button-sign-out">Sign out</Button>
        </div>
      </header>

      <section className="py-14">
        <div className="container mx-auto px-4 md:px-8">
          <div className="max-w-3xl mb-10">
            <h1 className="text-4xl font-serif mb-4">Choose a lens</h1>
            <p className="text-lg text-muted-foreground">
              This is your private copy of the world — requests you file, scenarios you
              run, and questions you ask are yours alone, and you can reset it anytime
              from the guided demo page. Linda's journey is the primary narrative path.
            </p>
          </div>

          {isLoading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-48 w-full rounded-lg" />)}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {personas.map((persona) => (
                <div
                  key={persona.id}
                  className="group flex flex-col bg-card border rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:border-secondary/30 relative overflow-hidden"
                  data-testid={`card-persona-${persona.id}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12 border-2 border-background shadow-sm">
                        <AvatarFallback className="bg-secondary/10 text-secondary font-medium">
                          {persona.avatarInitials}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-medium text-lg text-foreground">{persona.name}</h3>
                        <p className="text-sm text-secondary font-medium">{persona.title}</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground mb-4 flex-1 leading-relaxed">
                    {persona.description}
                  </p>

                  <div className="bg-muted/50 p-4 rounded-lg mb-6 border border-border/50">
                    <p className="text-sm italic text-foreground font-serif">
                      "{persona.centralQuestion}"
                    </p>
                  </div>

                  <Button
                    onClick={() => handleStartDemo(persona.id, persona.route)}
                    className="w-full justify-between group-hover:bg-secondary group-hover:text-white transition-colors"
                    variant={persona.role === 'customer' ? 'default' : 'outline'}
                  >
                    Enter as {persona.role}
                    <ArrowRight className="w-4 h-4 opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
