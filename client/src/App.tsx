import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense, useEffect } from "react";
import { Route, Switch, useLocation } from "wouter";
import { trackPageView } from "./lib/metaPixel";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import BrandRefresh2027 from "./pages/BrandRefresh2027";
import Home from "./pages/Home";
import Start from "./pages/Start";
import System from "./pages/System";

const GuidePage = lazy(() => import("./pages/Guide"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const CreditUnionUnsubscribe = lazy(
  () => import("./pages/CreditUnionUnsubscribe")
);

// Single-page app: count a Meta PageView on first load and every route change.
function MetaPageViews() {
  const [location] = useLocation();
  useEffect(() => {
    trackPageView();
  }, [location]);
  return null;
}

function Router() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f1e9] text-sm font-bold text-black">
          Loading secure workspace…
        </div>
      }
    >
      <Switch>
        <Route path={"/"} component={Home} />
        <Route path={"/2027-brand-refresh"} component={BrandRefresh2027} />
        <Route path={"/start"} component={Start} />
        <Route path={"/system"} component={System} />
        <Route path={"/guides/:slug"} component={GuidePage} />
        <Route path={"/privacy-policy"} component={PrivacyPolicy} />
        <Route path={"/terms"} component={TermsOfService} />
        <Route path={"/terms-of-service"} component={TermsOfService} />
        <Route
          path={"/credit-union-unsubscribe/:token"}
          component={CreditUnionUnsubscribe}
        />
        <Route path={"/404"} component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster theme="dark" />
          <MetaPageViews />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
