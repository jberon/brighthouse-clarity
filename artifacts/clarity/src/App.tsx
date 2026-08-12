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
 * The landing page is the front door for everyone — including returning
 * visitors whose demo world is still alive. Nobody is fast-forwarded past
 * it: opening the link always shows the landing page, and "Explore the
 * demo" is the only entry (OIDC stays reachable at /api/auth/login for
 * operators). Deep links still work once a world exists; without one they
 * bounce back to the landing page.
 */
function GatedRouter() {
  const { authUser, authLoading } = useAppStore();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (!authLoading && !authUser && location !== '/') {
      setLocation('/');
    }
  }, [authLoading, authUser, location, setLocation]);

  if (authLoading) return <Splash />;
  // '/' renders the landing page bare (no app shell) for fresh and returning
  // visitors alike — entering a seat is always an explicit press.
  if (location === '/') return <LandingPage />;
  if (!authUser) return <Splash />;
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
