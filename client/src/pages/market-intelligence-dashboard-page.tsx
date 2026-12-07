import {
  ArrowRight,
  LayoutDashboard,
  Lightbulb,
  PieChart,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { PageHeader } from '../components/ui/page-header';
import { Skeleton } from '../components/ui/skeleton';
import { useApiQuery } from '../hooks/use-api-query';
import { useDocumentTitle } from '../hooks/use-document-title';
import { marketIntelligenceApi } from '../lib/api';
import type { MarketIntelligenceDashboardStats } from '../lib/types';

const STAT_CARDS: {
  key:
    | 'totalTrends'
    | 'totalOpportunities'
    | 'highPotentialOpportunities'
    | 'mediumPotentialOpportunities';
  label: string;
  icon: LucideIcon;
  iconClass: string;
}[] = [
  {
    key: 'totalTrends',
    label: 'Market trends tracked',
    icon: TrendingUp,
    iconClass: 'text-ink-soft bg-transparent border-line',
  },
  {
    key: 'totalOpportunities',
    label: 'Opportunities in register',
    icon: Lightbulb,
    iconClass: 'text-ink-soft bg-transparent border-line',
  },
  {
    key: 'highPotentialOpportunities',
    label: 'High potential',
    icon: PieChart,
    iconClass: 'text-ink bg-transparent border-line-strong',
  },
  {
    key: 'mediumPotentialOpportunities',
    label: 'Medium potential',
    icon: PieChart,
    iconClass: 'text-amber-700 bg-amber-400/10 border-amber-400/20',
  },
];

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-4 h-8 w-16" />
            <Skeleton className="mt-3 h-3 w-32" />
          </Card>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <Card className="p-5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-6 h-64 w-full" />
        </Card>
        <Card className="p-5">
          <Skeleton className="h-4 w-32" />
          <div className="mt-6 space-y-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function MarketIntelligenceDashboardPage() {
  useDocumentTitle('Market Intelligence');
  const { data: stats, loading: statsLoading, error: statsError, refetch: refetchStats } =
    useApiQuery<MarketIntelligenceDashboardStats>(
      async (signal) => (await marketIntelligenceApi.stats(signal)).data,
      [],
    );

  const {
    data: trendDistribution,
    loading: trendsLoading,
  } = useApiQuery<Array<{ status: string; count: number }>>(
    async (signal) => (await marketIntelligenceApi.trends(signal)).data,
    [],
  );

  const {
    data: opportunityScoreDistribution,
    loading: opportunitiesLoading,
  } = useApiQuery<Array<{ range: string; count: number }>>(
    async (signal) => (await marketIntelligenceApi.opportunities(signal)).data,
    [],
  );

  if (statsError) {
    return (
      <Card className="p-5">
        <ErrorState message={statsError.message} onRetry={refetchStats} />
      </Card>
    );
  }

  if (statsLoading || !stats) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Market Intelligence"
        title="Market intelligence dashboard"
        description="A consolidated view of market trends, opportunity scoring and category movements across your workspace."
        actions={
          <Link to="/market-trends" className="inline-flex items-center gap-1 font-medium text-ink hover:text-ink">
            Explore trends
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAT_CARDS.map((card) => {
          const value = stats[card.key];
          return (
            <Card key={card.key} className="group relative overflow-hidden p-5">
              <div
                className="absolute -top-8 -right-8 h-24 w-24 rounded-full blur-2xl opacity-60"
                style={{ backgroundColor: 'currentColor' }}
                aria-hidden="true"
              />
              <div className="relative flex items-start justify-between">
                <p className="text-xs font-medium text-muted">{card.label}</p>
                <span
                  className={`grid h-8 w-8 place-items-center rounded-none border ${card.iconClass}`}
                >
                  <card.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
              </div>
              <p className="relative mt-3 font-display text-[32px] leading-none font-semibold tracking-tight text-ink">
                {value}
              </p>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <Card>
          <CardHeader
            title="Trend distribution"
            description="Market trends grouped by lifecycle status."
          />
          <CardContent className="pt-4">
            {trendsLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : trendDistribution?.length === 0 ? (
              <EmptyState
                icon={LayoutDashboard}
                title="No trends yet"
                description="Add market trends to see their distribution across lifecycle stages."
                className="py-8"
              />
            ) : (
              <div className="space-y-4">
                {(trendDistribution ?? []).map((item) => (
                  <div key={item.status} className="flex items-center justify-between gap-3">
                    <span className="truncate text-xs text-ink-soft">{item.status}</span>
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 font-display text-[11px] font-medium text-muted">
                        {item.count}
                      </span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-soft">
                        <div
                          className="h-full rounded-full bg-ink/60 transition-[width] duration-700"
                          style={{
                            width: `${Math.max(8, Math.min(100, (item.count / stats.totalTrends) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader
            title="Opportunity scores"
            description="Registered opportunities grouped by scoring band."
          />
          <CardContent className="flex flex-1 flex-col pt-4">
            {opportunitiesLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : opportunityScoreDistribution?.length === 0 ? (
              <EmptyState
                icon={Lightbulb}
                title="No opportunities yet"
                description="Register opportunities to see their score distribution."
                className="py-8"
              />
            ) : (
              <div className="space-y-4">
                {(opportunityScoreDistribution ?? []).map((item) => (
                  <div key={item.range} className="flex items-center justify-between gap-3">
                    <span className="truncate text-xs text-ink-soft">{item.range}</span>
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 font-display text-[11px] font-medium text-muted">
                        {item.count}
                      </span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-soft">
                        <div
                          className="h-full rounded-full bg-ink/60 transition-[width] duration-700"
                          style={{
                            width: `${Math.max(8, Math.min(100, (item.count / stats.totalOpportunities) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-[11px] text-muted">
              <span>{stats.totalOpportunities} opportunities registered</span>
              <Link
                to="/opportunities"
                className="inline-flex items-center gap-1 font-medium text-ink transition hover:text-ink"
              >
                Explore
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
