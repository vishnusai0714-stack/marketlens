import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/error-boundary';
import { AppShell } from './components/layout/app-shell';
import { ToastProvider } from './components/ui/toast';

const DashboardPage = lazy(() =>
  import('./pages/dashboard-page').then((module) => ({ default: module.DashboardPage })),
);
const CompetitorsPage = lazy(() =>
  import('./pages/competitors-page').then((module) => ({ default: module.CompetitorsPage })),
);
const ComparisonPage = lazy(() =>
  import('./pages/comparison-page').then((module) => ({ default: module.ComparisonPage })),
);
const CompetitorDetailPage = lazy(() =>
  import('./pages/competitor-detail-page').then((module) => ({
    default: module.CompetitorDetailPage,
  })),
);
const CompetitorFormPage = lazy(() =>
  import('./pages/competitor-form-page').then((module) => ({
    default: module.CompetitorFormPage,
  })),
);
const NotFoundPage = lazy(() =>
  import('./pages/not-found-page').then((module) => ({ default: module.NotFoundPage })),
);

export function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="competitors" element={<CompetitorsPage />} />
            <Route path="compare" element={<ComparisonPage />} />
            <Route path="competitors/new" element={<CompetitorFormPage />} />
            <Route path="competitors/:id" element={<CompetitorDetailPage />} />
            <Route path="competitors/:id/edit" element={<CompetitorFormPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </ErrorBoundary>
  );
}
