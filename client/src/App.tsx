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
const ResearchDashboardPage = lazy(() =>
  import('./pages/research-dashboard-page').then((module) => ({
    default: module.ResearchDashboardPage,
  })),
);
const ResearchNotesPage = lazy(() =>
  import('./pages/research-notes-page').then((module) => ({
    default: module.ResearchNotesPage,
  })),
);
const MarketIntelligenceDashboardPage = lazy(() =>
  import('./pages/market-intelligence-dashboard-page').then((module) => ({
    default: module.MarketIntelligenceDashboardPage,
  })),
);
const MarketTrendsPage = lazy(() =>
  import('./pages/market-trends-page').then((module) => ({
    default: module.MarketTrendsPage,
  })),
);
const MarketTrendDetailPage = lazy(() =>
  import('./pages/market-trend-detail-page').then((module) => ({
    default: module.MarketTrendDetailPage,
  })),
);
const OpportunityDetailPage = lazy(() =>
  import('./pages/opportunity-detail-page').then((module) => ({
    default: module.OpportunityDetailPage,
  })),
);
const ReportsPage = lazy(() =>
  import('./pages/reports-page').then((module) => ({
    default: module.ReportsPage,
  })),
);
const CategoryIntelligencePage = lazy(() =>
  import('./pages/category-intelligence-page').then((module) => ({
    default: module.CategoryIntelligencePage,
  })),
);
const OpportunitiesPage = lazy(() =>
  import('./pages/opportunities-page').then((module) => ({
    default: module.OpportunitiesPage,
  })),
);
const ResearchDetailPage = lazy(() =>
  import('./pages/research-detail-page').then((module) => ({
    default: module.ResearchDetailPage,
  })),
);
const ResearchNoteFormPage = lazy(() =>
  import('./pages/research-note-form-page').then((module) => ({
    default: module.ResearchNoteFormPage,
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
            <Route path="research" element={<ResearchDashboardPage />} />
            <Route path="research/notes" element={<ResearchNotesPage />} />
            <Route path="research/notes/new" element={<ResearchNoteFormPage />} />
            <Route path="research/notes/:id" element={<ResearchDetailPage />} />
            <Route path="research/notes/:id/edit" element={<ResearchNoteFormPage />} />
            <Route path="market-intelligence" element={<MarketIntelligenceDashboardPage />} />
            <Route path="market-trends" element={<MarketTrendsPage />} />
            <Route path="market-trends/:id" element={<MarketTrendDetailPage />} />
            <Route path="category-intelligence" element={<CategoryIntelligencePage />} />
            <Route path="opportunities" element={<OpportunitiesPage />} />
            <Route path="opportunities/:id" element={<OpportunityDetailPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </ErrorBoundary>
  );
}
