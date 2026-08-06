import { useListPersonas } from '@workspace/api-client-react';
import { useAppStore } from '@/lib/store';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { PiggyBank, ArrowRight, ShieldCheck, HeartHandshake, Eye } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

export default function LandingPage() {
  const { data: personas, isLoading } = useListPersonas();
  const { setActivePersonaId } = useAppStore();
  const [, setLocation] = useLocation();

  const handleStartDemo = (personaId: string, route: string) => {
    setActivePersonaId(personaId);
    setLocation(route);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="bg-primary text-primary-foreground py-20 lg:py-32 overflow-hidden relative">
        <div className="container mx-auto px-4 md:px-8 relative z-10">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-6">
              <PiggyBank className="w-10 h-10 text-accent" />
              <h1 className="font-serif text-3xl font-medium tracking-tight">Brighthouse Clarity</h1>
            </div>
            <h2 className="text-5xl md:text-7xl font-serif leading-tight mb-6 text-white">
              Know what you have.<br/>
              <span className="text-muted-foreground">Know what changed.</span><br/>
              Know what to do next.
            </h2>
            <p className="text-xl text-primary-foreground/80 font-light leading-relaxed max-w-2xl mb-12">
              An investor-grade concept prototype for the next generation of annuity servicing. 
              Designed for reassurance, clarity, and trust—especially when the market is volatile.
            </p>
          </div>
        </div>
        
        {/* Decorative background element */}
        <div className="absolute right-0 top-0 w-1/2 h-full opacity-10 pointer-events-none mix-blend-overlay" 
             style={{ background: 'radial-gradient(circle at center, #ffffff 0%, transparent 70%)' }}>
        </div>
      </section>

      {/* Concept Pillars */}
      <section className="py-16 bg-white border-b">
        <div className="container mx-auto px-4 md:px-8">
          <div className="grid md:grid-cols-3 gap-12">
            <div>
              <ShieldCheck className="w-8 h-8 text-secondary mb-4" />
              <h3 className="font-serif text-xl mb-3">Reassurance First</h3>
              <p className="text-muted-foreground">Plain language over jargon. We answer "Am I okay?" in one sentence before showing any math or charts.</p>
            </div>
            <div>
              <Eye className="w-8 h-8 text-secondary mb-4" />
              <h3 className="font-serif text-xl mb-3">Progressive Disclosure</h3>
              <p className="text-muted-foreground">Simple terms first, precise rules second, source documents third. The user controls the depth.</p>
            </div>
            <div>
              <HeartHandshake className="w-8 h-8 text-secondary mb-4" />
              <h3 className="font-serif text-xl mb-3">Humane Tone</h3>
              <p className="text-muted-foreground">No alarmist colors. No gamification. A calm, editorial layout that respects the gravity of life savings.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Personas Section */}
      <section className="py-20">
        <div className="container mx-auto px-4 md:px-8">
          <div className="max-w-3xl mb-12">
            <h2 className="text-3xl font-serif mb-4">Start Guided Demo</h2>
            <p className="text-lg text-muted-foreground">
              Select a persona to experience the platform from different perspectives. 
              Linda Walker's journey is the primary narrative path.
            </p>
          </div>

          {isLoading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {[1,2,3,4].map(i => <Skeleton key={i} className="h-48 w-full rounded-lg" />)}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {personas?.map((persona) => (
                <div 
                  key={persona.id}
                  className="group flex flex-col bg-card border rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:border-secondary/30 relative overflow-hidden"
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
