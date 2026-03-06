import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import ReportList from "./pages/ReportList";
import ReportDetail from "./pages/ReportDetail";
import Settings from "./pages/Settings";
import GuestReportDetail from "./pages/GuestReportDetail";
import Showcase from "./pages/Showcase";
import ShowcaseDetail from "./pages/ShowcaseDetail";
import Referral from "./pages/Referral";
import DashboardLayout from "./components/DashboardLayout";
import FeedbackWidget from "./components/FeedbackWidget";

function Router() {
  return (
    <Switch>
      {/* Showcase pages are outside DashboardLayout - they have their own nav */}
      <Route path={"/showcase"} component={Showcase} />
      <Route path={"/showcase/:id"} component={ShowcaseDetail} />

      {/* Guest report detail is outside DashboardLayout - it has its own nav */}
      <Route path={"/guest-report/:id"} component={GuestReportDetail} />

      {/* All other routes go through DashboardLayout */}
      <Route>
        <DashboardLayout>
          <Switch>
            <Route path={"/"} component={Home} />
            <Route path={"/reports"} component={ReportList} />
            <Route path={"/report/:id"} component={ReportDetail} />
            <Route path={"/settings"} component={Settings} />
            <Route path={"/referral"} component={Referral} />
            <Route path={"/404"} component={NotFound} />
            <Route component={NotFound} />
          </Switch>
        </DashboardLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster
            theme="dark"
            toastOptions={{
              style: {
                background: "hsl(20, 12%, 12.5%)",
                border: "1px solid hsl(20, 10%, 22%)",
                color: "hsl(35, 18%, 91%)",
              },
            }}
          />
          <Router />
          <FeedbackWidget />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
