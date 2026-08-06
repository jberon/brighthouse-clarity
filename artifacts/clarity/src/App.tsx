import { AppStoreProvider } from '@/lib/store';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Shell } from '@/components/layout/Shell';
import { EventTracker } from '@/components/shared/EventTracker';
import NotFound from '@/pages/not-found';
import LandingPage from '@/pages/Landing';
import TodayPage from '@/pages/Today';
import ContractPage from '@/pages/Contract';
import StatementsPage from '@/pages/Statements';
import ExplorePage from '@/pages/Explore';
import ActionsPage from '@/pages/Actions';
import AssistantPage from '@/pages/Assistant';
import AdvisorDashboardPage from '@/pages/AdvisorDashboard';
import AdvisorClientPage from '@/pages/AdvisorClient';
import InsightsPage from '@/pages/Insights';
import DemoPage from '@/pages/Demo';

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
        <Route path="/explore" component={ExplorePage} />
        <Route path="/actions" component={ActionsPage} />
        <Route path="/assistant" component={AssistantPage} />
        
        <Route path="/advisor" component={AdvisorDashboardPage} />
        <Route path="/advisor/client/:id" component={AdvisorClientPage} />
        
        <Route path="/insights" component={InsightsPage} />
        
        <Route path="/demo" component={DemoPage} />
        
        {/* Simple placeholders for docs/profile/admin which weren't specifically detailed in core flows but required */}
        <Route path="/documents"><div className="p-12 text-center text-muted-foreground">Documents library placeholder</div></Route>
        <Route path="/profile"><div className="p-12 text-center text-muted-foreground">Profile & Consents placeholder</div></Route>
        <Route path="/admin"><div className="p-12 text-center text-muted-foreground">Governance Admin placeholder</div></Route>
        
        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppStoreProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
        </AppStoreProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
