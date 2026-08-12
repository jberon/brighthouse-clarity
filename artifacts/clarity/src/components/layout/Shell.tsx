import { ReactNode, useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useAppStore } from '@/lib/store';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Menu, Home, FileText, PiggyBank, Sparkles, Inbox, MessageCircle, User, Activity, ShieldCheck, LayoutDashboard, Brain, BookOpen, Settings, Presentation, Landmark, Eye } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

interface ShellProps {
  children: ReactNode;
}

export function Shell({ children }: ShellProps) {
  const { activePersona, simplifyPage, setSimplifyPage, personas, setActivePersonaId, authUser, logout } = useAppStore();
  const [location, setLocation] = useLocation();
  // Controlled so the sheet closes when a nav link is tapped.
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Easy-reading mode: larger base type and more generous spacing across every
  // customer page. Applied on <html> so all rem-based Tailwind sizes scale.
  const easyReading = Boolean(activePersona?.role === 'customer' && simplifyPage);
  useEffect(() => {
    document.documentElement.classList.toggle('easy-reading', easyReading);
    return () => document.documentElement.classList.remove('easy-reading');
  }, [easyReading]);

  // Safety net: an authed session with no active persona renders no header —
  // no menu, no persona picker, no way out. If any code path clears the
  // persona while off the landing page, send the user back to the picker
  // instead of stranding them in a chromeless app.
  useEffect(() => {
    // Only redirect once the personas list has actually loaded — on a hard
    // refresh the query briefly resolves to [] and activePersona is null even
    // for a valid persisted session; redirecting then would break deep links.
    if (personas.length > 0 && !activePersona && location !== '/') {
      setLocation('/');
    }
  }, [personas.length, activePersona, location, setLocation]);

  if (!activePersona) {
    return <>{children}</>;
  }

  const role = activePersona.role;
  const isCustomer = role === 'customer';

  const customerNav = [
    { href: '/today', label: 'Today', icon: Home },
    { href: '/contract', label: 'My Contract', icon: ShieldCheck },
    { href: '/statements', label: 'Statements', icon: FileText },
    { href: '/transition', label: 'Ownership Change', icon: Landmark },
    { href: '/explore', label: 'Explore', icon: Sparkles },
    { href: '/actions', label: 'Actions', icon: Inbox },
    { href: '/documents', label: 'Documents', icon: BookOpen },
    { href: '/assistant', label: 'Assistant', icon: MessageCircle },
    { href: '/profile', label: 'Profile', icon: User },
  ];

  const advisorNav = [
    { href: '/advisor', label: 'Dashboard', icon: LayoutDashboard },
  ];

  const execNav = [
    { href: '/insights', label: 'Insights', icon: Activity },
  ];

  const adminNav = [
    { href: '/admin', label: 'Governance', icon: Settings },
  ];

  const demoNav = [
    { href: '/demo', label: 'Guided Demo', icon: Presentation },
  ];

  let navItems = isCustomer ? customerNav : role === 'advisor' ? advisorNav : role === 'executive' ? execNav : role === 'admin' ? adminNav : [];
  
  // Show demo nav if not customer
  if (!isCustomer) {
    navItems = [...navItems, ...demoNav];
  } else {
    // We can also have demo for customer or just keep them focused. Let's keep it focused for customer.
  }

  const TopBanner = () => (
    <div className="bg-primary text-primary-foreground text-[10px] sm:text-xs py-1.5 px-2 sm:px-4 text-center font-medium leading-tight">
      Independent concept demonstration — synthetic data only
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <div className="sticky top-0 z-50 w-full flex flex-col">
        <TopBanner />

        {/* HEADER */}
        <header className="border-b bg-card px-3 sm:px-4 md:px-8 py-3 sm:py-4 flex items-center justify-between relative z-40">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden shrink-0">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[240px] flex flex-col pt-12">
              <nav className="flex flex-col gap-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted text-sm font-medium transition-colors"
                    >
                      <Icon className="w-5 h-5 text-muted-foreground" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              {isCustomer && (
                <div className="mt-auto border-t pt-4 pb-2 flex items-center gap-2">
                  <Switch
                    id="simplify-toggle-mobile"
                    checked={simplifyPage}
                    onCheckedChange={setSimplifyPage}
                  />
                  <Label htmlFor="simplify-toggle-mobile" className="text-sm font-medium cursor-pointer">
                    Simplify page
                  </Label>
                </div>
              )}
            </SheetContent>
          </Sheet>

          <Link href="/" className="flex items-center gap-2">
            <PiggyBank className="w-6 h-6 text-secondary" />
            <span className="font-serif text-xl font-medium hidden sm:inline-block">Brighthouse Clarity</span>
          </Link>
        </div>

        {isCustomer && (
          <nav className="hidden md:flex items-center gap-1 mx-8 overflow-x-auto no-scrollbar justify-center flex-1">
            {navItems.map((item) => {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-2 rounded-md hover:bg-muted text-sm font-medium transition-colors whitespace-nowrap"
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-4 shrink-0">
          {isCustomer && (
            <div className="hidden md:flex items-center gap-2 mr-4 border-r pr-4">
              <Switch
                id="simplify-toggle"
                checked={simplifyPage}
                onCheckedChange={setSimplifyPage}
              />
              <Label htmlFor="simplify-toggle" className="text-sm font-medium cursor-pointer">
                Simplify page
              </Label>
            </div>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full border shrink-0">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-secondary text-white text-xs">{activePersona.avatarInitials}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[calc(100vw-2rem)] sm:w-64 max-w-sm">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none break-words min-w-0">{activePersona.name}</p>
                  <p className="text-xs leading-normal text-muted-foreground break-words min-w-0">{activePersona.title}</p>
                  <p className="text-xs leading-normal text-muted-foreground pt-1.5 border-t mt-1.5 break-words min-w-0">
                    Your account: {authUser?.firstName || authUser?.email || 'Signed in'} · private world
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-xs text-muted-foreground uppercase tracking-wider">Switch View</DropdownMenuLabel>
              {personas.map(p => (
                <DropdownMenuItem
                  key={p.id}
                  onClick={() => {
                    setActivePersonaId(p.id);
                    setLocation(p.route);
                  }}
                  className="cursor-pointer"
                >
                  <Avatar className="h-5 w-5 mr-2">
                    <AvatarFallback className="text-[10px]">{p.avatarInitials}</AvatarFallback>
                  </Avatar>
                  {p.name} ({p.role})
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => { setActivePersonaId(null); setLocation('/'); }} className="cursor-pointer">
                Leave demo view
              </DropdownMenuItem>
              <DropdownMenuItem onClick={logout} className="text-destructive cursor-pointer">
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      </div>

      {/* Simplify confirmation band — on several pages the toggle only hides
          fine print further down, so the mode change itself must be visible
          the instant it happens, on every page. */}
      {isCustomer && simplifyPage && (
        <div
          className="bg-secondary/10 border-b border-secondary/20 px-3 sm:px-4 py-2 sm:py-2.5 text-center text-xs sm:text-sm leading-snug sm:leading-normal"
          data-testid="banner-simplified-view"
        >
          <Eye className="inline w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 align-[-2px] text-secondary" />
          Easy-reading view is on — larger text, more breathing room, and the fine print tucked
          away so the essentials stand out. The assistant will answer in shorter, plainer
          sentences too. Flip the toggle off anytime to see every detail.
        </div>
      )}

      {/* MAIN LAYOUT */}
      <div className="flex flex-1 overflow-hidden">
        {!isCustomer && (
          <aside className="hidden md:flex w-64 flex-col border-r bg-sidebar py-6">
            <nav className="flex flex-col gap-2 px-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-muted text-sm font-medium transition-colors"
                  >
                    <Icon className="w-4 h-4 text-muted-foreground" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
        )}
        <main className="flex-1 w-full bg-background overflow-y-auto">
          {children}
        </main>
      </div>
      <footer className="py-6 border-t mt-auto">
        <div className="container px-4 text-center text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} Brighthouse Financial Concept. Synthetic data only. Not for production use.
        </div>
      </footer>
    </div>
  );
}
