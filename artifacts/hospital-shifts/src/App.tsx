import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "./components/ui/toaster";
import { TooltipProvider } from "./components/ui/tooltip";

import { AppLayout } from "./components/layout/AppLayout";
import SchedulePage from "./pages/schedule";
import EmployeesPage from "./pages/employees";
import ShiftsPage from "./pages/shifts";
import ExceptionsPage from "./pages/exceptions";
import StatsPage from "./pages/stats";
import NotFound from "./pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 2,
    }
  }
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={SchedulePage} />
        <Route path="/employees" component={EmployeesPage} />
        <Route path="/shifts" component={ShiftsPage} />
        <Route path="/exceptions" component={ExceptionsPage} />
        <Route path="/stats" component={StatsPage} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
