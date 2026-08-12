import { useEffect } from 'react';
import { AppStoreProvider, useAppStore } from '@/lib/store';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Shell } from '@/components/layout/Shell';
import { EventTracker } from '@/components/shared/EventTracker';
import { PiggyBank } from 'lucide-react';
import NotFound from '@/pages/not-found';
import LandingPage from '@/pages/Landing';
import TodayPage from '@/pages/Today';
import ContractPage from '@/pages/Contract';
import StatementsPage from '@/pages/Statements';
import ExplorePage from '@/pages/Explore';
import ActionsPage from '@/pages/Actions';
import AssistantPage from '@/pages/Assistant';
import ActionFlowPage from '@/pages/ActionFlow';
import AdvisorDashboardPage from '@/pages/AdvisorDashboard';
import AdvisorClientPage from '@/pages/AdvisorClient';
import InsightsPage from '@/pages/Insights';
import AdminPage from '@/pages/Admin';
import DemoPage from '@/pages/Demo';
import DocumentsPage from '@/pages/Documents';
import ProfilePage from '@/pages/Profile';
import TransitionPage from '@/pages/Transition';
import ExplainerViewPage from '@/pages/ExplainerView';

const queryClient = new QueryClient();

function Router() {
  return (
    <Shell>
      <EventTracker />
      <Switch>
        <Route path="/" component={LandingPage} />
        <Route path="/today" component={TodayPage} />
        <Route path="/contract" component={ContractPage} />
        <Route path="/statements" component={StatementsPage} />
        <Route path="/transition" component={TransitionPage} />
        <Route path="/explore" component={ExplorePage} />
        <Route path="/actions" component={ActionsPage} />
        <Route path="/actions/flow/:intentId" component={ActionFlowPage} />
        <Route path="/assistant" component={AssistantPage} />
        <Route path="/explainers/:id" component={ExplainerViewPage} />

        <Route path="/advisor" component={AdvisorDashboardPage} />
        <Route path="/advisor/client/:id" component={AdvisorClientPage} />

        <Route path="/insights" component={InsightsPage} />

        <Route path="/demo" component={DemoPage} />

        <Route path="/admin" component={AdminPage} />

        <Route path="/documents" component={DocumentsPage} />
        <Route path="/profile" component={ProfilePage} />

        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function Splash() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
      <PiggyBank className="w-10 h-10 text-secondary animate-pulse" />
      <p className="text-sm text-muted-foreground font-medium tracking-wide">
        Brighthouse Clarity
      </p>
    </div>
  );
}

/**
 * The landing page is the front door, and "Explore the demo" is the only
 * entry: one press mints a private guest world — no sign-in step anywhere on
 * the page (OIDC stays reachable at /api/auth/login for operators). Deep
 * links bounce back to the landing page until a world exists.
 */
function GatedRouter() {
  const { authUser, authLoading, activePersonaId, activePersona, setActivePersonaId } =
    useAppStore();
  const [location, setLocation] = useLocation();

  // '/' is never a menu once a world exists. Pressing Explore lands in
  // Linda's seat — the demo itself; returning visitors are forwarded to
  // their chosen lens's home once personas load. Lens switching lives in
  // the header picker, and the "Choose a lens" grid still renders for the
  // brief loading moment or if a stored persona id no longer resolves.
  useEffect(() => {
    if (!authUser || location !== '/') return;
    if (!activePersonaId) {
      setActivePersonaId('linda-walker');
      setLocation('/today');
    } else if (activePersona) {
      setLocation(activePersona.route);
    }
  }, [authUser, activePersonaId, activePersona, location, setActivePersonaId, setLocation]);

  useEffect(() => {
    if (!authLoading && !authUser && location !== '/') {
      setLocation('/');
    }
  }, [authLoading, authUser, location, setLocation]);

  if (authLoading) return <Splash />;
  if (!authUser) return location === '/' ? <LandingPage /> : <Splash />;
  return <Router />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppStoreProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <GatedRouter />
          </WouterRouter>
        </AppStoreProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
