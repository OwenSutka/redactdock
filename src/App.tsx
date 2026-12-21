import { lazy, Suspense } from 'react';
import { AppProvider } from './context/AppProvider';
import { usePathname } from './lib/router';
import { AboutPage } from './pages/AboutPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { LandingPage } from './pages/LandingPage';
import { LegalPage } from './pages/LegalPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PricingPage } from './pages/PricingPage';

const AppPage = lazy(() => import('./pages/AppPage').then((module) => ({ default: module.AppPage })));
const RedactionCheckerPage = lazy(() =>
  import('./pages/RedactionCheckerPage').then((module) => ({ default: module.RedactionCheckerPage })),
);
const PdfMetadataPage = lazy(() =>
  import('./pages/PdfMetadataPage').then((module) => ({ default: module.PdfMetadataPage })),
);

function RouteView() {
  const pathname = usePathname();
  let page;
  switch (pathname) {
    case '/':
      page = <LandingPage />;
      break;
    case '/app':
      page = <AppPage />;
      break;
    case '/pricing':
      page = <PricingPage />;
      break;
    case '/about':
      page = <AboutPage />;
      break;
    case '/redaction-checker':
      page = <RedactionCheckerPage />;
      break;
    case '/pdf-metadata-remover':
      page = <PdfMetadataPage />;
      break;
    case '/checkout':
      page = <CheckoutPage />;
      break;
    case '/privacy':
    case '/terms':
    case '/refunds':
      page = <LegalPage />;
      break;
    default:
      page = <NotFoundPage />;
  }
  return (
    <Suspense fallback={<div className="route-loading">Loading RedactDock…</div>}>
      {page}
    </Suspense>
  );
}

export default function App() {
  return (
    <AppProvider>
      <RouteView />
    </AppProvider>
  );
}
